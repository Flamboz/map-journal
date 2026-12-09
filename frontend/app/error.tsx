"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { Button, ButtonVariant, buttonClassName } from "./components/Button";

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
          <Button variant={ButtonVariant.Primary} onClick={handleRetry}>
            Try again
          </Button>
          <Link href="/" className={buttonClassName({ variant: ButtonVariant.Secondary })}>
            Back to map
          </Link>
        </div>
      </section>
    </main>
  );
}
