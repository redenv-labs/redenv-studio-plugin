import { Redis } from "@upstash/redis";
import { RedenvError } from "@redenv/core";

export async function scanAll(
  redis: Redis,
  match: string,
  count = 100
): Promise<string[]> {
  let cursor = 0;
  const keys: string[] = [];

  try {
    do {
      const [nextCursor, batch] = await redis.scan(cursor, {
        match,
        count,
      });

      cursor = Number(nextCursor);
      keys.push(...batch);
    } while (cursor !== 0);

    return keys;
  } catch (error: any) {
    throw new RedenvError(
      `Failed to scan keys: ${error.message}`,
      "UNKNOWN_ERROR"
    );
  }
}
