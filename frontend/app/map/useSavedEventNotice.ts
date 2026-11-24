import { useCallback, useState } from "react";
import type { MapEvent } from "../../lib/api";

type SavedEventNotice = {
  id: number;
  event: MapEvent;
  isHiddenByFilters: boolean;
};

export function useSavedEventNotice() {
  const [notice, setNotice] = useState<SavedEventNotice | null>(null);
  const dismiss = useCallback(() => setNotice(null), []);

  function show(event: MapEvent, isHiddenByFilters: boolean) {
    setNotice((previous) => ({ id: (previous?.id ?? 0) + 1, event, isHiddenByFilters }));
  }

  return { notice, show, dismiss };
}
