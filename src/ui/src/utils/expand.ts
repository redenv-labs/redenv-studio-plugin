const REFERENCE_REGEX = /(\\*)\$\{([a-zA-Z0-9_]+)\}/g;

/**
 * Expands variable references in a dictionary of secrets.
 * Supports recursion and cycle detection.
 *
 * Copied/Adapted from @redenv/core to ensure frontend availability independently.
 */
export function expandSecrets(
  secrets: Record<string, string>,
): Record<string, string> {
  const expanded: Record<string, string> = {};
  const cache = new Map<string, string>();
  const stack = new Set<string>();

  function resolve(key: string): string {
    if (cache.has(key)) return cache.get(key)!;

    if (stack.has(key)) {
      // Circle detected, return original raw value or error string?
      // For UI, better to show error or keep raw to avoid crash
      return secrets[key] || "";
    }

    stack.add(key);
    const value = secrets[key];

    if (!value) {
      stack.delete(key);
      return "";
    }

    const resolved = value.replace(
      REFERENCE_REGEX,
      (_, slashes: string, refKey: string) => {
        const slashCount = slashes.length;

        // Odd backslashes → escaped
        if (slashCount % 2 === 1) {
          // Keep half the slashes (floor) + literal ${VAR}
          return (
            slashes.slice(0, Math.floor(slashCount / 2)) + "${" + refKey + "}"
          );
        }

        // Even backslashes → unescaped
        const prefix = slashes.slice(0, slashCount / 2);

        if (Object.prototype.hasOwnProperty.call(secrets, refKey)) {
          return prefix + resolve(refKey);
        }

        return prefix + "${" + refKey + "}";
      },
    );

    stack.delete(key);
    cache.set(key, resolved);
    return resolved;
  }

  for (const key in secrets) {
    if (Object.prototype.hasOwnProperty.call(secrets, key)) {
      expanded[key] = resolve(key);
    }
  }

  return expanded;
}
