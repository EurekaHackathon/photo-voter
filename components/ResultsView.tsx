"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import FolderFilter from "./FolderFilter";

type Row = {
  id: number;
  drive_file_id: string;
  name: string;
  kind: "image" | "video";
  folder_path: string;
  thumbnail_link: string | null;
  yes_count: number;
  no_count: number;
  edit_count: number;
  total_votes: number;
};

type Buckets = { yes: Row[]; no: Row[]; edit: Row[]; pending: Row[] };

const TABS: { key: keyof Buckets; label: string; color: string }[] = [
  { key: "yes", label: "Yes", color: "text-emerald-400" },
  { key: "edit", label: "Edit", color: "text-amber-400" },
  { key: "no", label: "No", color: "text-red-400" },
  { key: "pending", label: "Pending", color: "text-neutral-400" },
];

export default function ResultsView() {
  const params = useSearchParams();
  const folder = params.get("folder");
  const [data, setData] = useState<Buckets | null>(null);
  const [tab, setTab] = useState<keyof Buckets>("yes");

  useEffect(() => {
    const qs = folder ? `?folder=${encodeURIComponent(folder)}` : "";
    fetch(`/api/results${qs}`).then((r) => r.json()).then(setData);
  }, [folder]);

  const rows = data?.[tab] ?? [];

  return (
    <div className="flex-1 flex flex-col px-4 py-6 gap-4">
      <div className="w-full flex items-center justify-between gap-3 flex-wrap">
        <FolderFilter />
        <div className="flex gap-2 text-sm">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-3 py-1.5 rounded-full border ${
                tab === t.key ? "bg-neutral-800 border-neutral-600" : "border-neutral-800 hover:border-neutral-700"
              } ${t.color}`}
            >
              {t.label} ({data?.[t.key].length ?? 0})
            </button>
          ))}
        </div>
      </div>

      {!data && <div className="text-neutral-400">Loading…</div>}
      {data && rows.length === 0 && <div className="text-neutral-500 text-sm">Nothing here.</div>}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {rows.map((r) => (
          <a
            key={r.id}
            href={`https://drive.google.com/file/d/${r.drive_file_id}/view`}
            target="_blank"
            rel="noreferrer"
            className="relative block rounded overflow-hidden border border-neutral-800 hover:border-neutral-600 bg-neutral-900"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://lh3.googleusercontent.com/d/${r.drive_file_id}=w400`}
              alt={r.name}
              className="w-full aspect-square object-cover"
              loading="lazy"
              referrerPolicy="no-referrer"
            />
            {r.kind === "video" && (
              <span className="absolute top-1 left-1 px-1.5 py-0.5 text-[10px] rounded bg-black/70">▶ video</span>
            )}
            <div className="absolute bottom-0 left-0 right-0 px-2 py-1 text-[11px] bg-gradient-to-t from-black/80 to-transparent">
              <div className="truncate">{r.name}</div>
              <div className="flex gap-2 text-neutral-300">
                <span className="text-emerald-400">✓{r.yes_count}</span>
                <span className="text-amber-400">✎{r.edit_count}</span>
                <span className="text-red-400">✗{r.no_count}</span>
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
