"use client";

import { useEffect, useState } from "react";

/** Exposes when client event handlers are ready after the streamed server HTML. */
export function HydrationStatus() {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => setHydrated(true), []);

  return (
    <span
      className="sr-only"
      data-testid="hydration-status"
      data-hydrated={hydrated ? "true" : "false"}
      aria-hidden="true"
    />
  );
}
