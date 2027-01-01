"use client";

import { useSyncExternalStore } from "react";

import { getStoreYear } from "@/src/lib/storeClock";

function subscribe(notify: () => void) {
  // Recheck after tab activation and across a year rollover without a
  // server-wide dynamic render or a hydration mismatch.
  window.addEventListener("focus", notify);
  const interval = window.setInterval(notify, 60_000);
  return () => {
    window.removeEventListener("focus", notify);
    window.clearInterval(interval);
  };
}

export default function CopyrightYear({ initialYear }: { initialYear: number }) {
  const year = useSyncExternalStore(subscribe, getStoreYear, () => initialYear);
  return <>{year}</>;
}
