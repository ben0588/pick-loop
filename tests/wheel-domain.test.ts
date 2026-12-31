import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_OPTION_NAME,
  DEFAULT_WHEEL_NAME,
  MAX_OPTIONS,
  MAX_WHEELS,
  initialData,
  makeWheel,
} from "../lib/data.ts";
import {
  addOptionsToActiveWheel,
  addWheelToData,
  analyzeImportAgainstData,
  applyImportToData,
  computeSpinPlan,
  deleteActiveWheel,
  deleteOption,
  duplicateActiveWheel,
  getActiveWheel,
  getSpinTurnsForDuration,
  parseImportContent,
  renameActiveWheel,
  renameOption,
  serializeAllBackup,
  serializeOptionsTxt,
  serializeWheelBackup,
  setAllOptionsEnabled,
  setSpinDuration,
  toggleOptionEnabled,
  updateOptionDetails,
} from "../lib/wheel-domain.ts";

test("新增、複製與刪除轉盤會維持 activeId 與上限不變量", () => {
  const base = initialData();
  const created = addWheelToData(base, makeWheel("午餐吃什麼", ["拉麵", "便當"]));
  assert.equal(created.ok, true);
  if (!created.ok) return;

  assert.equal(created.data.wheels.length, 2);
  assert.equal(created.data.activeId, created.wheel.id);

  const dup = duplicateActiveWheel(created.data);
  assert.equal(dup.ok, true);
  if (!dup.ok) return;
  assert.equal(dup.wheel.name, "午餐吃什麼（副本）");
  assert.notEqual(dup.wheel.id, created.wheel.id);
  assert.notEqual(dup.wheel.options[0].id, created.wheel.options[0].id);

  const afterDelete = deleteActiveWheel(dup.data);
  assert.equal(afterDelete.wheels.length, 2);
  assert.equal(afterDelete.activeId, afterDelete.wheels[0].id);

  const full = {
    ...base,
    wheels: Array.from({ length: MAX_WHEELS }, (_, i) => makeWheel(`盤 ${i}`)),
  };
  const rejected = addWheelToData(full);
  assert.equal(rejected.ok, false);
});

test("轉盤更名會去除空白並在留空時回退預設名稱", () => {
  let data = initialData();
  data = renameActiveWheel(data, "   ", true);
  assert.equal(getActiveWheel(data)?.name, DEFAULT_WHEEL_NAME);

  data = renameActiveWheel(data, "午餐抽籤", true);
  assert.equal(getActiveWheel(data)?.name, "午餐抽籤");
});

test("選項新增、去重、批次啟用/停用、更名與刪除正確運作", () => {
  let data = initialData();
  const res = addOptionsToActiveWheel(data, ["散步走走", "騎單車", "騎單車", "  "], true);
  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.equal(res.addedCount, 1);
  assert.equal(res.skippedCount, 2);
  data = res.data;

  const firstId = getActiveWheel(data)!.options[0].id;
  data = toggleOptionEnabled(data, firstId, false);
  assert.equal(getActiveWheel(data)!.options[0].enabled, false);

  data = setAllOptionsEnabled(data, false);
  assert.equal(
    getActiveWheel(data)!.options.every((o) => !o.enabled),
    true
  );

  data = setAllOptionsEnabled(data, true);
  assert.equal(
    getActiveWheel(data)!.options.every((o) => o.enabled),
    true
  );

  data = renameOption(data, firstId, "  ", true);
  assert.equal(getActiveWheel(data)!.options[0].name, DEFAULT_OPTION_NAME);

  const beforeCount = getActiveWheel(data)!.options.length;
  data = deleteOption(data, firstId);
  assert.equal(getActiveWheel(data)!.options.length, beforeCount - 1);
});

test("選項總數超過上限會拒絕新增", () => {
  const wheel = makeWheel(
    "大轉盤",
    Array.from({ length: MAX_OPTIONS }, (_, i) => `項目 ${i}`)
  );
  const data = { version: 1 as const, wheels: [wheel], activeId: wheel.id, settings: { duration: 4 } };
  const res = addOptionsToActiveWheel(data, ["多出來的一項"], false);
  assert.equal(res.ok, false);
});

