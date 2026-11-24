import { useEffect, useMemo, useRef } from "react";

type PendingRevoke = { urls: string[]; timeoutId: number };

export function useObjectUrls(files: readonly File[]): string[] {
  const urls = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  const pendingRevokeRef = useRef<PendingRevoke | null>(null);

  useEffect(() => {
    if (pendingRevokeRef.current?.urls === urls) {
      window.clearTimeout(pendingRevokeRef.current.timeoutId);
      pendingRevokeRef.current = null;
    }

    return () => {
      // Deferred so StrictMode's immediate re-run with the same URLs can cancel it.
      const timeoutId = window.setTimeout(() => urls.forEach((url) => URL.revokeObjectURL(url)), 0);
      pendingRevokeRef.current = { urls, timeoutId };
    };
  }, [urls]);

  return urls;
}
