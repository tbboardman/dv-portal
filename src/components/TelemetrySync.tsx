"use client";

import { useEffect, useState } from "react";
import { importEncodedProgress } from "@/lib/progress";

const PREFIX = "#s=";

export function TelemetrySync() {
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    const restore = () => {
      const { hash, pathname, search } = window.location;
      if (!hash.startsWith(PREFIX)) return;
      const ok = importEncodedProgress(hash.slice(PREFIX.length));
      history.replaceState(null, "", pathname + search);
      setNotice(ok ? { ok, text: "[TELEMETRY RESTORED]" } : { ok, text: "[SYNC URL INVALID]" });
      clearTimeout(timer);
      timer = window.setTimeout(() => setNotice(null), 4000);
    };
    restore();
    window.addEventListener("hashchange", restore);
    return () => {
      window.removeEventListener("hashchange", restore);
      clearTimeout(timer);
    };
  }, []);

  if (!notice) return null;
  return (
    <div
      role="status"
      className={`fixed right-4 bottom-4 z-50 flex items-center gap-2 border bg-panel px-4 py-3 font-mono text-xs font-semibold tracking-widest shadow-[0_4px_0_0_#05070b] ${
        notice.ok ? "border-phosphor/70 text-phosphor" : "border-alarm/70 text-alarm"
      }`}
    >
      <span className={`led size-2 ${notice.ok ? "led-on" : "led-alarm"}`} aria-hidden />
      {notice.text}
    </div>
  );
}
