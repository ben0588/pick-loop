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
