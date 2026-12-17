import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

type ColorPair = { light: string; dark: string };
type TokenMap = Record<string, ColorPair>;

function relativeLuminance(hex: string): number {
  const value = parseInt(hex.slice(1), 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function extractBlock(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\n\\}`, "m"));
  assert.ok(match, `找不到 CSS 區塊：${selector}`);
  return match[1];
}

function parseLightDarkTokens(block: string): TokenMap {
  const tokens: TokenMap = {};
  const regex = /(--[a-z0-9-]+)\s*:\s*light-dark\(\s*(#[0-9a-fA-F]{6})\s*,\s*(#[0-9a-fA-F]{6})\s*\)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(block)) !== null) {
    tokens[match[1]] = { light: match[2], dark: match[3] };
  }
  return tokens;
}

test("全站 4 套設計版本於淺色與深色模式皆通過 WCAG 2.2 AA 對比度檢核", () => {
  const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");
  const baseTokens = parseLightDarkTokens(extractBlock(css, ":root"));

  const editions: Array<{ name: string; tokens: TokenMap }> = [
    { name: "craft-studio", tokens: baseTokens },
    {
      name: "carnival-pop",
      tokens: {
        ...baseTokens,
        ...parseLightDarkTokens(extractBlock(css, ':root[data-theme="carnival-pop"]')),
      },
    },
    {
      name: "stage-noir",
      tokens: {
        ...baseTokens,
        ...parseLightDarkTokens(extractBlock(css, ':root[data-theme="stage-noir"]')),
      },
    },
    {
      name: "swiss-kinetic",
      tokens: {
        ...baseTokens,
        ...parseLightDarkTokens(extractBlock(css, ':root[data-theme="swiss-kinetic"]')),
      },
    },
  ];

  for (const { name, tokens } of editions) {
    for (const mode of ["light", "dark"] as const) {
      const get = (token: string) => {
        assert.ok(tokens[token], `${name} 缺少 token ${token}`);
        return tokens[token][mode];
      };

      const checks: Array<[string, string, string, number]> = [
        ["ink / bg", get("--ink"), get("--bg"), 4.5],
        ["ink / surface", get("--ink"), get("--surface"), 4.5],
        ["ink-secondary / surface", get("--ink-secondary"), get("--surface"), 4.5],
        ["ink-secondary / accent-soft", get("--ink-secondary"), get("--accent-soft"), 4.5],
        ["muted / bg", get("--muted"), get("--bg"), 4.5],
        ["muted / surface", get("--muted"), get("--surface"), 4.5],
        ["muted / surface-muted", get("--muted"), get("--surface-muted"), 4.5],
        ["accent / surface", get("--accent"), get("--surface"), 4.5],
        ["accent / accent-soft", get("--accent"), get("--accent-soft"), 4.5],
        ["seal / surface", get("--seal"), get("--surface"), 4.5],
        ["seal / seal-soft", get("--seal"), get("--seal-soft"), 4.5],
        ["white / seal-solid", "#ffffff", get("--seal-solid"), 4.5],
        ["white / accent-solid", "#ffffff", get("--accent-solid"), 4.5],
        ["white / accent-solid-end", "#ffffff", get("--accent-solid-end"), 4.5],
        ["danger / surface", get("--danger"), get("--surface"), 4.5],
        ["danger / danger-soft", get("--danger"), get("--danger-soft"), 4.5],
        ["white / danger-solid", "#ffffff", get("--danger-solid"), 4.5],
        ["success / surface", get("--success"), get("--surface"), 4.5],
        ["success / success-soft", get("--success"), get("--success-soft"), 4.5],
        ["control-border / surface", get("--control-border"), get("--surface"), 3.0],
        ["check-bg / surface", get("--check-bg"), get("--surface"), 3.0],
        ["check-fg / check-bg", get("--check-fg"), get("--check-bg"), 4.5],
        ["focus-ring / surface", get("--focus-ring"), get("--surface"), 3.0],
        ["focus-ring / bg", get("--focus-ring"), get("--bg"), 3.0],
        ["wheel-text / slice-1", get("--wheel-text"), get("--slice-1"), 4.5],
        ["wheel-text / slice-2", get("--wheel-text"), get("--slice-2"), 4.5],
        ["wheel-text / slice-3", get("--wheel-text"), get("--slice-3"), 4.5],
        ["wheel-text / slice-4", get("--wheel-text"), get("--slice-4"), 4.5],
        ["wheel-text / slice-5", get("--wheel-text"), get("--slice-5"), 4.5],
        ["wheel-text / slice-6", get("--wheel-text"), get("--slice-6"), 4.5],
      ];

      for (const [label, fg, bg, minRatio] of checks) {
        const ratio = contrastRatio(fg, bg);
        assert.ok(
          ratio >= minRatio,
          `[${name} / ${mode}] ${label} (${fg} on ${bg}) 對比度 ${ratio.toFixed(2)} 低於 ${minRatio}`
        );
      }
    }
  }
});

test("globals.css 維持 Stageshow 隔離、深淺模式映射、pointer hover 與行動 RWD 保護", () => {
  const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");
  assert.match(css, /:root\[data-color-scheme="dark"\]/);
  assert.match(css, /:root\[data-color-scheme="light"\]/);
  assert.match(css, /button:not\(:where\(\.ss-stage \*\)\)/);
  assert.match(css, /@media \(forced-colors: active\)/);
  assert.match(css, /@media \(hover: hover\) and \(pointer: fine\)/);
  assert.match(css, /width:\s*min\(100%,\s*420px/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
  assert.match(css, /\.app-shell\s*\{[\s\S]*?display:\s*flex;[\s\S]*?flex-direction:\s*column;[\s\S]*?min-block-size:\s*100dvh;/);
  assert.match(css, /\.app-frame\s*\{[\s\S]*?flex:\s*1 0 auto;/);
  assert.match(css, /\.site-footer\s*\{[\s\S]*?flex:\s*0 0 auto;/);
});
