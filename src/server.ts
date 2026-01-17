import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { cors } from "hono/cors";
import { serveStatic } from "@hono/node-server/serve-static";
import { createNodeWebSocket } from "@hono/node-ws";
// ------------------------------------
import path from "path";
import { fileURLToPath } from "url";
import {
  decrypt,
  encrypt,
  writeSecret,
  deriveKey,
  generateSalt,
  exportKey,
  randomBytes,
  type EnvironmentVariableValue,
  type PluginContext,
} from "@redenv/core";
import { getPEK } from "@redenv/client/utils";
import chalk from "chalk";
import { scanAll } from "./utils/redis";

// filter out keys name start with __
const filterOutMetaKey = (
  keys: Record<string, EnvironmentVariableValue>,
): Record<string, EnvironmentVariableValue> => {
  return Object.keys(keys).reduce((acc, key) => {
    if (!key.startsWith("__")) {
      (acc as any)[key] = keys[key];
    }
    return acc;
  }, {});
};

// Define the path to the built frontend assets
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.join(__dirname, "..", "dist", "ui");

export async function startServer(port: number, ctx: PluginContext) {
  const app = new Hono();
  const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });

  let ephemeralToken = await ctx.getEphemeralToken();

  // Middleware
  app.use("/*", cors());

  // --- API AND WEBSOCKET ENDPOINTS ---
  app.get("/api/config", (c) => {
    return c.json({
      projectName: ctx.config?.name || "Unknown",
      plugins: ctx.config?.plugins?.map((p) => p.name) || [],
    });
  });

  app.get("/api/schema", async (c) => {
    const redis = ctx.redis;

    try {
      const projectName = ctx.config.name;
      const metaKey = `meta@${projectName}`;

      // Fetch Metadata
      const meta = await redis.hgetall(metaKey);

      // Fetch Environments (Pattern: <env>:<projectName>)
      // We scan for keys ending with :<projectName>
      // Using scanAll for safety as KEYS command might be blocked or slow.
      const envKeys = await scanAll(redis as any, `*:${projectName}`);

      const environments = envKeys.map((key: string) => {
        const [envName] = key.split(":");
        return { name: envName, key };
      });
      return c.json({
        projectName,
        meta: {
          key: metaKey,
          data: meta,
        },
        environments,
      });
    } catch (error) {
      console.error("Schema fetch error:", error);
      return c.json({ error: "Failed to fetch schema" }, 500);
    }
  });

  app.get("/api/data/:env", async (c) => {
    const env = c.req.param("env");
    try {
      const pek = await getPEK(ctx.redis, {
        project: ctx.config?.name,
        tokenId: ephemeralToken.tokenId,
        token: ephemeralToken.token,
      });

      const envKey = `${env}:${ctx.config?.name}`;
      const versionedSecrets =
        await ctx.redis.hgetall<Record<string, any>>(envKey);
      const filteredSecrets = filterOutMetaKey(versionedSecrets as any);

      if (!filteredSecrets) {
        return c.json({ secrets: {} });
      }

      const secrets: Record<string, any> = {};

      for (const [key, history] of Object.entries(filteredSecrets)) {
        // Handle both stringified JSON (Redis standard) and pre-parsed objects (if any)
        let parsedHistory = history;
        if (typeof history === "string") {
          try {
            parsedHistory = JSON.parse(history);
          } catch {
            continue;
          }
        }

        if (!Array.isArray(parsedHistory)) continue;

        const decryptedHistory = await Promise.all(
          parsedHistory.map(async (item: any) => {
            try {
              const value = await decrypt(item.value, pek);
              return { ...item, value };
            } catch {
              return { ...item, value: "[DECRYPTION FAILED]" };
            }
          }),
        );
        secrets[key] = decryptedHistory;
      }

      const cleanSecrets = Object.fromEntries(
        Object.entries(secrets).map(([key, value]) => [key, value[0].value]),
      );

      return c.json({ secrets, _secrets: cleanSecrets });
    } catch (error: any) {
      if (
        error.message === "Invalid Redenv Token ID" ||
        error.code === "INVALID_TOKEN_ID"
      ) {
        return c.json(
          { error: "Session expired", code: "SESSION_EXPIRED" },
          401,
        );
      }
      console.error(`Failed to fetch secrets for env ${env}:`, error);
      return c.json({ error: error.message || "Failed to fetch secrets" }, 500);
    }
  });

  app.post("/api/data/:env", async (c) => {
    const env = c.req.param("env");
    const { key, value } = await c.req.json();

    if (!key || value === undefined) {
      return c.json({ error: "Missing key or value" }, 400);
    }

    try {
      const pek = await getPEK(ctx.redis, {
        project: ctx.config?.name,
        tokenId: ephemeralToken.tokenId,
        token: ephemeralToken.token,
      });

      await writeSecret(
        ctx.redis,
        ctx.config?.name,
        env,
        key,
        value,
        pek,
        ephemeralToken.tokenId, // Use tokenId for auditing
      );
      return c.json({ success: true });
    } catch (error: any) {
      if (
        error.message === "Invalid Redenv Token ID" ||
        error.code === "INVALID_TOKEN_ID"
      ) {
        return c.json(
          { error: "Session expired", code: "SESSION_EXPIRED" },
          401,
        );
      }
      console.error(`Failed to set secret ${key} for env ${env}:`, error);
      return c.json({ error: error.message || "Failed to set secret" }, 500);
    }
  });

  app.delete("/api/data/:env", async (c) => {
    const env = c.req.param("env");
    const { keys } = await c.req.json<{ keys: string[] }>();

    if (!keys || !Array.isArray(keys) || keys.length === 0) {
      return c.json({ error: "Missing or invalid keys" }, 400);
    }

    try {
      // Validate token first by getting PEK (even though we don't need it for delete, we need to auth)
      await getPEK(ctx.redis, {
        project: ctx.config?.name,
        tokenId: ephemeralToken.tokenId,
        token: ephemeralToken.token,
      });

      const envKey = `${env}:${ctx.config?.name}`;
      await ctx.redis.hdel(envKey, ...keys);

      return c.json({ success: true });
    } catch (error: any) {
      if (
        error.message === "Invalid Redenv Token ID" ||
        error.code === "INVALID_TOKEN_ID"
      ) {
        return c.json(
          { error: "Session expired", code: "SESSION_EXPIRED" },
          401,
        );
      }
      console.error(`Failed to delete secrets for env ${env}:`, error);
      return c.json(
        { error: error.message || "Failed to delete secrets" },
        500,
      );
    }
  });

  app.delete("/api/environments", async (c) => {
    const { key } = await c.req.json<{ key: string }>();
    try {
      // Validate token first by getting PEK (even though we don't need it for delete, we need to auth)
      await getPEK(ctx.redis, {
        project: ctx.config?.name,
        tokenId: ephemeralToken.tokenId,
        token: ephemeralToken.token,
      });

      await ctx.redis.del(key);

      return c.json({ success: true });
    } catch (error: any) {
      if (
        error.message === "Invalid Redenv Token ID" ||
        error.code === "INVALID_TOKEN_ID"
      ) {
        return c.json(
          { error: "Session expired", code: "SESSION_EXPIRED" },
          401,
        );
      }
      console.error(`Failed to delete environment ${key}:`, error);
      return c.json(
        { error: error.message || "Failed to delete environment" },
        500,
      );
    }
  });

  app.post("/api/environments", async (c) => {
    const { name, ...rest } = await c.req.json();

    if (!name) {
      return c.json({ error: "Name is required" }, 400);
    }

    try {
      // Validate token
      const pek = await getPEK(ctx.redis, {
        project: ctx.config?.name,
        tokenId: ephemeralToken.tokenId,
        token: ephemeralToken.token,
      });

      const envKey = `${name}:${ctx.config?.name}`;
      const exists = await ctx.redis.exists(envKey);

      if (exists) {
        return c.json({ error: "Environment already exists" }, 409);
      }

      let data;
      if (rest?.data && typeof rest.data === "object") {
        const secrets = Object.fromEntries(
          await Promise.all(
            Object.entries(rest.data)
              .filter(([, value]) => typeof value === "string")
              .map(async ([key, value]) => [
                key,
                [
                  {
                    version: 1,
                    value: await encrypt(value as string, pek),
                    user: ephemeralToken.tokenId,
                    createdAt: new Date().toISOString(),
                  },
                ],
              ]),
          ),
        );

        data = { ...secrets, __created_by: ephemeralToken.tokenId };
      } else {
        data = {
          __created_by: ephemeralToken.tokenId,
        };
      }

      // Create the environment by setting a metadata field
      await ctx.redis.hset(envKey, data);

      return c.json({ success: true });
    } catch (error: any) {
      if (
        error.message === "Invalid Redenv Token ID" ||
        error.code === "INVALID_TOKEN_ID"
      ) {
        return c.json(
          { error: "Session expired", code: "SESSION_EXPIRED" },
          401,
        );
      }
      console.error("Failed to create environment:", error);
      return c.json(
        { error: error.message || "Failed to create environment" },
        500,
      );
    }
  });

  // --- BACKUP & RESTORE ENDPOINTS ---

  app.post("/api/backup", async (c) => {
    const { password } = await c.req.json();

    if (!password) {
      return c.json({ error: "Password is required" }, 400);
    }

    try {
      // Validate token
      await getPEK(ctx.redis, {
        project: ctx.config?.name,
        tokenId: ephemeralToken.tokenId,
        token: ephemeralToken.token,
      });

      const projectName = ctx.config?.name;
      const metaKey = `meta@${projectName}`;
      // Fetch all keys for the project
      // Using scanAll for better performance and safety
      const envKeys = await scanAll(ctx.redis, `*:${projectName}`);

      const keysToFetch = [metaKey, ...envKeys];
      const pipe = ctx.redis.pipeline();

      for (const key of keysToFetch) {
        pipe.hgetall(key);
      }

      const results = await pipe.exec<Record<string, any>[]>();
      const dataToBackup: Record<string, any> = {};

      for (let i = 0; i < keysToFetch.length; i++) {
        if (results[i]) {
          dataToBackup[keysToFetch[i] as string] = results[i];
        }
      }

      if (Object.keys(dataToBackup).length === 0) {
        return c.json({ error: "No data found to backup" }, 404);
      }

      const salt = generateSalt();
      const backupKey = await deriveKey(password, salt);
      const encryptedData = await encrypt(
        JSON.stringify(dataToBackup),
        backupKey,
      );

      const backupFile = {
        version: 1,
        createdAt: new Date().toISOString(),
        salt: Buffer.from(salt).toString("hex"),
        encryptedData,
      };

      return c.json(backupFile);
    } catch (error: any) {
      console.error("Backup failed:", error);
      if (
        error.message === "Invalid Redenv Token ID" ||
        error.code === "INVALID_TOKEN_ID"
      ) {
        return c.json(
          { error: "Session expired", code: "SESSION_EXPIRED" },
          401,
        );
      }
      return c.json({ error: error.message || "Backup failed" }, 500);
    }
  });

  app.post("/api/restore", async (c) => {
    const { backupFile, password } = await c.req.json();

    if (!backupFile || !password) {
      return c.json({ error: "Backup file and password are required" }, 400);
    }

    try {
      // Validate token
      await getPEK(ctx.redis, {
        project: ctx.config?.name,
        tokenId: ephemeralToken.tokenId,
        token: ephemeralToken.token,
      });

      const salt = Buffer.from(backupFile.salt, "hex");
      const backupKey = await deriveKey(password, salt);

      let decryptedData;
      try {
        decryptedData = await decrypt(backupFile.encryptedData, backupKey);
      } catch (e) {
        return c.json(
          { error: "Invalid password or corrupt backup file" },
          401,
        );
      }

      const dataToRestore: Record<string, Record<string, any>> = JSON.parse(
        decryptedData,
      );
      const keysToRestore = Object.keys(dataToRestore);

      // Verify scope: Ensure we are only restoring data for the current project
      const currentProjectSignature = `:${ctx.config?.name}`;
      const currentMetaSignature = `meta@${ctx.config?.name}`;

      const invalidKeys = keysToRestore.filter(
        (k) =>
          !k.endsWith(currentProjectSignature) && k !== currentMetaSignature,
      );

      if (invalidKeys.length > 0) {
        return c.json(
          {
            error:
              "Backup file contains data for a different project. Restore aborted.",
            details: invalidKeys,
          },
          400,
        );
      }

      const pipeline = ctx.redis.pipeline();
      for (const key of keysToRestore) {
        pipeline.del(key);

        // Ensure values are strings for HSET
        const stringifiedValues: Record<string, string> = {};
        for (const field in dataToRestore[key]) {
          if (typeof dataToRestore[key][field] === "string") {
            stringifiedValues[field] = dataToRestore[key][field];
          } else {
            stringifiedValues[field] = JSON.stringify(
              dataToRestore[key][field],
            );
          }
        }

        if (Object.keys(stringifiedValues).length > 0) {
          pipeline.hset(key, stringifiedValues);
        }
      }

      await pipeline.exec();

      return c.json({ success: true, count: keysToRestore.length });
    } catch (error: any) {
      console.error("Restore failed:", error);
      if (
        error.message === "Invalid Redenv Token ID" ||
        error.code === "INVALID_TOKEN_ID"
      ) {
        return c.json(
          { error: "Session expired", code: "SESSION_EXPIRED" },
          401,
        );
      }
      return c.json({ error: error.message || "Restore failed" }, 500);
    }
  });

  // --- EXPORT ENDPOINT ---

  app.post("/api/export", async (c) => {
    const { env, keys, format = "env" } = await c.req.json();

    if (!env) {
      return c.json({ error: "Environment is required" }, 400);
    }

    try {
      const pek = await getPEK(ctx.redis, {
        project: ctx.config?.name,
        tokenId: ephemeralToken.tokenId,
        token: ephemeralToken.token,
      });

      const envKey = `${env}:${ctx.config?.name}`;
      const versionedSecrets =
        await ctx.redis.hgetall<Record<string, any>>(envKey);

      if (!versionedSecrets) {
        if (format === "json") return c.json({});
        return c.text("");
      }

      const filteredSecrets = filterOutMetaKey(versionedSecrets as any);
      const secrets: Record<string, string> = {};

      for (const [key, history] of Object.entries(filteredSecrets)) {
        // Filter by keys if provided
        if (
          keys &&
          Array.isArray(keys) &&
          keys.length > 0 &&
          !keys.includes(key)
        ) {
          continue;
        }

        let parsedHistory = history;
        if (typeof history === "string") {
          try {
            parsedHistory = JSON.parse(history);
          } catch {
            continue;
          }
        }

        if (!Array.isArray(parsedHistory) || parsedHistory.length === 0)
          continue;

        // Get latest version
        const latest = parsedHistory[0];
        if (!latest) continue;

        try {
          const value = await decrypt(latest.value, pek);
          secrets[key] = value;
        } catch {
          secrets[key] = ""; // Fail safe for export? or skip? let's use empty string or keep it out.
          // In CLI export usually fails or warns. Here let's just output empty if decryption fails to avoid breaking whole export.
        }
      }

      if (format === "json") {
        return c.json(secrets);
      } else {
        // Format as .env
        const envContent = Object.entries(secrets)
          .map(([key, value]) => {
            // Simple escaping for .env
            if (
              value.includes("\n") ||
              value.includes('"') ||
              value.includes("'")
            ) {
              return `${key}="${value.replace(/"/g, '\\"')}"`;
            }
            return `${key}=${value}`;
          })
          .join("\n");

        return c.text(envContent);
      }
    } catch (error: any) {
      if (
        error.message === "Invalid Redenv Token ID" ||
        error.code === "INVALID_TOKEN_ID"
      ) {
        return c.json(
          { error: "Session expired", code: "SESSION_EXPIRED" },
          401,
        );
      }
      console.error(`Failed to export env ${env}:`, error);
      return c.json(
        { error: error.message || "Failed to export environment" },
        500,
      );
    }
  });

  // --- TOKEN MANAGEMENT ENDPOINTS ---

  app.get("/api/tokens", async (c) => {
    try {
      // Validate session first
      await getPEK(ctx.redis, {
        project: ctx.config?.name,
        tokenId: ephemeralToken.tokenId,
        token: ephemeralToken.token,
      });

      const metaKey = `meta@${ctx.config?.name}`;
      const metadata = await ctx.redis.hgetall(metaKey);

      const serviceTokens: Record<string, any> = metadata?.serviceTokens || {};

      // Return only safe info
      const tokens = Object.entries(serviceTokens).map(
        ([id, token]: [string, any]) => ({
          id,
          name: token.name,
          description: token.description,
          createdAt: token.createdAt,
          lastUsedAt: token.lastUsedAt,
          createdBy: token.createdBy,
        }),
      );

      return c.json({ tokens });
    } catch (error: any) {
      if (
        error.message === "Invalid Redenv Token ID" ||
        error.code === "INVALID_TOKEN_ID"
      ) {
        return c.json(
          { error: "Session expired", code: "SESSION_EXPIRED" },
          401,
        );
      }
      console.error("Failed to fetch tokens:", error);
      return c.json({ error: "Failed to fetch tokens" }, 500);
    }
  });

  app.post("/api/tokens", async (c) => {
    const { name, description } = await c.req.json();

    if (!name) {
      return c.json({ error: "Name is required" }, 400);
    }

    try {
      // Get PEK (validates session too)
      const pek = await getPEK(ctx.redis, {
        project: ctx.config?.name,
        tokenId: ephemeralToken.tokenId,
        token: ephemeralToken.token,
      });

      // Generate Token
      // Use a simpler random string generation for the ID part if needed, but randomBytes is fine
      const publicTokenId = `stk_${randomBytes(16)
        .toString("base64")
        .slice(0, 16)
        .replace(/\//g, "_")
        .replace(/\+/g, "-")}`;
      const secretToken = `redenv_sk_${randomBytes(32)
        .toString("base64")
        .slice(0, 32)
        .replace(/\//g, "_")
        .replace(/\+/g, "-")}`;
      const tokenSalt = generateSalt();

      // Encrypt PEK with Token
      const tokenKey = await deriveKey(secretToken, tokenSalt);
      const exportedPEK = await exportKey(pek);
      const encryptedPEK = await encrypt(exportedPEK, tokenKey);

      // Save to Redis
      const metaKey = `meta@${ctx.config?.name}`;
      const metadata = await ctx.redis.hgetall(metaKey);

      let serviceTokens: Record<string, any> = {};
      if (metadata && metadata.serviceTokens) {
        serviceTokens = metadata.serviceTokens as unknown as Record<
          string,
          any
        >;
      }

      serviceTokens[publicTokenId] = {
        encryptedPEK,
        salt: Buffer.from(tokenSalt).toString("hex"),
        name,
        description,
        createdAt: new Date().toISOString(),
        createdBy: ephemeralToken.tokenId,
      };

      await ctx.redis.hset(metaKey, {
        serviceTokens: serviceTokens,
      });

      // Return Secret (ONCE)
      return c.json({
        success: true,
        token: {
          id: publicTokenId,
          secret: secretToken,
          name,
          description,
        },
      });
    } catch (error: any) {
      if (
        error.message === "Invalid Redenv Token ID" ||
        error.code === "INVALID_TOKEN_ID"
      ) {
        return c.json(
          { error: "Session expired", code: "SESSION_EXPIRED" },
          401,
        );
      }
      console.error("Failed to create token:", error);
      return c.json({ error: error.message || "Failed to create token" }, 500);
    }
  });

  app.delete("/api/tokens/:id", async (c) => {
    const id = c.req.param("id");
    try {
      // Auth check
      await getPEK(ctx.redis, {
        project: ctx.config?.name,
        tokenId: ephemeralToken.tokenId,
        token: ephemeralToken.token,
      });

      const metaKey = `meta@${ctx.config?.name}`;
      const metadata = await ctx.redis.hgetall(metaKey);

      let serviceTokens: Record<string, any> = {};
      if (metadata && metadata.serviceTokens) {
        serviceTokens = metadata.serviceTokens as unknown as Record<
          string,
          any
        >;
      }

      if (serviceTokens[id]) {
        delete serviceTokens[id];
        await ctx.redis.hset(metaKey, {
          serviceTokens: serviceTokens,
        });
      }

      return c.json({ success: true });
    } catch (error: any) {
      if (
        error.message === "Invalid Redenv Token ID" ||
        error.code === "INVALID_TOKEN_ID"
      ) {
        return c.json(
          { error: "Session expired", code: "SESSION_EXPIRED" },
          401,
        );
      }
      console.error(`Failed to revoke token ${id}:`, error);
      return c.json({ error: error.message || "Failed to revoke token" }, 500);
    }
  });

  app.get(
    "/ws/status",
    upgradeWebSocket(() => {
      const redis = ctx.redis;
      const hkey = `meta@${ctx?.config?.name}`;
      const field = `ephemeral:${ephemeralToken.tokenId}`;
      return {
        onOpen: async (_event, ws) => {
          ws.send(
            JSON.stringify({ type: "STATUS", message: "backend_online" }),
          );

          // Heartbeat + Redis TTL Watcher
          const intervalId = setInterval(async () => {
            try {
              const ttl = await redis.httl(hkey, field);
              // ===== EXPIRED =====
              if (ttl[0] === -2) {
                console.log("[WS] Token expired. Sending event...");
                ws.send(
                  JSON.stringify({
                    type: "STATUS",
                    message: "session_expired",
                  }),
                );
                // Stop the heartbeat but keep connection open for reload signal
                clearInterval((ws as any).intervalId);
                return;
              }

              // ===== Still alive =====
              ws.send(
                JSON.stringify({
                  type: "PING",
                  ttlRemaining: ttl,
                  timestamp: Date.now(),
                }),
              );
            } catch (err) {
              console.error("[WS] Redis error:", err);
            }
          }, 60 * 1000); // 60 seconds

          (ws as any).intervalId = intervalId;
        },

        onMessage: async (event, ws) => {
          try {
            const data = JSON.parse(event.data as string);
            if (data.type === "RELOAD_SESSION") {
              console.log(chalk.cyan("[WS] Reloading session..."));
              // Generate a new token
              ephemeralToken = await ctx.getEphemeralToken({ new: true });

              // Notify client that backend is back online
              ws.send(
                JSON.stringify({ type: "STATUS", message: "backend_online" }),
              );
            }
          } catch (e) {
            console.error("[WS] Failed to parse message:", e);
          }
        },

        onClose: (_event, ws) => {
          clearInterval((ws as any).intervalId);
        },

        onError: (event) => {
          console.error("[WS] Error:", (event as any).error?.message);
        },
      };
    }),
  );

  // --- PRODUCTION FILE SERVING ---
  app.use(
    "/*",
    serveStatic({
      root: FRONTEND_DIR,
      rewriteRequestPath: (path) => {
        // Log the path to see what's being requested
        console.log(path);

        // Explicitly check for assets and return the path without modification.
        // If the file is not found, serveStatic will automatically let it fall to a 404.
        if (
          path.endsWith(".js") ||
          path.endsWith(".css") ||
          path.endsWith(".svg") ||
          path.endsWith(".png") ||
          path.startsWith("/api/") ||
          path.startsWith("/ws/")
        ) {
          // Allow serveStatic to handle the file lookup, returning the correct asset or a 404
          return path;
        }

        // SPA Fallback: Only rewrite non-asset, non-API paths to the entry point
        return "/index.html";
      },
    }),
  );

  const server = serve({
    fetch: app.fetch,
    port: port,
  });
  injectWebSocket(server);
  return server;
}
