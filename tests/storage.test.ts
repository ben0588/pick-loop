import { test } from "node:test";
import assert from "node:assert/strict";
import { initialData } from "../lib/data.ts";
import {
  STORAGE_KEY,
  type StorageLike,
  readData,
  readRawData,
  requestPersistentStorage,
  writeData,
} from "../lib/storage.ts";

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

test("空白儲存空間回傳 null，寫入後可完整讀回", () => {
  const mem = createMemoryStorage();
  assert.equal(readData(mem), null);
  assert.equal(readRawData(mem), "");

  const data = initialData();
  writeData(data, mem);
  assert.deepEqual(readData(mem), data);
  assert.ok(readRawData(mem).includes(data.activeId));
});

test("損毀或不相容的儲存內容會拋出例外且保留原始字串", () => {
  const mem = createMemoryStorage();
  mem.setItem(STORAGE_KEY, "{invalid json");
  assert.throws(() => readData(mem));
  assert.equal(readRawData(mem), "{invalid json");

  mem.setItem(STORAGE_KEY, JSON.stringify({ version: 99, wheels: [] }));
  assert.throws(() => readData(mem));
});
test("持久化儲存請求：已持久化時不再請求，未支援或失敗時回傳 false", async () => {
  let persistCalls = 0;
  assert.equal(
    await requestPersistentStorage({
      persisted: async () => true,
      persist: async () => {
        persistCalls++;
        return true;
      },
    }),
    true
  );
  assert.equal(persistCalls, 0);
  assert.equal(
    await requestPersistentStorage({ persisted: async () => false, persist: async () => true }),
    true
  );
  assert.equal(await requestPersistentStorage({ persist: async () => false }), false);
  assert.equal(await requestPersistentStorage(null), false);
  assert.equal(await requestPersistentStorage({}), false);
  assert.equal(
    await requestPersistentStorage({
      persist: async () => {
        throw new Error("denied");
      },
    }),
    false
  );
});
