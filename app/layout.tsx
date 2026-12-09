import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "轉個念 · PickLoop", description: "選不出來，就轉個念。用自己的選項，轉出下一個決定。" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-Hant"><body>{children}</body></html>;
}
