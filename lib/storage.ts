import { type Data, validateData } from "./data.ts";

export const STORAGE_KEY = "pickloop:data";

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

function resolveStorage(storage?: StorageLike): StorageLike {
  if (storage) return storage;
  return localStorage;
}

export function readRawData(storage?: StorageLike): string {
  return resolveStorage(storage).getItem(STORAGE_KEY) ?? "";
}

export function readData(storage?: StorageLike): Data | null {
  const raw = resolveStorage(storage).getItem(STORAGE_KEY);
  return raw === null ? null : validateData(JSON.parse(raw));
}

export function writeData(data: Data, storage?: StorageLike): void {
  resolveStorage(storage).setItem(STORAGE_KEY, JSON.stringify(data));
}
export type PersistManagerLike = Partial<Pick<StorageManager, "persist" | "persisted">>;
/**
 * Ask the browser to keep this origin's storage out of automatic eviction.
 * Does not override user-initiated clearing (e.g. Brave "clear site data on close").
 * Resolves to `true` when storage is (or becomes) persistent; never throws.
 */
export async function requestPersistentStorage(manager?: PersistManagerLike | null): Promise<boolean> {
  const target =
    manager !== undefined
      ? manager
      : typeof navigator !== "undefined"
        ? navigator.storage
        : undefined;
  if (!target || typeof target.persist !== "function") return false;
  try {
    if (typeof target.persisted === "function" && (await target.persisted())) return true;
    return await target.persist();
  } catch {
    return false;
  }
}
