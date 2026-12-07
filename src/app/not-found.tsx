import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <p className="font-display text-6xl font-bold text-accent">404</p>
      <h1 className="mt-4 font-display text-2xl font-semibold text-fg">Cette page s&apos;est perdue dans l&apos;Abysse.</h1>
      <Link href="/" className="mt-6 rounded-xl bg-accent px-5 py-2.5 font-semibold text-page transition hover:brightness-110">
        Retour à l&apos;accueil
      </Link>
    </main>
  );
}
