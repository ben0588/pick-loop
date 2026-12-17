import { test } from "node:test";
import assert from "node:assert/strict";
import {
  COLOR_SCHEME_STORAGE_KEY,
  DARK_THEME_EDITION,
  DEFAULT_COLOR_SCHEME,
  DEFAULT_EFFECT_STYLE,
  DEFAULT_SETTINGS_LAYOUT,
  DEFAULT_THEME_EDITION,
  EFFECT_STYLE_PRESETS,
  EFFECT_STYLE_STORAGE_KEY,
  LIGHT_THEME_EDITION,
  SETTINGS_LAYOUT_OPTIONS,
  SETTINGS_LAYOUT_STORAGE_KEY,
  SIDEBAR_COLLAPSED_STORAGE_KEY,
  SOUND_ENABLED_STORAGE_KEY,
  THEME_EDITION_PRESETS,
  THEME_EDITION_STORAGE_KEY,
  colorSchemeToMetaContent,
  getThemeEditionForColorScheme,
  getThemeEditionPreset,
  isValidColorScheme,
  isValidEffectStyle,
  isValidSettingsLayout,
  isValidThemeEdition,
  readColorSchemePreference,
  readEffectStylePreference,
  readSettingsLayoutPreference,
  readSidebarCollapsed,
  readSoundEnabledPreference,
  readThemeEditionOverride,
  readThemeEditionPreference,
  writeColorSchemePreference,
  writeEffectStylePreference,
  writeSettingsLayoutPreference,
  writeSidebarCollapsed,
  writeSoundEnabledPreference,
  writeThemeEditionPreference,
} from "../lib/preferences.ts";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
}

test("深淺模式預設為淺色，僅支援淺色與深色互相切換並安全回退無效資料", () => {
  const mem = createMemoryStorage();
  assert.equal(DEFAULT_COLOR_SCHEME, "light");
  assert.equal(readColorSchemePreference(mem), "light");

  writeColorSchemePreference("dark", mem);
  assert.equal(mem.store.get(COLOR_SCHEME_STORAGE_KEY), "dark");
  assert.equal(readColorSchemePreference(mem), "dark");

  writeColorSchemePreference("light", mem);
  assert.equal(mem.store.get(COLOR_SCHEME_STORAGE_KEY), "light");
  assert.equal(readColorSchemePreference(mem), "light");

  // Legacy "system" or invalid strings safely fall back to light
  mem.setItem(COLOR_SCHEME_STORAGE_KEY, "system");
  assert.equal(readColorSchemePreference(mem), "light");
  mem.setItem(COLOR_SCHEME_STORAGE_KEY, "invalid");
  assert.equal(readColorSchemePreference(mem), "light");

  assert.equal(colorSchemeToMetaContent("light"), "light");
  assert.equal(colorSchemeToMetaContent("dark"), "dark");
  assert.equal(isValidColorScheme("light"), true);
  assert.equal(isValidColorScheme("dark"), true);
  assert.equal(isValidColorScheme("system"), false);
});

test("設計版本預設為派對遊樂，支援全部 4 套版本（含物理參數與理據）並安全回退無效資料", () => {
  const mem = createMemoryStorage();
  assert.equal(DEFAULT_THEME_EDITION, "carnival-pop");
  assert.equal(LIGHT_THEME_EDITION, "carnival-pop");
  assert.equal(DARK_THEME_EDITION, "stage-noir");
  assert.equal(getThemeEditionForColorScheme("light"), "carnival-pop");
  assert.equal(getThemeEditionForColorScheme("dark"), "stage-noir");
  assert.equal(getThemeEditionPreset("carnival-pop").defaultEffectStyle, "celebration");
  assert.equal(getThemeEditionPreset("stage-noir").defaultEffectStyle, "celebration");
  assert.equal(readThemeEditionOverride(mem), null);
  assert.equal(readThemeEditionPreference(mem), "carnival-pop");
  assert.equal(THEME_EDITION_PRESETS.length, 4);

  for (const preset of THEME_EDITION_PRESETS) {
    assert.equal(isValidThemeEdition(preset.id), true);
    assert.equal(getThemeEditionPreset(preset.id).id, preset.id);
    assert.ok(preset.rationale.uiux.length >= 10);
    assert.ok(preset.rationale.color.length >= 10);
    assert.ok(preset.rationale.motion.length >= 10);
    assert.ok(preset.spinProfile.defaultDurationSeconds >= 2);
    writeThemeEditionPreference(preset.id, mem);
    assert.equal(mem.store.get(THEME_EDITION_STORAGE_KEY), preset.id);
    assert.equal(readThemeEditionPreference(mem), preset.id);
  }

  mem.setItem(THEME_EDITION_STORAGE_KEY, "unknown-edition");
  assert.equal(readThemeEditionOverride(mem), null);
  assert.equal(readThemeEditionPreference(mem), DEFAULT_THEME_EDITION);
  assert.equal(isValidThemeEdition("unknown-edition"), false);
});

