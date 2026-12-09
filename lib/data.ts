export type Option = { id: string; name: string; enabled: boolean };
export type Wheel = { id: string; name: string; tags: string[]; options: Option[] };
export type Data = { version: 1; wheels: Wheel[]; activeId: string; settings: { duration: number } };
export const uid = () => crypto.randomUUID();
export const makeOptions = (names: string[]): Option[] => names.map(name => ({ id: uid(), name, enabled: true }));
export const makeWheel = (name = "新轉盤", names: string[] = []): Wheel => ({ id: uid(), name, tags: [], options: makeOptions(names) });
export function initialData(): Data {
  const wheel = makeWheel("今天想做什麼？", ["散步走走", "看一部電影", "讀幾頁書", "找朋友聊天", "試一道新料理", "好好休息"]);
  wheel.tags = ["週末"];
  return { version: 1, wheels: [wheel], activeId: wheel.id, settings: { duration: 4 } };
}
export function parseText(text: string, separated: boolean, dedupe: boolean): string[] {
  const names = text.split(separated ? /[\r\n,，、\t]+/ : /[\r\n]+/).map(s => s.trim()).filter(Boolean);
  return dedupe ? [...new Set(names)] : names;
}
function record(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null; }
export function validateData(value: unknown): Data {
  if (!record(value) || value.version !== 1 || !Array.isArray(value.wheels)) throw new Error("不支援的 JSON 格式或資料版本，請使用 PickLoop 匯出的備份。");
  if (value.wheels.length > 200) throw new Error("最多可匯入 200 個轉盤。");
  const ids = new Set<string>();
  const wheels = value.wheels.map((w): Wheel => {
    if (!record(w) || typeof w.id !== "string" || !w.id || ids.has(w.id) || typeof w.name !== "string" || !Array.isArray(w.tags) || !w.tags.every(t => typeof t === "string") || !Array.isArray(w.options) || w.options.length > 5000) throw new Error("轉盤資料不完整，或超過每盤 5,000 個選項的限制。");
    ids.add(w.id);
    const optionIds = new Set<string>();
    const options = w.options.map((o): Option => {
      if (!record(o) || typeof o.id !== "string" || !o.id || optionIds.has(o.id) || typeof o.name !== "string" || typeof o.enabled !== "boolean") throw new Error("選項資料格式錯誤。");
      optionIds.add(o.id);
      return { id: o.id, name: o.name.trim() || "未命名選項", enabled: o.enabled };
    });
    return { id: w.id, name: w.name.trim() || "未命名轉盤", tags: [...new Set(w.tags.map(t => (t as string).trim()).filter(Boolean))], options };
  });
  const duration = record(value.settings) && typeof value.settings.duration === "number" && [2, 4, 6].includes(value.settings.duration) ? value.settings.duration : 4;
  return { version: 1, wheels, activeId: wheels.some(w => w.id === value.activeId) ? value.activeId as string : wheels[0]?.id ?? "", settings: { duration } };
}
export function randomIndex(length: number): number {
  if (!Number.isInteger(length) || length < 1 || length > 5000) throw new Error("選項數量無效。");
  const limit = Math.floor(2 ** 32 / length) * length;
  const buffer = new Uint32Array(1);
  do { crypto.getRandomValues(buffer); } while (buffer[0] >= limit);
  return buffer[0] % length;
}
