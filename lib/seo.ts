export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://pickloop.app"
).replace(/\/+$/, "");

export const AUTHOR_HANDLE = "ben0588";
export const AUTHOR_GITHUB_URL = "https://github.com/ben0588";
export const REPO_GITHUB_URL = "https://github.com/ben0588/pick-loop";

export const SITE_NAME = "PickLoop 轉轉樂";
export const SITE_SHORT_NAME = "PickLoop 轉轉樂";
export const SITE_TITLE = "線上轉盤・轉轉樂免費隨機抽籤工具 | PickLoop";
export const SITE_DESCRIPTION =
  "免費免登入的線上轉盤與轉轉樂抽籤工具，採用加密級等機率隨機演算法，支援多轉盤分類、5,000 選項批次貼上、TXT/JSON 備份與手機單手操作。";

export const SITE_KEYWORDS = [
  "線上轉盤",
  "轉轉樂",
  "隨機轉盤",
  "抽籤轉盤",
  "免費抽獎轉盤",
  "幸運轉盤",
  "今天吃什麼轉盤",
  "隨機抽選工具",
  "命運轉盤",
  "決策轉盤",
  "PickLoop",
  "random wheel picker",
];

export const SEO_FAQ_ITEMS = [
  {
    question: "「PickLoop 轉轉樂」的抽籤結果是公平等機率的嗎？",
    answer:
      "是的。系統使用瀏覽器內建的加密安全隨機數產生器（crypto.getRandomValues）搭配無偏差拒絕採樣演算法，每個已啟用的選項都享有完全相同的中籤機率；即使超過 60 個選項以分組色塊呈現，實際抽出機率仍完全相等。",
  },
  {
    question: "我的轉盤清單與選項資料會儲存在哪裡？需要註冊帳號嗎？",
    answer:
      "免註冊、免登入即可直接使用。所有轉盤與選項皆只儲存在你的本機瀏覽器中，不會上傳至任何伺服器；你也可以隨時在設定中匯出完整 JSON 或純文字 TXT 檔案作為備份，或匯入到其他裝置。",
  },
  {
    question: "最多可以建立幾個轉盤與選項？支援一次貼上名單嗎？",
    answer:
      "單一工作區最多支援 200 個獨立轉盤，每個轉盤最多可容納 5,000 個選項；內建「一次貼上多個選項」功能，支援依換行、逗號、頓號或 Tab 自動切分與去重。",
  },
  {
    question: "手機與電腦都可以使用嗎？怎麼啟動轉盤？",
    answer:
      "支援手機、平板與桌機全尺寸響應式操作。你可以直接點擊轉盤中央的「轉」軸心、點擊「開始轉盤」按鈕，或在電腦上按下 Ctrl / ⌘ + Enter 快捷鍵立即啟動轉盤。",
  },
] as const;

export function buildStructuredDataJsonLd() {
  const webApp = {
    "@context": "https://schema.org",
    "@type": "WebApplication" as const,
    name: SITE_NAME,
    alternateName: ["轉轉樂", "PickLoop", "PickLoop 線上轉盤"],
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    inLanguage: "zh-Hant",
    isAccessibleForFree: true,
    author: {
      "@type": "Person",
      name: AUTHOR_HANDLE,
      url: AUTHOR_GITHUB_URL,
    },
    image: `${SITE_URL}/og-image.png`,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "TWD",
    },
    featureList: [
      "加密級無偏差等機率隨機抽選",
      "多轉盤獨立命名與快速切換（上限 200 轉盤）",
      "單轉盤最高支援 5,000 個選項與批次貼上",
      "TXT 與 JSON 本機匯入匯出備份",
      "點擊軸心「轉」直覺啟動與慶祝動畫",
      "免註冊、純本機瀏覽器儲存保護隱私",
    ],
  };

  const faqPage = {
    "@context": "https://schema.org",
    "@type": "FAQPage" as const,
    mainEntity: SEO_FAQ_ITEMS.map((item) => ({
      "@type": "Question" as const,
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer" as const,
        text: item.answer,
      },
    })),
  };

  return [webApp, faqPage] as const;
}
