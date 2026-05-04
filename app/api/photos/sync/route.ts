import { sql } from "@/lib/db";
import { walkFolder } from "@/lib/drive";
import { classifyMime } from "@/lib/media";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

type Event =
  | { type: "phase"; phase: "listing" | "upserting" | "done" }
  | { type: "listed"; total: number }
  | { type: "progress"; done: number; total: number; name: string }
  | { type: "done"; upserted: number; scanned: number }
  | { type: "error"; message: string };

export async function POST() {
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const enc = new TextEncoder();
      const send = (e: Event) => controller.enqueue(enc.encode(JSON.stringify(e) + "\n"));

      try {
        if (!folderId) throw new Error("GOOGLE_DRIVE_FOLDER_ID not set");

        send({ type: "phase", phase: "listing" });
        const items = await walkFolder(folderId);
        const eligible = items.filter((it) => classifyMime(it.mimeType));
        send({ type: "listed", total: eligible.length });

        send({ type: "phase", phase: "upserting" });
        let upserted = 0;
        for (const it of eligible) {
          const kind = classifyMime(it.mimeType)!;
          await sql`
            INSERT INTO photos (drive_file_id, name, mime_type, kind, width, height, duration_ms, folder_id, folder_path, thumbnail_link)
            VALUES (${it.id}, ${it.name}, ${it.mimeType}, ${kind}, ${it.width ?? null}, ${it.height ?? null},
                    ${it.durationMs ?? null}, ${it.folderId}, ${it.folderPath}, ${it.thumbnailLink ?? null})
            ON CONFLICT (drive_file_id) DO UPDATE SET
              name = EXCLUDED.name,
              mime_type = EXCLUDED.mime_type,
              kind = EXCLUDED.kind,
              width = EXCLUDED.width,
              height = EXCLUDED.height,
              duration_ms = EXCLUDED.duration_ms,
              folder_id = EXCLUDED.folder_id,
              folder_path = EXCLUDED.folder_path,
              thumbnail_link = EXCLUDED.thumbnail_link
          `;
          upserted++;
          send({ type: "progress", done: upserted, total: eligible.length, name: it.name });
        }

        send({ type: "phase", phase: "done" });
        send({ type: "done", upserted, scanned: items.length });
      } catch (e) {
        send({ type: "error", message: e instanceof Error ? e.message : String(e) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
