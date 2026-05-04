import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import { streamFile } from "@/lib/drive";
import { Readable } from "node:stream";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const photoId = parseInt(id, 10);
  if (!Number.isFinite(photoId)) return new Response("bad id", { status: 400 });

  const rows = await sql<{ drive_file_id: string; mime_type: string }[]>`
    SELECT drive_file_id, mime_type FROM photos WHERE id = ${photoId} LIMIT 1
  `;
  const row = rows[0];
  if (!row) return new Response("not found", { status: 404 });

  const range = req.headers.get("range");
  const { stream, status, headers } = await streamFile(row.drive_file_id, range);

  if (!headers["content-type"]) headers["content-type"] = row.mime_type;
  headers["cache-control"] = "private, max-age=86400";

  const body = Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>;
  return new Response(body, { status, headers });
}
