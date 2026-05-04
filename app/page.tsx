import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { getCurrentUserId } from "@/lib/session";
import UserPicker from "@/components/UserPicker";

export const dynamic = "force-dynamic";

export default async function Home() {
  const id = await getCurrentUserId();
  if (id) redirect("/vote");

  const users = await sql<{ id: number; name: string }[]>`SELECT id, name FROM users ORDER BY name ASC`;
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold mb-1">Who are you?</h1>
        <p className="text-sm text-neutral-400 mb-6">Pick your name or add a new one. No password.</p>
        <UserPicker existing={users} />
      </div>
    </div>
  );
}
