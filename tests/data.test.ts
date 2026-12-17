import { test } from "node:test";
import assert from "node:assert/strict";
import { initialData, parseText, randomIndex, uid, validateData } from "../lib/data.ts";

test("多行與快速分隔輸入會移除空白，重複處理由設定決定", () => {
  assert.deepEqual(parseText(" A \r\n\nB\nA ", false, true), ["A", "B"]);
  assert.deepEqual(parseText("A,B，C、D\tE\nA", true, false), ["A", "B", "C", "D", "E", "A"]);
  assert.deepEqual(parseText("A,B", false, true), ["A,B"]);
});
test("JSON 往返保留多標籤、停用狀態與設定", () => {
  const data = initialData(); data.wheels[0].tags = ["週末", "活動"]; data.wheels[0].options[0].enabled = false; data.settings.duration = 6;
  assert.deepEqual(validateData(JSON.parse(JSON.stringify(data))), data);
});
test("拒絕未知版本、重複 ID、錯誤選項及過量資料", () => {
  assert.throws(() => validateData({ version: 2, wheels: [] }));
  const data = initialData();
  assert.throws(() => validateData({ ...data, wheels: [data.wheels[0], data.wheels[0]] }));
  const invalid = structuredClone(data); invalid.wheels[0].options[0].enabled = "yes" as unknown as boolean;
  assert.throws(() => validateData(invalid));
  const oversized = structuredClone(data); oversized.wheels[0].options = Array.from({ length: 5001 }, (_, i) => ({ id: `${i}`, name: "選項", enabled: true }));
  assert.throws(() => validateData(oversized));
});
test("恢復輸入中斷資料與不存在的目前轉盤", () => {
  const data = initialData(); data.activeId = "missing"; data.wheels[0].name = " "; data.wheels[0].options[0].name = "";
  const restored = validateData(data);
  assert.equal(restored.activeId, restored.wheels[0].id);
  assert.equal(restored.wheels[0].name, "未命名轉盤");
  assert.equal(restored.wheels[0].options[0].name, "未命名選項");
});
test("抽選只回傳有效索引，單選項總是回傳零", () => {
  assert.equal(randomIndex(1), 0);
  for (let i = 0; i < 100; i++) { const index = randomIndex(5000); assert.ok(index >= 0 && index < 5000); }
  assert.throws(() => randomIndex(0));
});
test("uid 在缺少 crypto.randomUUID 的非安全環境可回退產生有效 UUID v4", () => {
  const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  assert.match(uid(), uuidV4);
  const fallbackIds = new Set(
    Array.from({ length: 20 }, () => uid({ getRandomValues: (arr) => crypto.getRandomValues(arr) })),
  );
  assert.equal(fallbackIds.size, 20);
  for (const id of fallbackIds) assert.match(id, uuidV4);
});
