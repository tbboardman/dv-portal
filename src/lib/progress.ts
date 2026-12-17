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
