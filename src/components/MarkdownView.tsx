"use client";

import { useEffect, useRef } from "react";
import { setChecklistItem, useProgress } from "@/lib/progress";

export function MarkdownView({ html, storageKey, className = "" }: { html: string; storageKey?: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { checklists } = useProgress();

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]').forEach((box, i) => {
      if (!storageKey) return;
      box.disabled = false;
      box.dataset.key = `${storageKey}:${i}`;
      box.checked = !!checklists[box.dataset.key];
      box.setAttribute("aria-label", box.parentElement?.textContent?.trim() ?? `Item ${i + 1}`);
    });
  }, [html, storageKey, checklists]);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const timers = new Set<number>();
    const onClick = async (e: MouseEvent) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-copy]");
      if (!btn) return;
      const code = btn.closest(".terminal")?.querySelector("pre")?.textContent ?? "";
      try {
        await navigator.clipboard.writeText(code);
        btn.textContent = "[COPIED]";
      } catch {
        btn.textContent = "[ERR]";
      }
      btn.dataset.copied = "";
      timers.add(
        window.setTimeout(() => {
          btn.textContent = "[COPY]";
          delete btn.dataset.copied;
        }, 1500),
      );
    };
    const onChange = (e: Event) => {
      const box = e.target as HTMLInputElement;
      if (box.type === "checkbox" && box.dataset.key) setChecklistItem(box.dataset.key, box.checked);
    };
    root.addEventListener("click", onClick);
    root.addEventListener("change", onChange);
    return () => {
      root.removeEventListener("click", onClick);
      root.removeEventListener("change", onChange);
      timers.forEach(clearTimeout);
    };
  }, []);

  return <div ref={ref} className={`prose-hud ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
