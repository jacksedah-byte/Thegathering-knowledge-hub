/**
 * A person's reference code on their documents, e.g. TGC-2026-7K3Q.
 * The year is the year they signed their NDA (or joined); the four characters come from
 * their email address, so the same person always gets the same code on every document.
 */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O, 1/I/L

export function personCode(email: string, at?: number | null): string {
  const address = (email ?? "").trim().toLowerCase();
  if (!address) return "";
  // FNV-1a: small, stable, and the same in the browser and on the server.
  let h = 0x811c9dc5;
  for (let i = 0; i < address.length; i++) {
    h ^= address.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  let tail = "";
  for (let i = 0; i < 4; i++) {
    tail += ALPHABET[h % ALPHABET.length];
    h = Math.floor(h / ALPHABET.length);
  }
  const year = new Intl.DateTimeFormat("en-GB", { year: "numeric", timeZone: "Africa/Nairobi" }).format(new Date(at ?? Date.now()));
  return `TGC-${year}-${tail}`;
}
