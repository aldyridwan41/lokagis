"use client";

import { useCallback, useState } from "react";
import {
  readFocusSelection,
  writeFocusSelection,
  type FocusSelection,
} from "@/lib/focus-wilayah";

export function useFocusSelection() {
  const [selection, setSelectionState] = useState<FocusSelection>(() =>
    readFocusSelection(),
  );

  const setSelection = useCallback((next: FocusSelection) => {
    writeFocusSelection(next);
    setSelectionState(next);
  }, []);

  return { selection, setSelection };
}
