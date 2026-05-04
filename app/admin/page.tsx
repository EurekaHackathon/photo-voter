import { sql } from "@/lib/db";
import AdminView from "@/components/AdminView";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const rows = await sql<{ count: number }[]>`SELECT COUNT(*)::int AS count FROM photos`;
  const count = rows[0]?.count ?? 0;
  return (
    <div className="p-8 max-w-lg">
      <h1 className="text-2xl font-semibold mb-4">Admin</h1>
      <AdminView photoCount={count} />
    </div>
  );
}
