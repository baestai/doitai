import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "두잇AI - 하루 5분 AI 습관",
  description: "AI 왕초보를 위한 듀오링고식 생활 AI 학습 앱"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
