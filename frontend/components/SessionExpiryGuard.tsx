"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { ACCESS_TOKEN_EXPIRED_ERROR } from "../lib/authSession";
import { signOutToSignIn } from "../lib/signOutToSignIn";

export default function SessionExpiryGuard() {
  const { data: session } = useSession();
  const isExpired = session?.error === ACCESS_TOKEN_EXPIRED_ERROR;

  useEffect(() => {
    if (isExpired) {
      void signOutToSignIn();
    }
  }, [isExpired]);

  return null;
}
