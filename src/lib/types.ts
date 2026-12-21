export type Phase = {
  id: number;
  name: string;
  short: string;
  start_week: number;
  end_week: number;
};

export type Course = {
  title: string;
  subtitle: string;
  site_url: string;
  total_weeks: number;
  pass_threshold_percent: number;
  phases: Phase[];
};

export type DocKind = "lecture" | "homework" | "lab";
export type TabKind = DocKind | "quiz";

export type Reference = { label: string; url: string };

export type Frontmatter = {
  week: number;
  phase: string;
  title: string;
  estimated_hours: number;
  references?: Reference[];
};

export type RenderedDoc = Frontmatter & { kind: DocKind; html: string };

export type ReferencePage = { title: string; html: string };

export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
};

export type QuizFile = {
  week: number;
  title: string;
  time_limit_minutes?: number;
  questions: QuizQuestion[];
};

export type RenderedQuiz = Omit<QuizFile, "questions"> & {
  questions: (QuizQuestion & { questionHtml: string; optionsHtml: string[]; explanationHtml: string })[];
};

export type WeekSummary = {
  week: number;
  slug: string;
  title: string;
  phase: string;
  estimated_hours: number;
  tabs: TabKind[];
  questionCount: number;
};

export type WeekDetail = WeekSummary & {
  docs: Partial<Record<DocKind, RenderedDoc>>;
  quiz?: RenderedQuiz;
};
