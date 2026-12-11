import { type StorageLike } from "./storage.ts";

export type ColorSchemePreference = "light" | "dark";
export type PaletteId = "washi" | "editorial" | "mist" | "sage" | "twilight";
export type EffectStyleId = "celebration" | "aurora" | "firework" | "minimal";
export type SettingsLayoutId = "dock" | "drawer" | "floating";

export type PalettePreset = {
  id: PaletteId;
  code: string;
  name: string;
  description: string;
  psychology: string;
  swatches: readonly [string, string, string];
};

export type EffectStylePreset = {
  id: EffectStyleId;
  name: string;
  badge: string;
  description: string;
};

export type SettingsLayoutOption = {
  id: SettingsLayoutId;
  tag: string;
  name: string;
  summary: string;
};

export const COLOR_SCHEME_STORAGE_KEY = "pickloop:color-scheme";
export const PALETTE_STORAGE_KEY = "pickloop:palette";
export const SIDEBAR_COLLAPSED_STORAGE_KEY = "pickloop:sidebar-collapsed";
export const EFFECT_STYLE_STORAGE_KEY = "pickloop:effect-style";
export const SOUND_ENABLED_STORAGE_KEY = "pickloop:sound-enabled";
export const SETTINGS_LAYOUT_STORAGE_KEY = "pickloop:settings-layout";

export const DEFAULT_COLOR_SCHEME: ColorSchemePreference = "light";
export const DEFAULT_PALETTE: PaletteId = "washi";
export const DEFAULT_EFFECT_STYLE: EffectStyleId = "celebration";
export const DEFAULT_SETTINGS_LAYOUT: SettingsLayoutId = "floating";

export const PALETTE_PRESETS: readonly PalettePreset[] = [
  {
    id: "washi",
    code: "A",
    name: "和紙素白",
    description: "極簡微暖素白搭配深松青與琥珀",
    psychology: "#F7F7F5 和紙素白清空雜訊・#1D5C54 深松青穩定思緒・視覺焦點全留給轉盤",
    swatches: ["#1d5c54", "#a84e18", "#f7f7f5"],
  },
  {
    id: "editorial",
    code: "B",
    name: "印泥靈光",
    description: "米杏紙底、棗紅印記與鈷藍焦點",
    psychology: "#EDE0D0 米杏降焦慮・#843136 棗紅給定案儀式感・#3740D7 鈷藍點燃轉念瞬間",
    swatches: ["#3740d7", "#843136", "#ede0d0"],
  },
  {
    id: "mist",
    code: "C",
    name: "晨霧海藍",
    description: "清透藍灰搭柔杏橘，舒緩選擇猶豫",
    psychology: "#F2F6FA 晨霧藍緩解猶豫心率・#2453B8 靜謐理性・#B5461B 杏橘提亮揭曉驚喜",
    swatches: ["#2453b8", "#b5461b", "#dce8f8"],
  },
  {
    id: "sage",
    code: "D",
    name: "暖砂鼠尾草",
    description: "自然植物綠與陶土暖砂，久看不累",
    psychology: "#F6F2EB 暖砂零壓迫・#366350 鼠尾草綠低喚醒度・最適合高頻日常決策",
    swatches: ["#366350", "#a8492d", "#e8e2d5"],
  },
  {
    id: "twilight",
    code: "E",
    name: "暮光鎏金",
    description: "深邃暗場舞台配香檳金與星夜藍",
    psychology: "#131218 暗場聚光效應・#E2B362 香檳金拉滿儀式感・讓煙火與粒子特效最鮮明",
    swatches: ["#e2b362", "#4c59db", "#1d1b24"],
  },
] as const;

export const EFFECT_STYLE_PRESETS: readonly EffectStylePreset[] = [
  {
    id: "celebration",
    name: "星火盛典",
    badge: "經典華麗",
    description: "流光軌道、跨區火花、雙波 3D 翻轉彩帶與光束聚光",
  },
  {
    id: "aurora",
    name: "極光星瀑",
    badge: "流光夢幻",
    description: "環形極光流線、上升星芒光球與柔亮星塵餘韻",
  },
  {
    id: "firework",
    name: "煙火狂想",
    badge: "綻放震撼",
    description: "三段式高空煙火連發、拖尾火花與舞台衝擊光波",
  },
  {
    id: "minimal",
    name: "優雅克制",
    badge: "專注低調",
    description: "保留指針微撥動與中獎扇區高亮，無粒子干擾",
  },
] as const;

export const SETTINGS_LAYOUT_OPTIONS: readonly SettingsLayoutOption[] = [
  {
    id: "floating",
    tag: "樣式 1",
    name: "底部懸浮工作列",
    summary: "底部毛玻璃快捷列一鍵切配色、特效與備份，轉盤旁零捲動操作",
  },
  {
    id: "drawer",
    tag: "樣式 2",
    name: "滑出設定抽屜",
    summary: "頂部獨立「設定」按鈕滑出右側抽屜，讓工作區與手機畫面最清爽",
  },
  {
    id: "dock",
    tag: "樣式 3",
    name: "分頁控制台",
    summary: "側欄內嵌特效與備份分頁卡片，不需開關彈窗即可隨時調整",
  },
] as const;

const VALID_PALETTES = new Set<string>(PALETTE_PRESETS.map((p) => p.id));
const VALID_EFFECT_STYLES = new Set<string>(EFFECT_STYLE_PRESETS.map((e) => e.id));
const VALID_SETTINGS_LAYOUTS = new Set<string>(SETTINGS_LAYOUT_OPTIONS.map((s) => s.id));

