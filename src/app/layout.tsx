import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/literata";
import "@fontsource-variable/instrument-sans";
import "@fontsource/gowun-batang/400.css";
import "@fontsource/gowun-batang/700.css";
import "./between-the-lines.css";
import ClientSetup from "./btl-client-setup";
import "@fontsource-variable/literata/wght-italic.css";

export const metadata: Metadata = {
  title: "Between the Lines",
  description: "Your private Korean flashcard library.",
  applicationName: "Between the Lines",
  manifest: "/manifest.webmanifest",
  icons: { apple: "/between-the-lines/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Between the Lines" },
};

export const viewport: Viewport = { themeColor: "#f8f7fb", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body><ClientSetup />{children}</body></html>;
}
