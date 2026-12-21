import type { Metadata } from "next";
import Link from "next/link";
import { MarkdownView } from "@/components/MarkdownView";
import { Panel } from "@/components/Panel";
import { getReferencePage } from "@/lib/content";

export const metadata: Metadata = { title: "Verification Reference" };

export default async function ReferencePage() {
  const doc = await getReferencePage();

  return (
    <div className="space-y-6">
      <nav className="flex items-center justify-between gap-3 font-mono text-xs">
        <Link href="/" className="btn px-3 py-1.5 text-[11px]">
          ◂ Dashboard
        </Link>
        <span className="tag">QUICK REF</span>
      </nav>

      <Panel label={`[SIGNAL: REF] ${doc.title}`} right={<span className="tag shrink-0">SV · UVM · PY</span>}>
        <MarkdownView html={doc.html} className="px-5 py-6 sm:px-8 sm:py-8" />
      </Panel>
    </div>
  );
}