export function isValidPalette(value: unknown): value is PaletteId {
  return typeof value === "string" && VALID_PALETTES.has(value);
}

export function isValidEffectStyle(value: unknown): value is EffectStyleId {
  return typeof value === "string" && VALID_EFFECT_STYLES.has(value);
}

export function isValidSettingsLayout(value: unknown): value is SettingsLayoutId {
  return typeof value === "string" && VALID_SETTINGS_LAYOUTS.has(value);
}

export function isValidColorScheme(value: unknown): value is ColorSchemePreference {
  return value === "light" || value === "dark";
}

export function colorSchemeToMetaContent(pref: ColorSchemePreference): "light" | "dark" {
  return pref;
}

type FullStorageLike = StorageLike & Partial<Pick<Storage, "removeItem">>;

function resolveStorage(storage?: FullStorageLike): FullStorageLike | null {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readColorSchemePreference(storage?: FullStorageLike): ColorSchemePreference {
  try {
    const raw = resolveStorage(storage)?.getItem(COLOR_SCHEME_STORAGE_KEY);
    return raw === "dark" ? "dark" : DEFAULT_COLOR_SCHEME;
  } catch {
    return DEFAULT_COLOR_SCHEME;
  }
}

export function writeColorSchemePreference(
  pref: ColorSchemePreference,
  storage?: FullStorageLike
): void {
  try {
    resolveStorage(storage)?.setItem(COLOR_SCHEME_STORAGE_KEY, pref);
  } catch {
    /* Ignore storage write restrictions; runtime preference still applies. */
  }
}

export function readPalettePreference(storage?: FullStorageLike): PaletteId {
  try {
    const raw = resolveStorage(storage)?.getItem(PALETTE_STORAGE_KEY);
    return isValidPalette(raw) ? raw : DEFAULT_PALETTE;
  } catch {
    return DEFAULT_PALETTE;
  }
}

export function writePalettePreference(palette: PaletteId, storage?: FullStorageLike): void {
  try {
    resolveStorage(storage)?.setItem(PALETTE_STORAGE_KEY, palette);
  } catch {
    /* Ignore storage write restrictions. */
  }
}

export function readSidebarCollapsed(storage?: FullStorageLike): boolean {
  try {
    return resolveStorage(storage)?.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeSidebarCollapsed(collapsed: boolean, storage?: FullStorageLike): void {
  try {
    const store = resolveStorage(storage);
    if (!store) return;
    if (collapsed) {
      store.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, "1");
    } else if (typeof store.removeItem === "function") {
      store.removeItem(SIDEBAR_COLLAPSED_STORAGE_KEY);
    } else {
      store.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, "0");
    }
  } catch {
    /* Ignore storage write restrictions. */
  }
}

export function readEffectStylePreference(storage?: FullStorageLike): EffectStyleId {
  try {
    const raw = resolveStorage(storage)?.getItem(EFFECT_STYLE_STORAGE_KEY);
    return isValidEffectStyle(raw) ? raw : DEFAULT_EFFECT_STYLE;
  } catch {
    return DEFAULT_EFFECT_STYLE;
  }
}

export function writeEffectStylePreference(style: EffectStyleId, storage?: FullStorageLike): void {
  try {
    resolveStorage(storage)?.setItem(EFFECT_STYLE_STORAGE_KEY, style);
  } catch {
    /* Ignore storage write restrictions. */
  }
}

export function readSoundEnabledPreference(storage?: FullStorageLike): boolean {
  try {
    return resolveStorage(storage)?.getItem(SOUND_ENABLED_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeSoundEnabledPreference(enabled: boolean, storage?: FullStorageLike): void {
  try {
    const store = resolveStorage(storage);
    if (!store) return;
    if (enabled) {
      store.setItem(SOUND_ENABLED_STORAGE_KEY, "1");
    } else if (typeof store.removeItem === "function") {
      store.removeItem(SOUND_ENABLED_STORAGE_KEY);
    } else {
      store.setItem(SOUND_ENABLED_STORAGE_KEY, "0");
    }
  } catch {
    /* Ignore storage write restrictions. */
  }
}

export function readSettingsLayoutPreference(storage?: FullStorageLike): SettingsLayoutId {
  try {
    const raw = resolveStorage(storage)?.getItem(SETTINGS_LAYOUT_STORAGE_KEY);
    return isValidSettingsLayout(raw) ? raw : DEFAULT_SETTINGS_LAYOUT;
  } catch {
    return DEFAULT_SETTINGS_LAYOUT;
  }
}

export function writeSettingsLayoutPreference(
  layout: SettingsLayoutId,
  storage?: FullStorageLike
): void {
  try {
    resolveStorage(storage)?.setItem(SETTINGS_LAYOUT_STORAGE_KEY, layout);
  } catch {
    /* Ignore storage write restrictions. */
  }
}

export function applyColorSchemeToDocument(pref: ColorSchemePreference): void {
  if (typeof document === "undefined") return;
  const content = colorSchemeToMetaContent(pref);
  let meta = document.querySelector<HTMLMetaElement>('head > meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "color-scheme";
    document.head.appendChild(meta);
  }
  meta.content = content;
}

export function applyPaletteToDocument(palette: PaletteId): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.palette = palette;
}
