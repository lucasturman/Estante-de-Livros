import type { Book } from '../types/book';

export interface ShelfOverrides {
  upserts: Record<string, Book>;
  deletedIds: string[];
  addedOrder: string[];
}

export const EMPTY_OVERRIDES: ShelfOverrides = {
  upserts: {},
  deletedIds: [],
  addedOrder: [],
};

const DB_NAME = 'estante_db_v1';
const STORE_NAME = 'shelf';
const RECORD_KEY = 'overrides';
const FALLBACK_KEY = 'estante_overrides_v1';
const LEGACY_KEY = 'estante_local_books_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Falha ao abrir banco local'));
  });
}

function migrateLegacyBooks(): ShelfOverrides | null {
  try {
    const raw = window.localStorage.getItem(LEGACY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const upserts: Record<string, Book> = {};
    const addedOrder: string[] = [];
    for (const item of parsed) {
      if (item && typeof item.id === 'string') {
        upserts[item.id] = { ...item, isLocal: true };
        addedOrder.push(item.id);
      }
    }
    window.localStorage.removeItem(LEGACY_KEY);
    return { upserts, deletedIds: [], addedOrder };
  } catch {
    return null;
  }
}

export async function loadShelfOverrides(): Promise<ShelfOverrides> {
  try {
    const db = await openDatabase();
    const stored = await new Promise<ShelfOverrides | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(RECORD_KEY);
      req.onsuccess = () => resolve(req.result as ShelfOverrides | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (stored && stored.upserts) {
      return {
        upserts: stored.upserts,
        deletedIds: Array.isArray(stored.deletedIds) ? stored.deletedIds : [],
        addedOrder: Array.isArray(stored.addedOrder) ? stored.addedOrder : [],
      };
    }
  } catch {
    try {
      const raw = window.localStorage.getItem(FALLBACK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ShelfOverrides;
        if (parsed && parsed.upserts) {
          return {
            upserts: parsed.upserts,
            deletedIds: Array.isArray(parsed.deletedIds) ? parsed.deletedIds : [],
            addedOrder: Array.isArray(parsed.addedOrder) ? parsed.addedOrder : [],
          };
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }

  return migrateLegacyBooks() ?? EMPTY_OVERRIDES;
}

export async function saveShelfOverrides(overrides: ShelfOverrides): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(overrides, RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return;
  } catch {
    try {
      window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(overrides));
    } catch {
      // Ignore fallback quota error
    }
  }
}

export function mergeCatalogWithOverrides(
  baseBooks: Book[],
  overrides: ShelfOverrides
): Book[] {
  const deleted = new Set(overrides.deletedIds);
  const baseIds = new Set(baseBooks.map((b) => b.id));
  const result: Book[] = [];

  for (const book of baseBooks) {
    if (deleted.has(book.id)) continue;
    const edited = overrides.upserts[book.id];
    result.push(edited ? { ...edited, isLocal: true } : book);
  }

  for (const addedId of overrides.addedOrder) {
    if (deleted.has(addedId) || baseIds.has(addedId)) continue;
    const created = overrides.upserts[addedId];
    if (created) result.push({ ...created, isLocal: true });
  }

  return result;
}

export function hasOverrides(overrides: ShelfOverrides): boolean {
  return (
    Object.keys(overrides.upserts).length > 0 ||
    overrides.deletedIds.length > 0 ||
    overrides.addedOrder.length > 0
  );
}
