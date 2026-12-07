import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Greg Games", template: "%s · Greg Games" },
  description: "Des mini-jeux quotidiens sur tes univers préférés : Hollow Knight, Clash Royale, Outer Wilds, Harry Potter…",
};

export const viewport: Viewport = {
  themeColor: "#0b0d13",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-line/60">
          <div className="mx-auto flex h-14 max-w-5xl items-center px-4">
            <Link href="/" className="font-display text-lg font-bold tracking-tight text-fg">
              Greg<span className="text-accent">Games</span>
            </Link>
          </div>
        </header>

        <div className="flex flex-1 flex-col">{children}</div>

        <footer className="border-t border-line/60">
          <p className="mx-auto max-w-5xl px-4 py-6 text-xs leading-relaxed text-muted">
            Site de fan non officiel, sans but commercial. Aucune affiliation avec les ayants droit des univers présentés ;
            les noms et marques appartiennent à leurs propriétaires respectifs.
          </p>
        </footer>
      </body>
    </html>
  );
}
