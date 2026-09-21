import type { Metadata } from "next";
import "./globals.css";
import { SiteLanguageProvider } from "@/components/site-language";

export const metadata: Metadata = {
  title: "Flight Intelligence — The logbook that thinks with you",
  description: "An intelligent pilot dashboard and logbook for flights, hours, night time, PF/PM, fleet, routes and simulator data in one personal cockpit.",
  other: { "codex-preview": "development" },
  icons: { icon: "/cockpit/icons/app-icon.svg", shortcut: "/cockpit/icons/app-icon.svg", apple: "/cockpit/icons/icon-192.png" },
};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en" suppressHydrationWarning><body><SiteLanguageProvider>{children}</SiteLanguageProvider></body></html>}
