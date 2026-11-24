import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MedCards — Révise tes cours de médecine",
  description:
    "Transforme tes cours PDF en flashcards et QCM validés par plusieurs IA. Spécial médecine.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f5f5f7",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full" data-scroll-behavior="smooth">
      <body className="min-h-dvh">
        <div className="aurora-bg" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
