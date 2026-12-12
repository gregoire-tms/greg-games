import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { AuthButton } from "@/components/AuthButton";
import { MusicToggle } from "@/components/MusicToggle";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Greg Games", template: "%s · Greg Games" },
  description: "Des mini-jeux quotidiens sur tes univers préférés, à commencer par Hollow Knight et Silksong.",
};

export const viewport: Viewport = {
  themeColor: "#0b0d13",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-line/60">
          <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
            <Link href="/" className="font-display text-lg font-bold tracking-tight text-fg">
              Greg<span className="text-accent">Games</span>
            </Link>
            <div className="ml-auto flex items-center gap-2">
              {/* Ces boutons lisent l'adresse de la page : pour une page inconnue, ils attendent le navigateur. */}
              <Suspense fallback={null}>
                <MusicToggle />
                <AuthButton />
              </Suspense>
            </div>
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
