import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "轉個念 · PickLoop",
  description: "選不出來，就轉個念。用自己的選項，轉出下一個決定。",
};

const APPEARANCE_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("pickloop:color-scheme");var m=document.querySelector('head>meta[name="color-scheme"]');if(m){m.content=s==="dark"?"dark":"light";}var p=localStorage.getItem("pickloop:palette");if(p==="washi"||p==="editorial"||p==="mist"||p==="sage"||p==="twilight"){document.documentElement.dataset.palette=p;}else{document.documentElement.dataset.palette="washi";}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant" data-palette="washi" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light" />
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
