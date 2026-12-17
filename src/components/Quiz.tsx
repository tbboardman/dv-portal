"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Panel } from "@/components/Panel";
import { recordQuizScore, useProgress } from "@/lib/progress";
import type { RenderedQuiz } from "@/lib/types";

type Phase = "boot" | "run" | "done";
const LETTERS = "ABCDEFGH";
const pad2 = (n: number) => String(n).padStart(2, "0");
const fmtTime = (s: number) => `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;

export function Quiz({ quiz, passThreshold }: { quiz: RenderedQuiz; passThreshold: number }) {
  const total = quiz.questions.length;
  const limit = quiz.time_limit_minutes ? quiz.time_limit_minutes * 60 : 0;
  const saved = useProgress().quizScores[quiz.week];

  const [phase, setPhase] = useState<Phase>("boot");
  const [timerOn, setTimerOn] = useState(limit > 0);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => Array(total).fill(null));
  const [remaining, setRemaining] = useState(limit);
  const [elapsed, setElapsed] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const startedAt = useRef(0);
  const finished = useRef(false);

  const q = quiz.questions[idx];
  const chosen = answers[idx];
  const score = answers.filter((a, i) => a === quiz.questions[i].correct_index).length;
  const pct = total ? Math.round((score / total) * 100) : 0;
  const passed = pct >= passThreshold;

  const start = () => {
    finished.current = false;
    startedAt.current = Date.now();
    setAnswers(Array(total).fill(null));
    setIdx(0);
    setRemaining(limit);
    setTimedOut(false);
    setPhase("run");
  };

  const finish = useCallback(
    (byTimeout = false) => {
      if (finished.current) return;
      finished.current = true;
      setTimedOut(byTimeout);
      setElapsed(Math.round((Date.now() - startedAt.current) / 1000));
      recordQuizScore(quiz.week, score, total, passed);
      setPhase("done");
    },
    [quiz.week, score, total, passed],
  );

  useEffect(() => {
    if (phase !== "run" || !timerOn || !limit) return;
    const id = window.setInterval(() => {
      const left = Math.max(0, limit - Math.floor((Date.now() - startedAt.current) / 1000));
      setRemaining(left);
      if (left === 0) finish(true);
    }, 250);
    return () => clearInterval(id);
  }, [phase, timerOn, limit, finish]);

  const choose = useCallback(
    (i: number) => {
      if (phase !== "run" || answers[idx] !== null || i >= q.options.length) return;
      setAnswers((a) => a.map((v, j) => (j === idx ? i : v)));
    },
    [phase, answers, idx, q],
  );

  const advance = useCallback(() => {
    if (answers[idx] === null) return;
    if (idx < total - 1) setIdx(idx + 1);
    else finish();
  }, [answers, idx, total, finish]);

  useEffect(() => {
    if (phase !== "run") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      const n = "1234abcd".indexOf(e.key.toLowerCase());
      if (n >= 0) choose(n % 4);
      else if (e.key === "Enter" && answers[idx] !== null) advance();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, choose, advance, answers, idx]);

  if (!total) return <Panel className="p-6 font-mono text-sm text-amber">[NO QUESTIONS IN quiz.json]</Panel>;

  if (phase === "boot") {
    return (
      <Panel label="[MODE: QUIZ] Diagnostic Test Run" right={<span className="tag shrink-0">{total} VECTORS</span>}>
        <div className="space-y-6 p-5 font-mono sm:p-8">
          <div className="space-y-1">
            <p className="font-pixel text-[10px] tracking-[0.2em] text-muted">TEST SUITE</p>
            <h2 className="text-xl font-bold sm:text-2xl">{quiz.title}</h2>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <Stat label="QUESTIONS" value={pad2(total)} />
            <Stat label="TIME LIMIT" value={limit ? fmtTime(limit) : "NONE"} />
            <Stat label="PASS AT" value={`${passThreshold}%`} />
            <Stat label="BEST" value={saved ? `${saved.best}/${saved.total}` : "---"} tone={saved?.passed ? "pass" : undefined} />
          </dl>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-primary px-5 py-3" onClick={start}>
              ▶ Run Diagnostic
            </button>
            {limit > 0 && (
              <button type="button" className="btn py-3" aria-pressed={timerOn} onClick={() => setTimerOn((v) => !v)}>
                <span className={`led size-2 ${timerOn ? "led-amber" : ""}`} aria-hidden />
                Timer: {timerOn ? "ON" : "OFF"}
              </button>
            )}
            {saved && <span className="text-xs text-muted">{saved.attempts} prior run(s)</span>}
          </div>
          <p className="text-xs text-muted">KEYS: 1–4 / A–D select · ENTER next</p>
        </div>
      </Panel>
    );
  }

  if (phase === "done") {
    return (
      <Panel label="Diagnostic Telemetry Readout" right={<span className="tag shrink-0">RUN #{saved?.attempts ?? 1}</span>}>
        <div className="space-y-6 p-5 font-mono sm:p-8">
          <div
            className={`scanlines border p-6 text-center ${passed ? "border-phosphor/60 bg-phosphor/5" : "border-alarm/60 bg-alarm/5"}`}
            role="status"
          >
            <p className={`text-3xl font-bold tracking-[0.15em] sm:text-5xl ${passed ? "text-phosphor [text-shadow:0_0_24px_rgb(0_255_102/0.5)]" : "text-alarm [text-shadow:0_0_24px_rgb(255_77_94/0.5)]"}`}>
              [STATUS: {passed ? "PASS" : "FAIL"}]
            </p>
            <p className="mt-3 text-sm text-muted">
              {timedOut ? "WATCHDOG TIMEOUT · " : ""}SCORE {score}/{total} · {pct}% · THRESHOLD {passThreshold}%
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <Stat label="SCORE" value={`${pct}%`} tone={passed ? "pass" : "fail"} />
            <Stat label="ELAPSED" value={fmtTime(elapsed)} />
            <Stat label="BEST" value={saved ? `${saved.best}/${saved.total}` : "---"} />
            <Stat label="ATTEMPTS" value={pad2(saved?.attempts ?? 1)} />
          </dl>
          <ol className="divide-y divide-edge border border-edge text-xs">
            {quiz.questions.map((qq, i) => {
              const ok = answers[i] === qq.correct_index;
              return (
                <li key={qq.id} className="flex items-center gap-3 px-3 py-2">
                  <span className={`led size-2 ${ok ? "led-on" : "led-alarm"}`} aria-hidden />
                  <span className="text-muted">TEST {pad2(i + 1)}</span>
                  <span className="flex-1 truncate text-muted/70">{qq.id}</span>
                  <span className={ok ? "text-phosphor" : "text-alarm"}>{answers[i] === null ? "SKIP" : ok ? "PASS" : "FAIL"}</span>
                </li>
              );
            })}
          </ol>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary px-5 py-3" onClick={start}>
              ↻ Rerun Diagnostic
            </button>
            <button type="button" className="btn py-3" onClick={() => setPhase("boot")}>
              Exit
            </button>
          </div>
        </div>
      </Panel>
    );
  }

  const correct = chosen !== null && chosen === q.correct_index;
  return (
    <Panel
      label={`TEST ${pad2(idx + 1)}/${pad2(total)}`}
      right={
        timerOn && limit ? (
          <span className={`font-mono text-sm font-bold tabular-nums ${remaining <= 60 ? "animate-blink text-alarm" : "text-amber"}`} aria-live="off">
            T-{fmtTime(remaining)}
          </span>
        ) : (
          <span className="tag shrink-0">TIMER OFF</span>
        )
      }
    >
      <div className="flex gap-1 px-5 pt-4 sm:px-8" aria-hidden>
        {quiz.questions.map((qq, i) => (
          <span
            key={qq.id}
            className={`h-1.5 flex-1 ${
              answers[i] === null
                ? i === idx
                  ? "bg-amber"
                  : "bg-edge"
                : answers[i] === qq.correct_index
                  ? "bg-phosphor shadow-[0_0_6px_rgb(0_255_102/0.7)]"
                  : "bg-alarm"
            }`}
          />
        ))}
      </div>
      <div className="space-y-5 p-5 sm:p-8">
        <div className="prose-hud" dangerouslySetInnerHTML={{ __html: q.questionHtml }} />
        <div className="grid gap-2" role="radiogroup" aria-label="Answer options">
          {q.optionsHtml.map((opt, i) => {
            const isCorrect = i === q.correct_index;
            const isChosen = i === chosen;
            const state =
              chosen === null
                ? "border-edge hover:border-phosphor/60 hover:bg-panel-hi"
                : isCorrect
                  ? "border-phosphor bg-phosphor/10"
                  : isChosen
                    ? "border-alarm bg-alarm/10"
                    : "border-edge opacity-50";
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={isChosen}
                disabled={chosen !== null}
                onClick={() => choose(i)}
                className={`prose-hud flex items-start gap-3 border px-4 py-3 text-left text-[15px] shadow-[0_2px_0_0_#05070b] transition-[transform,box-shadow] duration-75 active:translate-y-0.5 active:shadow-none disabled:cursor-default ${state}`}
              >
                <span className={`font-mono text-xs leading-6 font-bold ${chosen !== null && isCorrect ? "text-phosphor" : "text-muted"}`}>
                  [{LETTERS[i]}]
                </span>
                <span className="flex-1" dangerouslySetInnerHTML={{ __html: opt }} />
                {chosen !== null && (isCorrect || isChosen) && (
                  <span className={`font-mono text-xs leading-6 font-bold ${isCorrect ? "text-phosphor" : "text-alarm"}`}>
                    {isCorrect ? "PASS" : "FAIL"}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {chosen !== null && (
          <div className={`border-l-2 bg-canvas/60 px-4 py-3 ${correct ? "border-phosphor" : "border-alarm"}`} role="status">
            <p className={`mb-2 font-mono text-xs font-bold tracking-wider ${correct ? "text-phosphor" : "text-alarm"}`}>
              &gt; {correct ? "VECTOR PASS" : "VECTOR FAIL"} · DIAGNOSTIC NOTE
            </p>
            <div className="prose-hud text-sm" dangerouslySetInnerHTML={{ __html: q.explanationHtml }} />
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <button type="button" className="btn py-2 text-[11px] text-muted" onClick={() => finish()}>
            Abort
          </button>
          <button type="button" className="btn btn-primary px-5 py-3" disabled={chosen === null} onClick={advance}>
            {idx < total - 1 ? "Next Vector ▸" : "Finish ▸"}
          </button>
        </div>
      </div>
    </Panel>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "pass" | "fail" }) {
  return (
    <div className="border border-edge bg-canvas/50 px-3 py-2">
      <dt className="font-pixel text-[9px] tracking-[0.18em] text-muted">{label}</dt>
      <dd className={`mt-1 text-lg font-bold tabular-nums ${tone === "pass" ? "text-phosphor" : tone === "fail" ? "text-alarm" : "text-ink"}`}>{value}</dd>
    </div>
  );
}
