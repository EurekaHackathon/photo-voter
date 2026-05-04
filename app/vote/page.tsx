import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUserId } from "@/lib/session";
import VoteView from "@/components/VoteView";

export const dynamic = "force-dynamic";

export default async function VotePage() {
  const id = await getCurrentUserId();
  if (!id) redirect("/");
  return (
    <Suspense fallback={<div className="p-8 text-neutral-400">Loading…</div>}>
      <VoteView />
    </Suspense>
  );
}
