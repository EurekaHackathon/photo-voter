import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  const rows = await sql`
    SELECT folder_path, COUNT(*)::int AS count
    FROM photos
    GROUP BY folder_path
    ORDER BY folder_path ASC
  `;
  return NextResponse.json({ folders: rows });
}
