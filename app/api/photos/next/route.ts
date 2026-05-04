import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getCurrentUserId } from "@/lib/session";

export async function GET(req: NextRequest) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "no user" }, { status: 401 });

  const folder = req.nextUrl.searchParams.get("folder");

  const rows = await sql`
    SELECT p.id, p.drive_file_id, p.name, p.kind, p.mime_type, p.folder_path, p.duration_ms,
           (SELECT COUNT(*)::int FROM votes vv WHERE vv.photo_id = p.id) AS total_votes
    FROM photos p
    LEFT JOIN votes v ON v.photo_id = p.id AND v.user_id = ${userId}
    WHERE v.user_id IS NULL
      AND (${folder}::text IS NULL OR p.folder_path = ${folder})
    ORDER BY total_votes ASC, p.id ASC
    LIMIT 1
  `;

  const totals = await sql<{ total: number; voted: number }[]>`
    SELECT
      (SELECT COUNT(*)::int FROM photos p
        WHERE (${folder}::text IS NULL OR p.folder_path = ${folder})) AS total,
      (SELECT COUNT(*)::int FROM votes v
        JOIN photos p ON p.id = v.photo_id
        WHERE v.user_id = ${userId}
          AND (${folder}::text IS NULL OR p.folder_path = ${folder})) AS voted
  `;

  return NextResponse.json({
    item: rows[0] ?? null,
    progress: totals[0],
  });
}
