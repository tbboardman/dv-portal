"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Panel } from "@/components/Panel";
import { encodeProgress, resetProgress, useHydrated, useProgress } from "@/lib/progress";
import type { Course, WeekSummary } from "@/lib/types";

const pad2 = (n: number) => String(n).padStart(2, "0");

export function getResumeWeek(weeks: WeekSummary[], completed: number[]) {
  return weeks.find((w) => !completed.includes(w.week)) ?? weeks.at(-1);
}

export function Dashboard({ course, weeks }: { course: Course; weeks: WeekSummary[] }) {
  const progress = useProgress();
  const hydrated = useHydrated();
  const byWeek = new Map(weeks.map((w) => [w.week, w]));
  const completed = progress.completedWeeks.filter((w) => w <= course.total_weeks);
  const resume = getResumeWeek(weeks, completed);
  const pct = (completed.length / course.total_weeks) * 100;
  const scores = Object.values(progress.quizScores).filter((s) => s.total > 0);
  const avgQuiz = scores.length ? (scores.reduce((s, q) => s + q.best / q.total, 0) / scores.length) * 100 : null;
  const hoursLogged = completed.reduce((s, w) => s + (byWeek.get(w)?.estimated_hours ?? 0), 0);
  const hoursTotal = weeks.reduce((s, w) => s + w.estimated_hours, 0);

  return (
    <div className="space-y-8">
      <Panel className="scanlines overflow-hidden">
        <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <span className="tag text-phosphor">[MISSION CONTROL]</span>
              <span className="tag">[MODE: STUDY]</span>
            </div>
            <h1 className="font-mono text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
              {course.title}
              <span className="animate-blink text-phosphor">_</span>
            </h1>
            <p className="max-w-xl font-mono text-sm text-muted">{course.subtitle}</p>
            {resume ? (
              <Link href={`/week/${resume.slug}/`} className="btn btn-primary mt-2 px-5 py-3">
                <span aria-hidden>▶</span> Resume // WK {resume.slug}
                <span className="hidden font-normal tracking-normal normal-case text-phosphor/70 sm:inline">— {resume.title}</span>
              </Link>
            ) : (
              <p className="tag text-amber">[NO WEEKS FOUND IN /content]</p>
            )}
          </div>

          <div className="lg:w-80">
            <div className="flex items-baseline justify-between font-mono">
              <span className="font-pixel text-[11px] tracking-[0.2em] text-muted">COMPLETION</span>
              <span className="text-4xl font-bold text-phosphor tabular-nums [text-shadow:0_0_18px_rgb(0_255_102/0.45)]">
                {hydrated ? pct.toFixed(1) : "--.-"}
                <span className="text-lg text-phosphor/60">%</span>
              </span>
            </div>
            <div className="mt-3 grid grid-cols-12 gap-1" aria-label={`${completed.length} of ${course.total_weeks} weeks complete`}>
              {Array.from({ length: course.total_weeks }, (_, i) => (
                <span
                  key={i}
                  className={`h-3 border ${completed.includes(i + 1) ? "border-phosphor bg-phosphor shadow-[0_0_8px_rgb(0_255_102/0.6)]" : "border-edge bg-canvas"}`}
                />
              ))}
            </div>
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Readout label="WEEKS COMPLETE" value={`${pad2(completed.length)}/${course.total_weeks}`} />
        <Readout label="CHANNELS ONLINE" value={`${pad2(weeks.length)}/${course.total_weeks}`} tone="amber" />
        <Readout label="AVG QUIZ (BEST)" value={avgQuiz === null ? "---" : `${avgQuiz.toFixed(0)}%`} />
        <Readout label="HOURS LOGGED" value={`${hoursLogged}/${hoursTotal}h`} tone="amber" />
      </div>

      <Panel
        label="Step Sequencer // 24-Week Pattern"
        right={
          <div className="hidden items-center gap-4 font-mono text-[10px] tracking-wider text-muted md:flex">
            <Legend cls="led-on" text="COMPLETE" />
            <Legend cls="led-amber" text="CURRENT" />
            <Legend cls="" text="READY" />
            <Legend cls="opacity-30" text="NO SIGNAL" />
          </div>
        }
      >
        <div className="divide-y divide-edge">
          {course.phases.map((phase) => {
            const phaseWeeks = Array.from({ length: phase.end_week - phase.start_week + 1 }, (_, i) => phase.start_week + i);
            const phaseDone = phaseWeeks.filter((w) => completed.includes(w)).length;
            return (
              <div key={phase.id} className="grid gap-3 p-4 sm:p-5 md:grid-cols-[200px_1fr] md:items-center">
                <div className="flex items-center justify-between gap-3 md:block md:space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="border border-amber/50 px-1.5 py-0.5 font-pixel text-[10px] text-amber">CH{phase.id}</span>
                    <span className="font-mono text-sm font-semibold tracking-wider">{phase.short}</span>
                  </div>
                  <p className="font-mono text-[11px] text-muted">
                    WK {pad2(phase.start_week)}–{pad2(phase.end_week)} · {phaseDone}/{phaseWeeks.length} DONE
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 sm:gap-3">
                  {phaseWeeks.map((w) => (
                    <Pad
                      key={w}
                      week={w}
                      summary={byWeek.get(w)}
                      done={completed.includes(w)}
                      current={hydrated && resume?.week === w && !completed.includes(w)}
                      score={progress.quizScores[w]}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      <div className="flex flex-wrap justify-end gap-3">
        <CopySyncButton siteUrl={course.site_url} />
        <button
          type="button"
          className="btn text-[10px] text-muted hover:text-alarm"
          onClick={() => confirm("Purge all locally stored progress, quiz scores and checklists?") && resetProgress()}
        >
          [Purge Telemetry]
        </button>
      </div>
    </div>
  );
}

function CopySyncButton({ siteUrl }: { siteUrl: string }) {
  const [label, setLabel] = useState<string | null>(null);
  const timer = useRef<number>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${siteUrl.replace(/\/$/, "")}/#s=${encodeProgress()}`);
      setLabel("[TELEMETRY URL COPIED]");
    } catch {
      setLabel("[COPY FAILED]");
    }
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setLabel(null), 2500);
  };

  return (
    <button type="button" className={`btn text-[10px] ${label ? "border-phosphor/70 text-phosphor" : "text-muted hover:text-phosphor"}`} onClick={copy}>
      {label ?? "[Copy Sync URL]"}
    </button>
  );
}

function Readout({ label, value, tone = "phosphor" }: { label: string; value: string; tone?: "phosphor" | "amber" }) {
  return (
    <Panel className="p-4">
      <p className="font-pixel text-[10px] tracking-[0.18em] text-muted">{label}</p>
      <p className={`mt-2 font-mono text-2xl font-bold tabular-nums ${tone === "amber" ? "text-amber" : "text-phosphor"}`}>{value}</p>
    </Panel>
  );
}

function Legend({ cls, text }: { cls: string; text: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`led size-2 ${cls}`} /> {text}
    </span>
  );
}

function Pad({
  week,
  summary,
  done,
  current,
  score,
}: {
  week: number;
  summary?: WeekSummary;
  done: boolean;
  current: boolean;
  score?: { best: number; total: number };
}) {
  const base =
    "group relative flex size-[4.5rem] flex-col justify-between border p-2 font-mono transition-[transform,box-shadow,border-color,background-color] duration-75 sm:size-20";
  if (!summary) {
    return (
      <div
        className={`${base} cursor-not-allowed border-edge/60 text-muted/40 [background:repeating-linear-gradient(135deg,transparent_0_6px,rgb(38_48_66/0.35)_6px_7px)]`}
        title={`Week ${week}: no content yet`}
      >
        <span className="led size-2 opacity-30" />
        <span className="text-xl font-bold">{pad2(week)}</span>
        <span className="font-pixel text-[8px] tracking-wider">NO SIG</span>
      </div>
    );
  }
  const state = done
    ? "border-phosphor/70 bg-phosphor/10 text-phosphor shadow-[inset_0_0_18px_rgb(0_255_102/0.15)]"
    : current
      ? "animate-pulse-amber border-amber bg-amber/10 text-amber"
      : "border-edge-hi bg-panel-hi text-ink hover:border-phosphor/60";
  return (
    <Link
      href={`/week/${summary.slug}/`}
      title={`Week ${week}: ${summary.title}`}
      className={`${base} ${state} shadow-[0_3px_0_0_#05070b] active:translate-y-0.5 active:shadow-none`}
    >
      <span className="flex items-center justify-between">
        <span className={`led size-2 ${done ? "led-on" : current ? "led-amber" : ""}`} />
        {score && <span className="text-[9px] text-muted tabular-nums">{Math.round((score.best / score.total) * 100)}%</span>}
      </span>
      <span className="text-xl font-bold tabular-nums">{pad2(week)}</span>
      <span className="font-pixel text-[8px] tracking-wider opacity-80">{done ? "DONE" : current ? "NOW" : "READY"}</span>
    </Link>
  );
}
