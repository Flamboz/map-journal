"use client";

import { useSession } from "next-auth/react";

type AuthSession = {
  status: "loading" | "authenticated" | "unauthenticated";
  authToken: string | null;
  currentUserEmail: string | null;
};

export function useAuthSession(): AuthSession {
  const { data: session, status } = useSession();
  return {
    status,
    authToken: session?.accessToken ?? null,
    currentUserEmail: session?.user?.email ?? null,
  };
}
