"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Folder = { folder_path: string; count: number };

export default function FolderFilter() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get("folder") ?? "";

  useEffect(() => {
    fetch("/api/folders")
      .then((r) => r.json())
      .then((d) => setFolders(d.folders ?? []));
  }, []);

  function setFolder(value: string) {
    const sp = new URLSearchParams(params);
    if (value) sp.set("folder", value);
    else sp.delete("folder");
    const qs = sp.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <select
      value={current}
      onChange={(e) => setFolder(e.target.value)}
      className="px-3 py-1.5 rounded bg-neutral-900 border border-neutral-700 text-sm"
    >
      <option value="">All folders ({folders.reduce((s, f) => s + f.count, 0)})</option>
      {folders.map((f) => (
        <option key={f.folder_path} value={f.folder_path}>
          {f.folder_path} ({f.count})
        </option>
      ))}
    </select>
  );
}
