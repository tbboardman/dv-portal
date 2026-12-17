"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MarkdownView } from "@/components/MarkdownView";
import { Panel } from "@/components/Panel";
import { Quiz } from "@/components/Quiz";
import { toggleWeekComplete, useProgress } from "@/lib/progress";
import type { TabKind, WeekDetail } from "@/lib/types";

const ALL_TABS: TabKind[] = ["lecture", "homework", "lab", "quiz"];
const TAB_CODE: Record<TabKind, string> = { lecture: "LEC", homework: "HW", lab: "LAB", quiz: "QUIZ" };

export function WeekView({
  detail,
  phaseShort,
  totalWeeks,
  passThreshold,
  prevSlug,
  nextSlug,
}: {
  detail: WeekDetail;
  phaseShort?: string;
  totalWeeks: number;
  passThreshold: number;
  prevSlug?: string;
  nextSlug?: string;
}) {
  const progress = useProgress();
  const [tab, setTab] = useState<TabKind>(detail.tabs[0] ?? "lecture");
  const done = progress.completedWeeks.includes(detail.week);
  const score = progress.quizScores[detail.week];

  useEffect(() => {
    const fromHash = window.location.hash.slice(1) as TabKind;
    if (detail.tabs.includes(fromHash)) setTab(fromHash);
  }, [detail.tabs]);

  const select = (t: TabKind) => {
    setTab(t);
    history.replaceState(null, "", `#${t}`);
  };

  const doc = tab === "quiz" ? undefined : detail.docs[tab];

  return (
    <div className="space-y-6">
      <nav className="flex items-center justify-between gap-3 font-mono text-xs">
        <Link href="/" className="btn px-3 py-1.5 text-[11px]">
          ◂ Dashboard
        </Link>
        <div className="flex gap-2">
          {prevSlug ? (
            <Link href={`/week/${prevSlug}/`} className="btn px-3 py-1.5 text-[11px]">
              ◂ WK {prevSlug}
            </Link>
          ) : null}
          {nextSlug ? (
            <Link href={`/week/${nextSlug}/`} className="btn px-3 py-1.5 text-[11px]">
              WK {nextSlug} ▸
            </Link>
          ) : null}
        </div>
      </nav>

      <Panel className="scanlines">
        <div className="flex flex-col gap-6 p-5 sm:p-7 md:flex-row md:items-end md:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <span className="tag border-amber/50 text-amber">
                WK {detail.slug}/{totalWeeks}
              </span>
              <span className="tag">{phaseShort ?? detail.phase}</span>
              <span className="tag">EST {detail.estimated_hours}H</span>
              {score && (
                <span className={`tag ${score.passed ? "border-phosphor/50 text-phosphor" : "border-alarm/50 text-alarm"}`}>
                  QUIZ BEST {score.best}/{score.total}
                </span>
              )}
            </div>
            <h1 className="font-mono text-2xl leading-tight font-bold sm:text-3xl">{detail.title}</h1>
            <p className="font-mono text-xs text-muted">{detail.phase}</p>
          </div>
          <button
            type="button"
            onClick={() => toggleWeekComplete(detail.week)}
            aria-pressed={done}
            className={`btn shrink-0 px-5 py-3 ${done ? "btn-primary" : "btn-amber"}`}
          >
            <span className={`led ${done ? "led-on" : "led-amber"}`} aria-hidden />
            {done ? "[STATUS: COMPLETE]" : "Mark Week Complete"}
          </button>
        </div>
      </Panel>

      <div role="tablist" aria-label="Week modules" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ALL_TABS.map((t) => {
          const available = detail.tabs.includes(t);
          const active = t === tab;
          return (
            <button
              key={t}
              role="tab"
              type="button"
              aria-selected={active}
              disabled={!available}
              onClick={() => select(t)}
              className={`btn justify-between py-3 ${active ? "border-phosphor bg-phosphor/10 text-phosphor shadow-[inset_0_-2px_0_0_var(--color-phosphor)]" : ""}`}
            >
              <span className="flex items-center gap-2">
                <span className={`led size-2 ${active ? "led-on" : ""}`} aria-hidden />
                {t}
              </span>
              <span className="font-pixel text-[9px] font-normal text-muted">{available ? TAB_CODE[t] : "NO SIG"}</span>
            </button>
          );
        })}
      </div>

      {doc && (
        <Panel
          key={tab}
          label={`[MODE: ${TAB_CODE[tab]}] ${doc.title}`}
          right={<span className="tag shrink-0">{doc.estimated_hours}H</span>}
        >
          {!!doc.references?.length && (
            <nav aria-label="References" className="flex flex-wrap items-center gap-2 border-b border-edge px-5 py-3 sm:px-8">
              <span className="font-pixel text-[10px] tracking-[0.2em] text-amber">REF//</span>
              {doc.references.map((r) => (
                <a
                  key={r.url}
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 border border-edge bg-canvas/60 px-2 py-1 font-mono text-[11px] tracking-wide text-ink shadow-[0_2px_0_0_#05070b] transition-[transform,color,border-color] duration-75 hover:border-phosphor/60 hover:text-phosphor active:translate-y-0.5 active:shadow-none"
                >
                  <span className="led size-1.5 led-on" aria-hidden />
                  {r.label}
                  <span className="text-muted" aria-hidden>
                    ↗
                  </span>
                </a>
              ))}
            </nav>
          )}
          <MarkdownView html={doc.html} storageKey={`w${detail.slug}:${tab}`} className="px-5 py-6 sm:px-8 sm:py-8" />
        </Panel>
      )}
      {tab === "quiz" && detail.quiz && <Quiz key={detail.week} quiz={detail.quiz} passThreshold={passThreshold} />}
    </div>
  );
}
