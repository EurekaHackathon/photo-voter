"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import MediaViewer from "./MediaViewer";
import FolderFilter from "./FolderFilter";

type Item = {
  id: number;
  drive_file_id: string;
  name: string;
  kind: "image" | "video";
  mime_type: string;
  folder_path: string;
  duration_ms: number | null;
  total_votes: number;
};

type Progress = { total: number; voted: number };

type Choice = "yes" | "no" | "edit";

export default function VoteView() {
  const params = useSearchParams();
  const folder = params.get("folder");
  const [item, setItem] = useState<Item | null>(null);
  const [progress, setProgress] = useState<Progress>({ total: 0, voted: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastVoted = useRef<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = folder ? `?folder=${encodeURIComponent(folder)}` : "";
      const r = await fetch(`/api/photos/next${qs}`, { cache: "no-store" });
      if (!r.ok) throw new Error((await r.json()).error ?? "failed");
      const d = await r.json();
      setItem(d.item);
      setProgress(d.progress);
    } catch (e) {
      setError(e instanceof Error ? e.message : "failed");
    } finally {
      setLoading(false);
    }
  }, [folder]);

  useEffect(() => {
    load();
  }, [load]);

  const vote = useCallback(
    async (choice: Choice) => {
      if (!item) return;
      lastVoted.current = item.id;
      const prev = item;
      setItem(null);
      void load();
      try {
        await fetch("/api/votes", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ photoId: prev.id, choice }),
        });
      } catch {
        // best-effort
      }
    },
    [item, load],
  );

  const undo = useCallback(async () => {
    const id = lastVoted.current;
    if (!id) return;
    lastVoted.current = null;
    await fetch("/api/votes", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ photoId: id }),
    });
    load();
  }, [load]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.key === "y" || e.key === "Y") vote("yes");
      else if (e.key === "n" || e.key === "N") vote("no");
      else if (e.key === "e" || e.key === "E") vote("edit");
      else if (e.key === "ArrowLeft") undo();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [vote, undo]);

  return (
    <div className="flex-1 flex flex-col items-center px-4 py-6 gap-4">
      <div className="w-full max-w-5xl flex items-center justify-between gap-3 flex-wrap">
        <FolderFilter />
        <div className="text-sm text-neutral-400">
          {progress.voted} / {progress.total} voted
        </div>
      </div>

      <div className="flex-1 w-full max-w-5xl flex items-center justify-center">
        {loading && <div className="text-neutral-400">Loading…</div>}
        {error && <div className="text-red-400">{error}</div>}
        {!loading && !item && !error && (
          <div className="text-center text-neutral-400">
            <p className="text-lg mb-2">All caught up.</p>
            <p className="text-sm">No more unvoted items{folder ? ` in "${folder}"` : ""}.</p>
          </div>
        )}
        {item && (
          <div className="flex flex-col items-center gap-3">
            <MediaViewer driveFileId={item.drive_file_id} kind={item.kind} name={item.name} />
            <div className="text-xs text-neutral-500 truncate max-w-full">
              {item.folder_path} · {item.name} · {item.total_votes} other vote{item.total_votes === 1 ? "" : "s"}
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => vote("no")}
          disabled={!item}
          className="px-6 py-3 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40 font-medium"
        >
          No <span className="opacity-60 text-xs ml-1">(N)</span>
        </button>
        <button
          onClick={() => vote("edit")}
          disabled={!item}
          className="px-6 py-3 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 font-medium"
        >
          Edit first <span className="opacity-60 text-xs ml-1">(E)</span>
        </button>
        <button
          onClick={() => vote("yes")}
          disabled={!item}
          className="px-6 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 font-medium"
        >
          Yes <span className="opacity-60 text-xs ml-1">(Y)</span>
        </button>
      </div>
      <button
        onClick={undo}
        disabled={lastVoted.current === null}
        className="text-xs text-neutral-500 hover:text-neutral-200 disabled:opacity-30"
      >
        ← undo last
      </button>
    </div>
  );
}
