"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition } from "react";

type ErrorPageProps = {
  reset: () => void;
};

export default function ErrorPage({ reset }: ErrorPageProps) {
  const router = useRouter();

  function handleRetry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <main className="mx-auto w-full max-w-xl p-4 sm:p-6">
      <section role="alert" className="paper-card space-y-4 p-6 sm:p-8">
        <h1 className="text-2xl text-slate-900">This page could not be loaded</h1>
        <p className="text-base text-slate-700">
          Map Journal could not reach its server. Check your connection and try again.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleRetry}
            className="min-h-11 rounded-full bg-[color:var(--topbar-bg)] px-5 text-sm font-semibold text-white"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-full border border-[color:var(--border-soft)] px-5 text-sm font-semibold text-slate-900"
          >
            Back to map
          </Link>
        </div>
      </section>
    </main>
  );
}
