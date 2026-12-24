import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_OPTION_NOTE_LENGTH,
  getSafeOptionUrl,
  initialData,
  normalizeOptionUrl,
  parseText,
  randomIndex,
  uid,
  validateData,
} from "../lib/data.ts";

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
test("選項註解與外部連結支援 v1 JSON 往返、自動補齊 https 與安全協定驗證", () => {
  const normalizedDomain = normalizeOptionUrl("example.com/menu?a=1");
  assert.equal(normalizedDomain.ok, true);
  if (normalizedDomain.ok) {
    assert.equal(normalizedDomain.url, "https://example.com/menu?a=1");
  }
  assert.equal(normalizeOptionUrl("   ").ok, true);
  assert.equal(normalizeOptionUrl("javascript:alert(1)").ok, false);
  assert.equal(normalizeOptionUrl("data:text/html,hi").ok, false);
  assert.equal(normalizeOptionUrl("not a url").ok, false);
  assert.equal(getSafeOptionUrl("javascript:alert(1)"), undefined);
  assert.equal(getSafeOptionUrl("https://maps.google.com/?q=ramen"), "https://maps.google.com/?q=ramen");

  const data = initialData();
  data.wheels[0].options[0].note = "招牌豚骨\n步行 5 分鐘";
  data.wheels[0].options[0].url = "https://example.com/ramen";
  const roundTripped = validateData(JSON.parse(JSON.stringify(data)));
  assert.deepEqual(roundTripped, data);

  // Empty note/url strings in imported JSON are cleanly omitted
  const withBlanks = structuredClone(data);
  withBlanks.wheels[0].options[1].note = "   ";
  withBlanks.wheels[0].options[1].url = "   ";
  const cleaned = validateData(withBlanks);
  assert.equal("note" in cleaned.wheels[0].options[1], false);
  assert.equal("url" in cleaned.wheels[0].options[1], false);

  // Reject unsafe URL protocol or oversized note
  const badUrl = structuredClone(data);
  badUrl.wheels[0].options[0].url = "javascript:alert(1)";
  assert.throws(() => validateData(badUrl));

  const longNote = structuredClone(data);
  longNote.wheels[0].options[0].note = "字".repeat(MAX_OPTION_NOTE_LENGTH + 1);
  assert.throws(() => validateData(longNote));
});
