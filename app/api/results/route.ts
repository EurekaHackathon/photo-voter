import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

type ResultRow = {
  id: number;
  drive_file_id: string;
  name: string;
  kind: "image" | "video";
  mime_type: string;
  folder_path: string;
  thumbnail_link: string | null;
  duration_ms: number | null;
  yes_count: number;
  no_count: number;
  edit_count: number;
  total_votes: number;
};

export async function GET(req: NextRequest) {
  const folder = req.nextUrl.searchParams.get("folder");

  const rows = await sql<ResultRow[]>`
    SELECT
      p.id, p.drive_file_id, p.name, p.kind, p.mime_type, p.folder_path, p.thumbnail_link, p.duration_ms,
      COALESCE(SUM(CASE WHEN v.choice = 'yes' THEN 1 ELSE 0 END), 0)::int AS yes_count,
      COALESCE(SUM(CASE WHEN v.choice = 'no' THEN 1 ELSE 0 END), 0)::int AS no_count,
      COALESCE(SUM(CASE WHEN v.choice = 'edit' THEN 1 ELSE 0 END), 0)::int AS edit_count,
      COUNT(v.user_id)::int AS total_votes
    FROM photos p
    LEFT JOIN votes v ON v.photo_id = p.id
    WHERE (${folder}::text IS NULL OR p.folder_path = ${folder})
    GROUP BY p.id
    ORDER BY p.folder_path ASC, p.id ASC
  `;

  const buckets: { yes: ResultRow[]; no: ResultRow[]; edit: ResultRow[]; pending: ResultRow[] } = {
    yes: [],
    no: [],
    edit: [],
    pending: [],
  };
  for (const r of rows) {
    if (r.total_votes === 0) {
      buckets.pending.push(r);
      continue;
    }
    const max = Math.max(r.yes_count, r.no_count, r.edit_count);
    if (max === r.yes_count) buckets.yes.push(r);
    else if (max === r.edit_count) buckets.edit.push(r);
    else buckets.no.push(r);
  }
  return NextResponse.json(buckets);
}
