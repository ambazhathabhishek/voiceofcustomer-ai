// Browser-only persistence of an in-progress analysis (IndexedDB), so a large
// run can resume after credits run out or the page reloads.
import type { ColumnMapping, ParsedCsv } from "./csv";
import type { Classification } from "./taxonomy";

export type SavedProgress = {
  parsed: ParsedCsv;
  mapping: ColumnMapping;
  classified: [number, Classification][];
  savedAt: number;
};

const DB = "voc-ai";
const STORE = "progress";
const KEY = "current";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadProgress(): Promise<SavedProgress | null> {
  try {
    return ((await tx("readonly", (s) => s.get(KEY))) as SavedProgress) ?? null;
  } catch {
    return null;
  }
}

export async function saveProgress(p: Omit<SavedProgress, "savedAt">) {
  try {
    await tx("readwrite", (s) => s.put({ ...p, savedAt: Date.now() }, KEY));
  } catch (e) {
    console.error("[progress] save failed", e);
  }
}

export async function clearProgress() {
  try {
    await tx("readwrite", (s) => s.delete(KEY));
  } catch {
    /* ignore */
  }
}
