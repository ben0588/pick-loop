import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  AUTHOR_GITHUB_URL,
  AUTHOR_HANDLE,
  SEO_FAQ_ITEMS,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
  buildStructuredDataJsonLd,
} from "../lib/seo.ts";

test("SEO 設定與 JSON-LD 結構化資料完整有效，並具備作者 GitHub 與 OG 分享圖檔", () => {
  assert.ok(SITE_URL.startsWith("http"));
  assert.ok(AUTHOR_GITHUB_URL.startsWith("https://github.com/"));
  assert.ok(AUTHOR_HANDLE.length >= 2);
  assert.ok(SITE_NAME.includes("轉轉樂"));
  assert.ok(SITE_TITLE.startsWith("線上轉盤・轉轉樂"));
  assert.ok(SITE_TITLE.length >= 12);
  assert.ok(SITE_DESCRIPTION.length >= 40 && SITE_DESCRIPTION.length <= 160);
  assert.ok(SITE_KEYWORDS.length >= 6);
  assert.ok(SEO_FAQ_ITEMS.length >= 3);

  const schemas = buildStructuredDataJsonLd();
  assert.equal(schemas.length, 2);
  assert.equal(schemas[0]["@type"], "WebApplication");
  assert.equal(schemas[0].author.url, AUTHOR_GITHUB_URL);
  assert.equal(schemas[1]["@type"], "FAQPage");
  assert.equal(schemas[1].mainEntity.length, SEO_FAQ_ITEMS.length);

  assert.equal(existsSync(resolve(process.cwd(), "public/og-image.png")), true);
});
