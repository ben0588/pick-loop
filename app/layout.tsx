import type { Metadata, Viewport } from "next";
import {
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
  buildStructuredDataJsonLd,
} from "../lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: SITE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "utilities",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "zh_TW",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "轉個念 · PickLoop — 免費線上隨機轉盤與決策抽籤工具",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/og-image.png"],
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icon.svg" }],
  },
  manifest: "/manifest.webmanifest",
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#121514" },
  ],
};

const PROD_INIT_SCRIPT = `(function(){try{var d=document.documentElement;var s=localStorage.getItem("pickloop:color-scheme");var m=document.querySelector('head>meta[name="color-scheme"]');if(m){m.content=s==="dark"?"dark":"light";}d.dataset.palette="washi";if(window.innerWidth<1024||localStorage.getItem("pickloop:sidebar-collapsed")==="1"){d.dataset.sidebarCollapsed="1";}}catch(e){}})();`;

const DEV_INIT_SCRIPT = `(function(){try{var d=document.documentElement;var s=localStorage.getItem("pickloop:color-scheme");var m=document.querySelector('head>meta[name="color-scheme"]');if(m){m.content=s==="dark"?"dark":"light";}var p=localStorage.getItem("pickloop:palette");if(p==="washi"||p==="editorial"||p==="mist"||p==="sage"||p==="twilight"){d.dataset.palette=p;}else{d.dataset.palette="washi";}if(window.innerWidth<1024||localStorage.getItem("pickloop:sidebar-collapsed")==="1"){d.dataset.sidebarCollapsed="1";}}catch(e){}})();`;

const APPEARANCE_INIT_SCRIPT =
  process.env.NEXT_PUBLIC_DEV_TOOLS === "1" ? DEV_INIT_SCRIPT : PROD_INIT_SCRIPT;

const STRUCTURED_DATA_JSON = JSON.stringify(buildStructuredDataJsonLd());

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant" data-palette="washi" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light" />
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_INIT_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: STRUCTURED_DATA_JSON }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
