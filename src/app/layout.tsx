import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "地名トレカ",
  description: "都道府県・市区町村・町丁が人口でランク付けされる地名トレーディングカードガチャ",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body className="bg-slate-100 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
