import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Flight Intelligence — O logbook que pensa contigo",
  description: "Dashboard e logbook inteligente para pilotos: voos, horas, night time, PF/PM, frota, rotas e simulador num cockpit pessoal.",
  other: { "codex-preview": "development" },
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="pt"><body>{children}</body></html>}
