/**
 * Convex documents cannot store `undefined` field values. Optional fields must
 * be omitted entirely. This strips undefined keys from an object literal before
 * it is written to the database.
 */
export function defined<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as T;
}
