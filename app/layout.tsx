import type { Metadata, Viewport } from "next";
import {
  AUTHOR_GITHUB_URL,
  AUTHOR_HANDLE,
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
  authors: [{ name: AUTHOR_HANDLE, url: AUTHOR_GITHUB_URL }],
  creator: AUTHOR_HANDLE,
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
        alt: SITE_TITLE,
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
    { media: "(prefers-color-scheme: light)", color: "#fff8ef" },
    { media: "(prefers-color-scheme: dark)", color: "#111016" },
  ],
};

const PROD_INIT_SCRIPT = `(function(){try{var d=document.documentElement;var s=localStorage.getItem("pickloop:color-scheme");var dark=s==="dark";var m=document.querySelector('head>meta[name="color-scheme"]');if(m){m.content=dark?"dark":"light";}d.dataset.theme=dark?"stage-noir":"carnival-pop";if(window.innerWidth<1024||localStorage.getItem("pickloop:sidebar-collapsed")==="1"){d.dataset.sidebarCollapsed="1";}}catch(e){}})();`;

const DEV_INIT_SCRIPT = `(function(){try{var d=document.documentElement;var s=localStorage.getItem("pickloop:color-scheme");var m=document.querySelector('head>meta[name="color-scheme"]');if(m){m.content=s==="dark"?"dark":"light";}var t=localStorage.getItem("pickloop:theme-edition");if(t==="craft-studio"||t==="carnival-pop"||t==="stage-noir"||t==="swiss-kinetic"){d.dataset.theme=t;}else{d.dataset.theme="carnival-pop";}if(window.innerWidth<1024||localStorage.getItem("pickloop:sidebar-collapsed")==="1"){d.dataset.sidebarCollapsed="1";}}catch(e){}})();`;

const APPEARANCE_INIT_SCRIPT =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_DEV_TOOLS === "1"
    ? DEV_INIT_SCRIPT
    : PROD_INIT_SCRIPT;

const STRUCTURED_DATA_JSON = JSON.stringify(buildStructuredDataJsonLd());

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant" data-theme="carnival-pop" suppressHydrationWarning>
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
