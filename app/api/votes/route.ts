import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getCurrentUserId } from "@/lib/session";

const CHOICES = new Set(["yes", "no", "edit"]);

export async function POST(req: NextRequest) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "no user" }, { status: 401 });

  const { photoId, choice } = await req.json();
  if (!Number.isFinite(photoId)) return NextResponse.json({ error: "bad photoId" }, { status: 400 });
  if (!CHOICES.has(choice)) return NextResponse.json({ error: "bad choice" }, { status: 400 });

  await sql`
    INSERT INTO votes (user_id, photo_id, choice)
    VALUES (${userId}, ${photoId}, ${choice})
    ON CONFLICT (user_id, photo_id) DO UPDATE SET choice = EXCLUDED.choice, created_at = NOW()
  `;
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "no user" }, { status: 401 });
  const { photoId } = await req.json();
  if (!Number.isFinite(photoId)) return NextResponse.json({ error: "bad photoId" }, { status: 400 });
  await sql`DELETE FROM votes WHERE user_id = ${userId} AND photo_id = ${photoId}`;
  return NextResponse.json({ ok: true });
}