test("解析與匯入 TXT 與 JSON 備份（新建與合併模式）", () => {
  const base = initialData();
  const backupJson = serializeAllBackup(setSpinDuration(base, 6));

  // UTF-8 BOM + JSON import
  const parsedJson = parseImportContent("backup.json", `\uFEFF${backupJson}`, {
    separated: false,
    dedupe: true,
  });
  assert.equal(parsedJson.duration, 6);
  assert.equal(parsedJson.wheels.length, 1);

  const importedNew = applyImportToData(base, parsedJson, "new", { dedupe: true });
  assert.equal(importedNew.ok, true);
  if (!importedNew.ok) return;
  assert.equal(importedNew.data.wheels.length, 2);
  assert.equal(importedNew.data.settings.duration, 6);
  assert.notEqual(importedNew.data.wheels[1].id, base.wheels[0].id);

  // TXT import + append with dedupe
  const parsedTxt = parseImportContent("午茶.txt", "珍奶,紅茶，散步走走", {
    separated: true,
    dedupe: true,
  });
  assert.equal(parsedTxt.wheels[0].name, "午茶");
  assert.equal(parsedTxt.totalOptions, 3);

  const appended = applyImportToData(base, parsedTxt, "append", { dedupe: true });
  assert.equal(appended.ok, true);
  if (!appended.ok) return;
  assert.equal(getActiveWheel(appended.data)?.options.length, base.wheels[0].options.length + 2);

  assert.throws(() => parseImportContent("invalid.csv", "a,b", { separated: true, dedupe: true }));
});

test("匯入分析可比對現有轉盤同名衝突與上限，並支援覆蓋全部轉盤模式", () => {
  const base = initialData();
  const extraWheel = makeWheel("午餐清單", ["拉麵", "咖哩"]);
  const backupSource = {
    version: 1 as const,
    wheels: [makeWheel("今天想做什麼？", ["爬山"]), extraWheel],
    activeId: extraWheel.id,
    settings: { duration: 8 },
  };
  const parsed = parseImportContent("all.json", serializeAllBackup(backupSource), {
    separated: false,
    dedupe: true,
  });

  const analysis = analyzeImportAgainstData(base, parsed);
  assert.equal(analysis.currentWheelCount, 1);
  assert.equal(analysis.incomingWheelCount, 2);
  assert.equal(analysis.incomingTotalOptions, 3);
  assert.deepEqual(analysis.duplicateWheelNames, ["今天想做什麼？"]);
  assert.deepEqual(analysis.newWheelNames, ["午餐清單"]);
  assert.equal(analysis.canAdd, true);
  assert.equal(analysis.resultingWheelCountIfAdd, 3);
  assert.equal(analysis.resultingWheelCountIfReplace, 2);

  // Replace mode overwrites all existing wheels and regenerates IDs
  const replaced = applyImportToData(base, parsed, "replace", { dedupe: true });
  assert.equal(replaced.ok, true);
  if (!replaced.ok) return;
  assert.equal(replaced.data.wheels.length, 2);
  assert.equal(replaced.data.wheels[0].name, "今天想做什麼？");
  assert.equal(replaced.data.wheels[0].options.length, 1);
  assert.equal(replaced.data.wheels[1].name, "午餐清單");
  assert.equal(replaced.data.activeId, replaced.data.wheels[0].id);
  assert.equal(replaced.data.settings.duration, 8);
  assert.notEqual(replaced.data.wheels[0].id, backupSource.wheels[0].id);

  // TXT replace preserves existing spin duration
  const parsedTxt = parseImportContent("飲料.txt", "烏龍茶\n綠茶", {
    separated: false,
    dedupe: true,
  });
  const replacedTxt = applyImportToData(replaced.data, parsedTxt, "replace", { dedupe: true });
  assert.equal(replacedTxt.ok, true);
  if (!replacedTxt.ok) return;
  assert.equal(replacedTxt.data.wheels.length, 1);
  assert.equal(replacedTxt.data.wheels[0].name, "飲料");
  assert.equal(replacedTxt.data.settings.duration, 8);

  // Exceeding MAX_WHEELS disables add while keeping replace available
  const nearFull = {
    ...base,
    wheels: Array.from({ length: MAX_WHEELS - 1 }, (_, i) => makeWheel(`盤 ${i}`)),
  };
  const overflowAnalysis = analyzeImportAgainstData(nearFull, parsed);
  assert.equal(overflowAnalysis.canAdd, false);
  assert.ok(overflowAnalysis.addError);
});

