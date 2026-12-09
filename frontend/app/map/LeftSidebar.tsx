"use client";

import type { ReactNode } from "react";

export function LeftSidebar({ children }: { children: ReactNode }) {
  return (
    <aside className="flex h-full w-full flex-col gap-4 overflow-y-auto bg-[color:var(--paper-surface)] lg:bg-[color:var(--paper-muted)] lg:p-4 lg:w-[22rem] lg:min-w-[22rem] lg:border-r lg:border-[color:var(--border-soft)] xl:w-[25rem] xl:min-w-[25rem]">
      {children}
    </aside>
  );
}
