"use client";

import { useRef, useState } from "react";
import { clearLocalActivityState } from "@/src/lib/local-storage";

export function LocalDataControls() {
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState("");
  const triggerRef = useRef<HTMLButtonElement>(null);

  function cancel() {
    setConfirming(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }

  function clearData() {
    const cleared = clearLocalActivityState();
    setConfirming(false);
    setStatus(
      cleared
        ? "Lokale Favoriten und zuletzt geöffnete Ideen wurden gelöscht."
        : "Lokale Daten konnten auf diesem Gerät nicht gelöscht werden.",
    );
    requestAnimationFrame(() => triggerRef.current?.focus());
  }

  return (
    <div className="local-data-controls">
      <button
        ref={triggerRef}
        className="text-button"
        type="button"
        aria-expanded={confirming}
        aria-controls="local-data-confirmation"
        onClick={() => {
          setStatus("");
          setConfirming((current) => !current);
        }}
      >
        Lokale Daten löschen
      </button>
      {confirming ? (
        <div id="local-data-confirmation" className="confirmation-panel">
          <p>Favoriten und zuletzt geöffnete Ideen auf diesem Gerät löschen?</p>
          <div className="button-row button-row--compact">
            <button className="button button--danger" type="button" onClick={clearData}>
              Jetzt löschen
            </button>
            <button className="button button--ghost" type="button" onClick={cancel}>
              Abbrechen
            </button>
          </div>
        </div>
      ) : null}
      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
