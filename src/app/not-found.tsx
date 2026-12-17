import Link from "next/link";
import { Panel } from "@/components/Panel";

export default function NotFound() {
  return (
    <Panel className="scanlines mx-auto max-w-xl p-8 text-center font-mono">
      <p className="text-4xl font-bold text-alarm">[ERR 404]</p>
      <p className="mt-3 text-sm text-muted">NO SIGNAL ON THIS CHANNEL</p>
      <Link href="/" className="btn btn-primary mt-6">
        ◂ Return to Dashboard
      </Link>
    </Panel>
  );
}
