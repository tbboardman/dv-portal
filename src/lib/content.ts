import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { renderInline, renderMarkdown } from "./markdown";
import type { Course, DocKind, Frontmatter, QuizFile, Reference, ReferencePage, RenderedDoc, RenderedQuiz, TabKind, WeekDetail, WeekSummary } from "./types";

const CONTENT_DIR = path.join(process.cwd(), "content");
const WEEK_DIR = /^week-(\d{2})$/;
const DOC_KINDS: DocKind[] = ["lecture", "homework", "lab"];
const TAB_ORDER: TabKind[] = ["lecture", "homework", "lab", "quiz"];

export const weekSlug = (week: number) => String(week).padStart(2, "0");

export function getCourse(): Course {
  return JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, "course.json"), "utf8"));
}

export function phaseForWeek(course: Course, week: number) {
  return course.phases.find((p) => week >= p.start_week && week <= p.end_week);
}

function weekPath(week: number, file?: string) {
  const dir = path.join(CONTENT_DIR, `week-${weekSlug(week)}`);
  return file ? path.join(dir, file) : dir;
}

function readFrontmatter(week: number, kind: DocKind) {
  const file = weekPath(week, `${kind}.md`);
  if (!fs.existsSync(file)) return undefined;
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  return { data: data as Partial<Frontmatter>, content };
}

function readQuiz(week: number): QuizFile | undefined {
  const file = weekPath(week, "quiz.json");
  if (!fs.existsSync(file)) return undefined;
  const quiz = JSON.parse(fs.readFileSync(file, "utf8")) as QuizFile;
  if (!Array.isArray(quiz.questions)) throw new Error(`${file}: "questions" must be an array`);
  quiz.questions.forEach((q) => {
    if (q.correct_index < 0 || q.correct_index >= q.options.length)
      throw new Error(`${file}: question ${q.id} has out-of-range correct_index`);
  });
  return quiz;
}

function parseReferences(raw: unknown, file: string): Reference[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) throw new Error(`${file}: "references" must be an array of { label, url }`);
  return raw.map((r, i) => {
    const label = typeof r?.label === "string" ? r.label.trim() : "";
    const url = typeof r?.url === "string" ? r.url.trim() : "";
    if (!label || !/^https?:\/\//.test(url)) throw new Error(`${file}: references[${i}] needs a label and an http(s) url`);
    return { label, url };
  });
}

export async function getReferencePage(): Promise<ReferencePage> {
  const file = path.join(CONTENT_DIR, "reference.md");
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  return {
    title: typeof data.title === "string" ? data.title : "Verification Reference",
    html: await renderMarkdown(content),
  };
}

export function getWeekNumbers(): number[] {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  return fs
    .readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && WEEK_DIR.test(d.name))
    .map((d) => Number(d.name.match(WEEK_DIR)![1]))
    .filter((w) => w >= 1)
    .sort((a, b) => a - b);
}

export function getWeekSummary(week: number): WeekSummary {
  const course = getCourse();
  const docs = DOC_KINDS.map((k) => [k, readFrontmatter(week, k)] as const).filter(([, d]) => d);
  const quiz = readQuiz(week);
  const primary = docs.find(([k]) => k === "lecture")?.[1] ?? docs[0]?.[1];
  const present = new Set<TabKind>(docs.map(([k]) => k));
  if (quiz) present.add("quiz");
  return {
    week,
    slug: weekSlug(week),
    title: primary?.data.title ?? quiz?.title ?? `Week ${week}`,
    phase: primary?.data.phase ?? phaseForWeek(course, week)?.name ?? "Unassigned",
    estimated_hours: docs.reduce((sum, [, d]) => sum + (Number(d!.data.estimated_hours) || 0), 0),
    tabs: TAB_ORDER.filter((t) => present.has(t)),
    questionCount: quiz?.questions.length ?? 0,
  };
}

export function getAllWeekSummaries(): WeekSummary[] {
  return getWeekNumbers().map(getWeekSummary);
}

export async function getWeekDetail(week: number): Promise<WeekDetail> {
  const summary = getWeekSummary(week);
  const docs: WeekDetail["docs"] = {};
  for (const kind of DOC_KINDS) {
    const fm = readFrontmatter(week, kind);
    if (!fm) continue;
    docs[kind] = {
      week: Number(fm.data.week ?? week),
      phase: fm.data.phase ?? summary.phase,
      title: fm.data.title ?? kind,
      estimated_hours: Number(fm.data.estimated_hours) || 0,
      references: parseReferences(fm.data.references, weekPath(week, `${kind}.md`)),
      kind,
      html: await renderMarkdown(fm.content),
    } satisfies RenderedDoc;
  }
  const raw = readQuiz(week);
  let quiz: RenderedQuiz | undefined;
  if (raw) {
    quiz = {
      ...raw,
      questions: await Promise.all(
        raw.questions.map(async (q) => ({
          ...q,
          questionHtml: await renderMarkdown(q.question),
          optionsHtml: await Promise.all(q.options.map(renderInline)),
          explanationHtml: await renderMarkdown(q.explanation),
        })),
      ),
    };
  }
  return { ...summary, docs, quiz };
}
