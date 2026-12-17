import { type StorageLike } from "./storage.ts";

export type ColorSchemePreference = "light" | "dark";
export type ThemeEditionId =
  | "craft-studio"
  | "carnival-pop"
  | "stage-noir"
  | "swiss-kinetic";
export type EffectStyleId = "celebration" | "aurora" | "firework" | "minimal";
export type SettingsLayoutId = "dock" | "drawer" | "floating";

export type SpinPhysicsProfile = {
  windupDeg: number;
  windupOffset: number;
  mainEasing: string;
  overshootDeg: number;
  overshootOffset: number;
  pointerKickBase: number;
  pointerKickRange: number;
  pointerDurationMs: number;
  defaultDurationSeconds: number;
};

export type ThemeEditionPreset = {
  id: ThemeEditionId;
  code: string;
  name: string;
  englishName: string;
  tagline: string;
  bestFor: string;
  defaultEffectStyle: EffectStyleId;
  swatches: readonly [string, string, string];
  spinProfile: SpinPhysicsProfile;
  rationale: {
    uiux: string;
    color: string;
    motion: string;
  };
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
export const THEME_EDITION_STORAGE_KEY = "pickloop:theme-edition";
export const SIDEBAR_COLLAPSED_STORAGE_KEY = "pickloop:sidebar-collapsed";
export const EFFECT_STYLE_STORAGE_KEY = "pickloop:effect-style";
export const SOUND_ENABLED_STORAGE_KEY = "pickloop:sound-enabled";
export const SETTINGS_LAYOUT_STORAGE_KEY = "pickloop:settings-layout";

export const DEFAULT_COLOR_SCHEME: ColorSchemePreference = "light";
export const LIGHT_THEME_EDITION: ThemeEditionId = "carnival-pop";
export const DARK_THEME_EDITION: ThemeEditionId = "stage-noir";
export const DEFAULT_THEME_EDITION: ThemeEditionId = LIGHT_THEME_EDITION;
export const DEFAULT_EFFECT_STYLE: EffectStyleId = "celebration";
export const DEFAULT_SETTINGS_LAYOUT: SettingsLayoutId = "floating";

export function getThemeEditionForColorScheme(
  scheme: ColorSchemePreference
): ThemeEditionId {
  return scheme === "dark" ? DARK_THEME_EDITION : LIGHT_THEME_EDITION;
}

export const THEME_EDITION_PRESETS: readonly ThemeEditionPreset[] = [
  {
    id: "craft-studio",
    code: "V1",
    name: "精工和紙",
    englishName: "Craft Studio",
    tagline: "日常決策首選・精密儀器手感・溫潤耐看",
    bestFor: "今天吃什麼、團隊輪值、每天打開不刺眼",
    defaultEffectStyle: "firework",
    swatches: ["#175b52", "#a84b14", "#f7f6f2"],
    spinProfile: {
      windupDeg: 7,
      windupOffset: 0.04,
      mainEasing: "cubic-bezier(0.08, 0.88, 0.14, 1)",
      overshootDeg: 0,
      overshootOffset: 1,
      pointerKickBase: 12,
      pointerKickRange: 10,
      pointerDurationMs: 92,
      defaultDurationSeconds: 5,
    },
    rationale: {
      uiux: "比照 Dieter Rams 實體轉盤儀器：同心圓角（16/12/8px）、雙層柔和陰影、清晰分區的左右工作台，讓編輯名單與旋轉視覺互不搶戲。",
      color: "和紙微暖底（#F7F6F2）消除白屏眩光；深松青（#175B52）降低選擇焦慮，暖琥珀（#A84B14）只留在指針與定案瞬間建立單一焦點。",
      motion: "精密軸承慣性：-7° 微蓄力回拉＋極順長減速，落定時結果卡以 240ms strong ease-out 俐落浮現，日常連轉十次也不覺拖沓。",
    },
  },
  {
    id: "carnival-pop",
    code: "V2",
    name: "派對遊樂",
    englishName: "Carnival Pop",
    tagline: "聚會抽獎首選・膨潤大圓角・彈跳彩帶慶典",
    bestFor: "聚餐抽獎、尾牙團康、直播互動炒熱氣氛",
    defaultEffectStyle: "celebration",
    swatches: ["#c62e4d", "#1e50c8", "#fff8ef"],
    spinProfile: {
      windupDeg: 13,
      windupOffset: 0.055,
      mainEasing: "cubic-bezier(0.09, 0.9, 0.16, 1)",
      overshootDeg: 2.6,
      overshootOffset: 0.945,
      pointerKickBase: 16,
      pointerKickRange: 12,
      pointerDurationMs: 105,
      defaultDurationSeconds: 5,
    },
    rationale: {
      uiux: "採用 24px 大圓角卡片與立體厚底按鈕（按下時物理貼合），放大盤面字級與指針存在感，讓第一次開啟就能直覺感受「轉轉樂」的遊戲性。",
      color: "奶油暖底搭珊瑚紅（#C62E4D）主按鈕與寶石藍（#1E50C8）輔助，6 色高明度糖果扇區經 WCAG AA 精算，熱鬧活潑同時保有清晰可讀性。",
      motion: "嘉年華彈跳物理：-13° 蓄力起步＋尾段 +2.6° 撞釘回彈歸位，按鈕與結果票根導入 CSS linear() 彈簧微過衝＋3D 翻轉彩帶雙波慶祝。",
    },
  },
  {
    id: "stage-noir",
    code: "V3",
    name: "劇院聚光",
    englishName: "Stage Noir",
    tagline: "大螢幕開獎首選・奢華腕錶盤面・長尾懸念煙火",
    bestFor: "投影機開獎、頒獎儀式、重視懸念與華麗特效",
    defaultEffectStyle: "celebration",
    swatches: ["#9a6608", "#3f4bd6", "#13111a"],
    spinProfile: {
      windupDeg: 10,
      windupOffset: 0.05,
      mainEasing: "cubic-bezier(0.05, 0.93, 0.09, 1)",
      overshootDeg: 0,
      overshootOffset: 1,
      pointerKickBase: 14,
      pointerKickRange: 11,
      pointerDurationMs: 112,
      defaultDurationSeconds: 7,
    },
    rationale: {
      uiux: "襯線標題字體（Noto Serif TC）配金屬細線錶圈與雙層光環，把轉盤塑造成舞台焦點；支援「白金畫廊（淺）」與「黑曜鎏金（深）」雙劇院場景。",
      color: "深曜石與香檳金/星夜靛拉開高明度反差，低明度寶石絲絨扇區讓高空煙火拖尾與高光掃過在舞台上對比最鮮明。",
      motion: "頒獎拆信封節奏：7 秒長尾極緩減速（最後 2 秒像指針逐格逼近答案），搭三段式煙火連發與結果票根金屬掃光，儀式感拉滿。",
    },
  },
  {
    id: "swiss-kinetic",
    code: "V4",
    name: "瑞士機能",
    englishName: "Swiss Kinetic",
    tagline: "極速抽點首選・瑞士幾何格線・零冗餘俐落制動",
    bestFor: "課堂抽點名、Stand-up 輪序、高頻重度工具使用者",
    defaultEffectStyle: "minimal",
    swatches: ["#1644c4", "#c2410c", "#f4f6f9"],
    spinProfile: {
      windupDeg: 3,
      windupOffset: 0.025,
      mainEasing: "cubic-bezier(0.14, 0.85, 0.22, 1)",
      overshootDeg: 0,
      overshootOffset: 1,
      pointerKickBase: 9,
      pointerKickRange: 8,
      pointerDurationMs: 68,
      defaultDurationSeconds: 3,
    },
    rationale: {
      uiux: "瑞士國際主義風格：俐落 8px 小圓角、1.5px 結構線取代厚重陰影（只宣告一次層級）、等寬索引數字與緊湊資訊密度，一眼掃讀大量選項。",
      color: "冷白工程紙配國際電光藍（#1644C4）與訊號橘（#C2410C）指針，6 色像地鐵路線圖般清晰區辨，零多餘漸層干擾判讀。",
      motion: "高頻工具節奏：3 秒極速精準制動＋140ms 介面微轉場，落定僅保留單環精準震波與扇區框線，連續抽選數十人完全不浪費等待時間。",
    },
  },
] as const;

export const EFFECT_STYLE_PRESETS: readonly EffectStylePreset[] = [
  {
    id: "firework",
    name: "煙火狂想",
    badge: "劇院華麗",
    description: "三段式高空煙火連發、拖尾火花與舞台衝擊光波",
  },
  {
    id: "celebration",
    name: "星火盛典",
    badge: "預設推薦",
    description: "流光軌道、跨區火花、雙波 3D 翻轉彩帶與光束聚光",
  },
  {
    id: "aurora",
    name: "極光星瀑",
    badge: "流光夢幻",
    description: "環形極光流線、上升星芒光球與柔亮星塵餘韻",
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
    summary: "底部毛玻璃快捷列一鍵切版本、特效與備份，轉盤旁零捲動操作",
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

const VALID_THEME_EDITIONS = new Set<string>(THEME_EDITION_PRESETS.map((p) => p.id));
const VALID_EFFECT_STYLES = new Set<string>(EFFECT_STYLE_PRESETS.map((e) => e.id));
const VALID_SETTINGS_LAYOUTS = new Set<string>(SETTINGS_LAYOUT_OPTIONS.map((s) => s.id));

export function getThemeEditionPreset(id: ThemeEditionId): ThemeEditionPreset {
  return (
    THEME_EDITION_PRESETS.find((preset) => preset.id === id) ??
    THEME_EDITION_PRESETS[0]
  );
}

export function isValidThemeEdition(value: unknown): value is ThemeEditionId {
  return typeof value === "string" && VALID_THEME_EDITIONS.has(value);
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

export function readThemeEditionOverride(storage?: FullStorageLike): ThemeEditionId | null {
  try {
    const raw = resolveStorage(storage)?.getItem(THEME_EDITION_STORAGE_KEY);
    return isValidThemeEdition(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function readThemeEditionPreference(storage?: FullStorageLike): ThemeEditionId {
  return readThemeEditionOverride(storage) ?? DEFAULT_THEME_EDITION;
}

export function writeThemeEditionPreference(
  edition: ThemeEditionId,
  storage?: FullStorageLike
): void {
  try {
    resolveStorage(storage)?.setItem(THEME_EDITION_STORAGE_KEY, edition);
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
  document.documentElement.dataset.colorScheme = content;
  const metas = document.querySelectorAll<HTMLMetaElement>('head > meta[name="color-scheme"]');
  if (metas.length === 0) {
    const meta = document.createElement("meta");
    meta.name = "color-scheme";
    meta.content = content;
    document.head.appendChild(meta);
    return;
  }
  metas.forEach((meta, index) => {
    if (index === 0) {
      meta.content = content;
    } else {
      meta.remove();
    }
  });
}

export function applyThemeEditionToDocument(edition: ThemeEditionId): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = edition;
}
