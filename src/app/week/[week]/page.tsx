import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WeekView } from "@/components/WeekView";
import { getCourse, getWeekDetail, getWeekNumbers, phaseForWeek, weekSlug } from "@/lib/content";

type Params = { params: Promise<{ week: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getWeekNumbers().map((w) => ({ week: weekSlug(w) }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { week } = await params;
  const detail = await getWeekDetail(Number(week));
  return { title: `WK ${detail.slug} · ${detail.title}` };
}

export default async function WeekPage({ params }: Params) {
  const { week } = await params;
  const n = Number(week);
  const weeks = getWeekNumbers();
  if (!weeks.includes(n)) notFound();
  const course = getCourse();
  const idx = weeks.indexOf(n);
  return (
    <WeekView
      detail={await getWeekDetail(n)}
      phaseShort={phaseForWeek(course, n)?.short}
      totalWeeks={course.total_weeks}
      passThreshold={course.pass_threshold_percent}
      prevSlug={idx > 0 ? weekSlug(weeks[idx - 1]) : undefined}
      nextSlug={idx < weeks.length - 1 ? weekSlug(weeks[idx + 1]) : undefined}
    />
  );
}
