"use client";

import { useEffect } from "react";
import { signOut, useSession } from "next-auth/react";
import { ACCESS_TOKEN_EXPIRED_ERROR } from "../lib/authSession";
import { withBasePath } from "../lib/basePath";

export default function SessionExpiryGuard() {
  const { data: session } = useSession();
  const isExpired = session?.error === ACCESS_TOKEN_EXPIRED_ERROR;

  useEffect(() => {
    if (isExpired) {
      void signOut({ callbackUrl: withBasePath("/auth/signin") });
    }
  }, [isExpired]);

  return null;
}
