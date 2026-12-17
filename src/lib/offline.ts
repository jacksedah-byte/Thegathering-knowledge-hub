/** Documents saved on this device for reading without a network connection. */
export type OfflineDoc = {
  id: string;
  ref: string;
  title: string;
  version: string;
  classification: string;
  content: string;
  savedAt: number;
};

const KEY = "tgc-hub-offline-docs-v1";
const MAX = 40;

function read(): OfflineDoc[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? (list as OfflineDoc[]) : [];
  } catch {
    return [];
  }
}

function write(list: OfflineDoc[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage is full or blocked. Offline saving is not available in this browser.
  }
}

export function savedDocs(): OfflineDoc[] {
  return read().sort((a, b) => b.savedAt - a.savedAt);
}

export function getSavedDoc(id: string): OfflineDoc | null {
  return read().find((d) => d.id === id) ?? null;
}

export function saveDoc(doc: OfflineDoc) {
  const next = [doc, ...read().filter((d) => d.id !== doc.id)].slice(0, MAX);
  write(next);
}

export function removeDoc(id: string) {
  write(read().filter((d) => d.id !== id));
}

export function clearDocs() {
  write([]);
}
