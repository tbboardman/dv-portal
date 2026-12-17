"use client";

import { useSyncExternalStore } from "react";

export type QuizScore = {
  best: number;
  last: number;
  total: number;
  attempts: number;
  passed: boolean;
  lastTakenAt: string;
};

export type Progress = {
  version: 1;
  completedWeeks: number[];
  quizScores: Record<string, QuizScore>;
  checklists: Record<string, boolean>;
};

const KEY = "dv-portal:progress:v1";
const EMPTY: Progress = { version: 1, completedWeeks: [], quizScores: {}, checklists: {} };

let cache: Progress | undefined;
const listeners = new Set<() => void>();

function load(): Progress {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache!;
}

function save(next: Progress) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or disabled: keep in-memory state */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    cache = undefined;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, load, () => EMPTY);
}

export function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function toggleWeekComplete(week: number) {
  const p = load();
  const done = p.completedWeeks.includes(week);
  save({
    ...p,
    completedWeeks: done ? p.completedWeeks.filter((w) => w !== week) : [...p.completedWeeks, week].sort((a, b) => a - b),
  });
}

export function recordQuizScore(week: number, score: number, total: number, passed: boolean) {
  const p = load();
  const prev = p.quizScores[week];
  save({
    ...p,
    quizScores: {
      ...p.quizScores,
      [week]: {
        best: Math.max(prev?.best ?? 0, score),
        last: score,
        total,
        attempts: (prev?.attempts ?? 0) + 1,
        passed: passed || (prev?.passed ?? false),
        lastTakenAt: new Date().toISOString(),
      },
    },
  });
}

export function setChecklistItem(key: string, checked: boolean) {
  const p = load();
  save({ ...p, checklists: { ...p.checklists, [key]: checked } });
}

export function resetProgress() {
  save(EMPTY);
}

type SyncPayload = {
  v: 1;
  w: number[];
  q: Record<string, [best: number, last: number, total: number, attempts: number, passed: 0 | 1, takenAt: number]>;
  c: string[];
};

const toBase64Url = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const fromBase64Url = (s: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (ch) => ch.charCodeAt(0)));

const isCount = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;

export function encodeProgress(): string {
  const p = load();
  const payload: SyncPayload = {
    v: 1,
    w: p.completedWeeks,
    q: Object.fromEntries(
      Object.entries(p.quizScores).map(([week, s]) => [
        week,
        [s.best, s.last, s.total, s.attempts, s.passed ? 1 : 0, Math.floor(Date.parse(s.lastTakenAt) / 1000) || 0],
      ]),
    ),
    c: Object.keys(p.checklists).filter((k) => p.checklists[k]),
  };
  return toBase64Url(JSON.stringify(payload));
}

export function importEncodedProgress(encoded: string): boolean {
  let payload: SyncPayload;
  try {
    payload = JSON.parse(fromBase64Url(encoded));
  } catch {
    return false;
  }
  if (payload?.v !== 1 || !Array.isArray(payload.w) || typeof payload.q !== "object" || !Array.isArray(payload.c)) return false;

  const quizScores: Record<string, QuizScore> = {};
  for (const [week, s] of Object.entries(payload.q ?? {})) {
    if (!Array.isArray(s) || !s.slice(0, 4).every(isCount)) continue;
    const [best, last, total, attempts, passed, takenAt] = s;
    quizScores[week] = { best, last, total, attempts, passed: passed === 1, lastTakenAt: new Date((takenAt || 0) * 1000).toISOString() };
  }
  save({
    version: 1,
    completedWeeks: [...new Set(payload.w.filter((w) => Number.isInteger(w) && w > 0))].sort((a, b) => a - b),
    quizScores,
    checklists: Object.fromEntries(payload.c.filter((k) => typeof k === "string").map((k) => [k, true])),
  });
  return true;
}