test("匯出單一轉盤 JSON 與選項 TXT 格式正確", () => {
  const data = initialData();
  const wheel = getActiveWheel(data)!;
  const singleJson = JSON.parse(serializeWheelBackup(data, wheel));
  assert.equal(singleJson.wheels.length, 1);
  assert.equal(singleJson.activeId, wheel.id);

  const txt = serializeOptionsTxt(wheel);
  assert.equal(txt.split("\n").length, wheel.options.length);
  assert.equal(txt.split("\n")[0], "散步走走");
});

test("轉盤旋轉幾何計算對齊目標扇區中心點且單調遞增", () => {
  // 4 slices: slice 0 spans [0°, 90°], center at 45° -> pointer at top (0°) requires disc rotation 315°
  const plan0 = computeSpinPlan(4, 0, 0, 6);
  assert.equal(plan0.sliceCount, 4);
  assert.equal(plan0.sectorIndex, 0);
  assert.equal(plan0.targetAngle, 315);
  assert.equal(plan0.endAngle, 360 * 6 + 315);
  assert.equal(plan0.settledAngle, 315);

  // Subsequent spin from 315° to slice 2 (center 225° -> target 135°)
  const plan2 = computeSpinPlan(4, plan0.settledAngle, 2, 6);
  assert.equal(plan2.targetAngle, 135);
  assert.ok(plan2.endAngle > plan0.settledAngle + 360 * 6);
  assert.equal(plan2.settledAngle, 135);

  // Large dataset (>60 options) maps cleanly into 60 sectors
  const planLarge = computeSpinPlan(120, 0, 119, 6);
  assert.equal(planLarge.sliceCount, 60);
  assert.equal(planLarge.sectorIndex, 59);

  // Longer spin durations scale turns monotonically and persist via setSpinDuration
  const turns = [2, 4, 6, 8, 12].map(getSpinTurnsForDuration);
  for (let i = 1; i < turns.length; i++) {
    assert.ok(turns[i] > turns[i - 1], "較長秒數應對應更多完整圈數");
  }
  const base = initialData();
  assert.equal(setSpinDuration(base, 8).settings.duration, 8);
  assert.equal(setSpinDuration(base, 12).settings.duration, 12);
});

test("更新選項註解與連結會驗證網址並於複製與 JSON 匯入匯出中保留", () => {
  const base = initialData();
  const targetId = getActiveWheel(base)!.options[0].id;

  const rejected = updateOptionDetails(base, targetId, {
    name: "拉麵名店",
    note: "必點叉燒",
    url: "javascript:void(0)",
  });
  assert.equal(rejected.ok, false);

  const updated = updateOptionDetails(base, targetId, {
    name: " 拉麵名店 ",
    note: "  必點叉燒\r\n建議 11:30 到  ",
    url: "example.com/ramen",
  });
  assert.equal(updated.ok, true);
  if (!updated.ok) return;

  assert.equal(updated.option.name, "拉麵名店");
  assert.equal(updated.option.note, "必點叉燒\n建議 11:30 到");
  assert.equal(updated.option.url, "https://example.com/ramen");

  // Duplicate preserves note and url
  const dup = duplicateActiveWheel(updated.data);
  assert.equal(dup.ok, true);
  if (!dup.ok) return;
  assert.equal(dup.wheel.options[0].note, "必點叉燒\n建議 11:30 到");
  assert.equal(dup.wheel.options[0].url, "https://example.com/ramen");

  // JSON backup + import preserves note and url
  const json = serializeAllBackup(updated.data);
  const parsed = parseImportContent("backup.json", json, { separated: false, dedupe: true });
  assert.equal(parsed.wheels[0].options[0].note, "必點叉燒\n建議 11:30 到");
  assert.equal(parsed.wheels[0].options[0].url, "https://example.com/ramen");

  // Clearing note and url omits optional fields cleanly
  const cleared = updateOptionDetails(updated.data, targetId, {
    note: "   ",
    url: "",
  });
  assert.equal(cleared.ok, true);
  if (!cleared.ok) return;
  assert.equal("note" in cleared.option, false);
  assert.equal("url" in cleared.option, false);
});
