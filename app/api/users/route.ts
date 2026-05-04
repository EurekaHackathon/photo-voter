import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { setCurrentUserId } from "@/lib/session";

export async function GET() {
  const rows = await sql`SELECT id, name FROM users ORDER BY name ASC`;
  return NextResponse.json({ users: rows });
}

export async function POST(req: NextRequest) {
  const { name } = await req.json();
  const trimmed = typeof name === "string" ? name.trim() : "";
  if (!trimmed) return NextResponse.json({ error: "name required" }, { status: 400 });

  const rows = await sql<{ id: number; name: string }[]>`
    INSERT INTO users (name) VALUES (${trimmed})
    ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
    RETURNING id, name
  `;
  const user = rows[0];
  await setCurrentUserId(user.id);
  return NextResponse.json({ user });
}
