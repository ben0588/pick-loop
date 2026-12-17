export type Option = { id: string; name: string; enabled: boolean };
export type Wheel = { id: string; name: string; tags: string[]; options: Option[] };
export type SpinDuration = 2 | 4 | 6 | 8 | 12;
export type Data = { version: 1; wheels: Wheel[]; activeId: string; settings: { duration: number } };

export const MAX_WHEELS = 200;
export const MAX_OPTIONS = 5000;
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const VALID_DURATIONS: readonly SpinDuration[] = [2, 4, 6, 8, 12];
export const DEFAULT_DURATION: SpinDuration = 6;
export const DEFAULT_WHEEL_NAME = "未命名轉盤";
export const DEFAULT_OPTION_NAME = "未命名選項";

type CryptoLike = {
  randomUUID?: () => string;
  getRandomValues: (array: Uint8Array) => Uint8Array;
};

export function uid(cryptoImpl: CryptoLike = crypto): string {
  if (typeof cryptoImpl.randomUUID === "function") {
    return cryptoImpl.randomUUID();
  }
  const bytes = new Uint8Array(16);
  cryptoImpl.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export const makeOptions = (names: string[]): Option[] =>
  names.map((name) => ({ id: uid(), name, enabled: true }));

export const makeWheel = (name = "新轉盤", names: string[] = []): Wheel => ({
  id: uid(),
  name,
  tags: [],
  options: makeOptions(names),
});

export function initialData(): Data {
  const wheel = makeWheel("今天想做什麼？", [
    "散步走走",
    "看一部電影",
    "讀幾頁書",
    "找朋友聊天",
    "試一道新料理",
    "好好休息",
  ]);
  return { version: 1, wheels: [wheel], activeId: wheel.id, settings: { duration: DEFAULT_DURATION } };
}

/**
 * Deterministic SSR placeholder dataset with stable IDs (zero hydration mismatch)
 * rendered under `aria-busy="true"` skeleton styling until localStorage hydrates.
 */
export function ssrPlaceholderData(): Data {
  const wheel: Wheel = {
    id: "ssr-wheel-default",
    name: "今天想做什麼？",
    tags: [],
    options: [
      { id: "ssr-opt-1", name: "散步走走", enabled: true },
      { id: "ssr-opt-2", name: "看一部電影", enabled: true },
      { id: "ssr-opt-3", name: "讀幾頁書", enabled: true },
      { id: "ssr-opt-4", name: "找朋友聊天", enabled: true },
      { id: "ssr-opt-5", name: "試一道新料理", enabled: true },
      { id: "ssr-opt-6", name: "好好休息", enabled: true },
    ],
  };
  return {
    version: 1,
    wheels: [wheel],
    activeId: wheel.id,
    settings: { duration: DEFAULT_DURATION },
  };
}

export function parseText(text: string, separated: boolean, dedupe: boolean): string[] {
  const names = text
    .split(separated ? /[\r\n,，、\t]+/ : /[\r\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return dedupe ? [...new Set(names)] : names;
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function validateData(value: unknown): Data {
  if (!record(value) || value.version !== 1 || !Array.isArray(value.wheels)) {
    throw new Error("不支援的 JSON 格式或資料版本，請使用 PickLoop 匯出的備份。");
  }
  if (value.wheels.length > MAX_WHEELS) {
    throw new Error(`最多可匯入 ${MAX_WHEELS} 個轉盤。`);
  }
  const ids = new Set<string>();
  const wheels = value.wheels.map((w): Wheel => {
    if (
      !record(w) ||
      typeof w.id !== "string" ||
      !w.id ||
      ids.has(w.id) ||
      typeof w.name !== "string" ||
      !Array.isArray(w.tags) ||
      !w.tags.every((t) => typeof t === "string") ||
      !Array.isArray(w.options) ||
      w.options.length > MAX_OPTIONS
    ) {
      throw new Error(`轉盤資料不完整，或超過每盤 ${MAX_OPTIONS.toLocaleString()} 個選項的限制。`);
    }
    ids.add(w.id);
    const optionIds = new Set<string>();
    const options = w.options.map((o): Option => {
      if (
        !record(o) ||
        typeof o.id !== "string" ||
        !o.id ||
        optionIds.has(o.id) ||
        typeof o.name !== "string" ||
        typeof o.enabled !== "boolean"
      ) {
        throw new Error("選項資料格式錯誤。");
      }
      optionIds.add(o.id);
      return { id: o.id, name: o.name.trim() || DEFAULT_OPTION_NAME, enabled: o.enabled };
    });
    return {
      id: w.id,
      name: w.name.trim() || DEFAULT_WHEEL_NAME,
      tags: [...new Set(w.tags.map((t) => (t as string).trim()).filter(Boolean))],
      options,
    };
  });
  const duration =
    record(value.settings) &&
    typeof value.settings.duration === "number" &&
    (VALID_DURATIONS as readonly number[]).includes(value.settings.duration)
      ? value.settings.duration
      : DEFAULT_DURATION;
  return {
    version: 1,
    wheels,
    activeId: wheels.some((w) => w.id === value.activeId) ? (value.activeId as string) : wheels[0]?.id ?? "",
    settings: { duration },
  };
}

export function randomIndex(length: number): number {
  if (!Number.isInteger(length) || length < 1 || length > MAX_OPTIONS) {
    throw new Error("選項數量無效。");
  }
  const limit = Math.floor(2 ** 32 / length) * length;
  const buffer = new Uint32Array(1);
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);
  return buffer[0] % length;
}
