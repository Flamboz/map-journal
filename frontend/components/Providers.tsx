"use client";
import React from "react";
import { SessionProvider } from "next-auth/react";
import SessionExpiryGuard from "./SessionExpiryGuard";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider
      basePath="/map-journal/api/auth"
      refetchInterval={0}
      refetchOnWindowFocus
    >
      <SessionExpiryGuard />
      {children}
    </SessionProvider>
  );
}
