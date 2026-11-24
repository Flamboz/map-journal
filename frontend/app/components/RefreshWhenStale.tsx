"use client";

import { useRouter } from "next/navigation";
import { useRefreshWhenStale } from "./useRefreshWhenStale";

export default function RefreshWhenStale() {
  const router = useRouter();
  useRefreshWhenStale(() => router.refresh());
  return null;
}
