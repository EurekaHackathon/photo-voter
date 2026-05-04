"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function UserPicker({ existing }: { existing: { id: number; name: string }[] }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function pick(n: string) {
    if (!n.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: n }),
      });
      if (!res.ok) {
        const text = await res.text();
        let msg = text;
        try {
          msg = JSON.parse(text).error ?? text;
        } catch {}
        console.error("POST /api/users failed", res.status, text);
        throw new Error(`${res.status}: ${msg.slice(0, 300)}`);
      }
      router.push("/vote");
      router.refresh();
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "failed");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {existing.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {existing.map((u) => (
            <button
              key={u.id}
              disabled={busy}
              onClick={() => pick(u.name)}
              className="px-3 py-1.5 rounded-full border border-neutral-700 hover:bg-neutral-800 disabled:opacity-50"
            >
              {u.name}
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          pick(name);
        }}
        className="flex gap-2"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New name"
          className="flex-1 px-3 py-2 rounded bg-neutral-900 text-neutral-100 placeholder-neutral-500 border border-neutral-700 outline-none focus:border-neutral-500"
          autoFocus
        />
        <button
          type="submit"
          disabled={busy || !name.trim()}
          className="px-4 py-2 rounded bg-white text-black font-medium disabled:opacity-50"
        >
          Go
        </button>
      </form>
      {error && <p className="text-red-400 text-sm">{error}</p>}
    </div>
  );
}
