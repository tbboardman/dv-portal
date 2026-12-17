import { Dashboard } from "@/components/Dashboard";
import { getAllWeekSummaries, getCourse } from "@/lib/content";

export default function HomePage() {
  return <Dashboard course={getCourse()} weeks={getAllWeekSummaries()} />;
}
