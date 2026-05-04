"use client";
import { useRouter } from "next/navigation";

export default function HeaderUser({ name }: { name: string | null }) {
  const router = useRouter();
  if (!name) return null;
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="px-2 py-0.5 rounded bg-neutral-800">{name}</span>
      <button
        onClick={async () => {
          await fetch("/api/users/logout", { method: "POST" });
          router.push("/");
          router.refresh();
        }}
        className="text-neutral-400 hover:text-neutral-100"
      >
        switch
      </button>
    </div>
  );
}
