import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/noto-sans-kr";
import "./globals.css";

import { brand as title, metadataDescription } from "../lib/i18n";
import { requestLanguage } from "../lib/requestLanguage";

export async function generateMetadata(): Promise<Metadata> {
  const description = metadataDescription[await requestLanguage()];
  return {
    title,
    description,
    openGraph: { title, description, siteName: title, type: "website" },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={await requestLanguage()}>
      <body>{children}</body>
    </html>
  );
}