test("側欄收合（專注模式）偏好讀寫與儲存空間異常保護", () => {
  const mem = createMemoryStorage();
  assert.equal(readSidebarCollapsed(mem), false);

  writeSidebarCollapsed(true, mem);
  assert.equal(mem.store.get(SIDEBAR_COLLAPSED_STORAGE_KEY), "1");
  assert.equal(readSidebarCollapsed(mem), true);

  writeSidebarCollapsed(false, mem);
  assert.equal(mem.store.has(SIDEBAR_COLLAPSED_STORAGE_KEY), false);
  assert.equal(readSidebarCollapsed(mem), false);

  const throwingStorage = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
    removeItem: () => {
      throw new Error("blocked");
    },
  };
  assert.equal(readColorSchemePreference(throwingStorage), "light");
  assert.equal(readThemeEditionPreference(throwingStorage), DEFAULT_THEME_EDITION);
  assert.equal(readSidebarCollapsed(throwingStorage), false);
  assert.doesNotThrow(() => writeColorSchemePreference("dark", throwingStorage));
  assert.doesNotThrow(() => writeThemeEditionPreference("craft-studio", throwingStorage));
  assert.doesNotThrow(() => writeSidebarCollapsed(true, throwingStorage));
});

test("特效風格、音效開關與設定樣式偏好讀寫正確且具備安全回退", () => {
  const mem = createMemoryStorage();
  assert.equal(DEFAULT_EFFECT_STYLE, "celebration");
  assert.equal(readEffectStylePreference(mem), "celebration");
  assert.equal(EFFECT_STYLE_PRESETS.length, 4);

  for (const preset of EFFECT_STYLE_PRESETS) {
    assert.equal(isValidEffectStyle(preset.id), true);
    writeEffectStylePreference(preset.id, mem);
    assert.equal(mem.store.get(EFFECT_STYLE_STORAGE_KEY), preset.id);
    assert.equal(readEffectStylePreference(mem), preset.id);
  }
  mem.setItem(EFFECT_STYLE_STORAGE_KEY, "unknown");
  assert.equal(readEffectStylePreference(mem), DEFAULT_EFFECT_STYLE);
  assert.equal(isValidEffectStyle("unknown"), false);

  assert.equal(readSoundEnabledPreference(mem), false);
  writeSoundEnabledPreference(true, mem);
  assert.equal(mem.store.get(SOUND_ENABLED_STORAGE_KEY), "1");
  assert.equal(readSoundEnabledPreference(mem), true);
  writeSoundEnabledPreference(false, mem);
  assert.equal(mem.store.has(SOUND_ENABLED_STORAGE_KEY), false);
  assert.equal(readSoundEnabledPreference(mem), false);

  assert.equal(readSettingsLayoutPreference(mem), DEFAULT_SETTINGS_LAYOUT);
  assert.equal(SETTINGS_LAYOUT_OPTIONS.length, 3);
  for (const layout of SETTINGS_LAYOUT_OPTIONS) {
    assert.equal(isValidSettingsLayout(layout.id), true);
    writeSettingsLayoutPreference(layout.id, mem);
    assert.equal(mem.store.get(SETTINGS_LAYOUT_STORAGE_KEY), layout.id);
    assert.equal(readSettingsLayoutPreference(mem), layout.id);
  }
  mem.setItem(SETTINGS_LAYOUT_STORAGE_KEY, "invalid");
  assert.equal(readSettingsLayoutPreference(mem), DEFAULT_SETTINGS_LAYOUT);
});
