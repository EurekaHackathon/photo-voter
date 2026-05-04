import { Suspense } from "react";
import ResultsView from "@/components/ResultsView";

export const dynamic = "force-dynamic";

export default function ResultsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-neutral-400">Loading…</div>}>
      <ResultsView />
    </Suspense>
  );
}
