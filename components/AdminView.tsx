"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Phase = "idle" | "listing" | "upserting" | "done" | "error";

export default function AdminView({ photoCount }: { photoCount: number }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const [currentName, setCurrentName] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function sync() {
    setPhase("listing");
    setDone(0);
    setTotal(0);
    setCurrentName(null);
    setSummary(null);
    setError(null);

    try {
      const res = await fetch("/api/photos/sync", { method: "POST" });
      if (!res.body) throw new Error("no response body");
      if (!res.headers.get("content-type")?.includes("ndjson")) {
        const text = await res.text();
        throw new Error(text.slice(0, 300));
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";

      while (true) {
        const { value, done: streamDone } = await reader.read();
        if (streamDone) break;
        buf += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, idx).trim();
          buf = buf.slice(idx + 1);
          if (!line) continue;
          let evt: { type: string; [k: string]: unknown };
          try {
            evt = JSON.parse(line);
          } catch {
            continue;
          }
          handleEvent(evt);
        }
      }
    } catch (e) {
      setPhase("error");
      setError(e instanceof Error ? e.message : "failed");
    }
  }

  function handleEvent(evt: { type: string; [k: string]: unknown }) {
    if (evt.type === "phase") {
      setPhase(evt.phase as Phase);
    } else if (evt.type === "listed") {
      setTotal(evt.total as number);
    } else if (evt.type === "progress") {
      setDone(evt.done as number);
      setTotal(evt.total as number);
      setCurrentName(evt.name as string);
    } else if (evt.type === "done") {
      setPhase("done");
      setSummary(`Upserted ${evt.upserted} of ${evt.scanned} items.`);
      router.refresh();
    } else if (evt.type === "error") {
      setPhase("error");
      setError(evt.message as string);
    }
  }

  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const busy = phase === "listing" || phase === "upserting";

  return (
    <div className="space-y-4">
      <p className="text-sm text-neutral-400">
        Currently <span className="text-neutral-100 font-medium">{photoCount}</span> item{photoCount === 1 ? "" : "s"} in the database.
      </p>

      <button
        onClick={sync}
        disabled={busy}
        className="px-4 py-2 rounded bg-white text-black font-medium disabled:opacity-50"
      >
        {busy ? "Syncing…" : "Sync from Google Drive"}
      </button>

      {phase === "listing" && (
        <div className="space-y-1">
          <div className="text-sm text-neutral-300">Listing Drive folder tree…</div>
          <div className="h-1.5 w-full bg-neutral-800 rounded overflow-hidden">
            <div className="h-full w-1/3 bg-neutral-500 animate-pulse" />
          </div>
        </div>
      )}

      {(phase === "upserting" || (phase === "done" && total > 0)) && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-neutral-300">
              {phase === "done" ? "Saved" : "Saving"} {done} / {total}
            </span>
            <span className="text-neutral-400 tabular-nums">{pct}%</span>
          </div>
          <div className="h-2 w-full bg-neutral-800 rounded overflow-hidden">
            <div
              className={`h-full transition-all ${phase === "done" ? "bg-emerald-500" : "bg-blue-500"}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          {currentName && phase === "upserting" && (
            <div className="text-xs text-neutral-500 truncate">{currentName}</div>
          )}
        </div>
      )}

      {phase === "done" && summary && (
        <p className="text-sm text-emerald-400">✓ {summary}</p>
      )}

      {phase === "error" && error && (
        <div className="space-y-1">
          <p className="text-sm text-red-400 font-medium">Sync failed</p>
          <pre className="text-xs text-red-300 bg-red-950/30 border border-red-900 rounded p-2 whitespace-pre-wrap break-all">
            {error}
          </pre>
        </div>
      )}
    </div>
  );
}
