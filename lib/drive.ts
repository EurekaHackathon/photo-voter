import { google, drive_v3 } from "googleapis";
import { Readable } from "node:stream";

let cachedClient: drive_v3.Drive | null = null;

function getClient(): drive_v3.Drive {
  if (cachedClient) return cachedClient;
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON not set");
  const creds = JSON.parse(raw);
  const auth = new google.auth.JWT({
    email: creds.client_email,
    key: creds.private_key,
    scopes: ["https://www.googleapis.com/auth/drive.readonly"],
  });
  cachedClient = google.drive({ version: "v3", auth });
  return cachedClient;
}

export type DriveItem = {
  id: string;
  name: string;
  mimeType: string;
  width?: number;
  height?: number;
  durationMs?: number;
  thumbnailLink?: string;
  folderId: string;
  folderPath: string;
};

const FILE_FIELDS =
  "id,name,mimeType,thumbnailLink,imageMediaMetadata(width,height),videoMediaMetadata(width,height,durationMillis)";

async function listChildren(drive: drive_v3.Drive, folderId: string) {
  const out: drive_v3.Schema$File[] = [];
  let pageToken: string | undefined;
  do {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false`,
      fields: `nextPageToken, files(${FILE_FIELDS})`,
      pageSize: 1000,
      pageToken,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    });
    if (res.data.files) out.push(...res.data.files);
    pageToken = res.data.nextPageToken ?? undefined;
  } while (pageToken);
  return out;
}

export async function walkFolder(rootFolderId: string): Promise<DriveItem[]> {
  const drive = getClient();
  const items: DriveItem[] = [];
  const queue: { id: string; path: string }[] = [{ id: rootFolderId, path: "" }];

  while (queue.length) {
    const { id, path } = queue.shift()!;
    const children = await listChildren(drive, id);
    for (const f of children) {
      if (!f.id || !f.name) continue;
      if (f.mimeType === "application/vnd.google-apps.folder") {
        queue.push({ id: f.id, path: path ? `${path}/${f.name}` : f.name });
        continue;
      }
      const mime = f.mimeType ?? "";
      if (!mime.startsWith("image/") && !mime.startsWith("video/")) continue;
      const img = f.imageMediaMetadata;
      const vid = f.videoMediaMetadata;
      items.push({
        id: f.id,
        name: f.name,
        mimeType: mime,
        thumbnailLink: f.thumbnailLink ?? undefined,
        width: img?.width ?? vid?.width ?? undefined,
        height: img?.height ?? vid?.height ?? undefined,
        durationMs: vid?.durationMillis ? Number(vid.durationMillis) : undefined,
        folderId: id,
        folderPath: path || "/",
      });
    }
  }
  return items;
}

export async function streamFile(
  fileId: string,
  range?: string | null,
): Promise<{ stream: Readable; status: number; headers: Record<string, string> }> {
  const drive = getClient();
  const reqHeaders: Record<string, string> = {};
  if (range) reqHeaders["Range"] = range;
  const res = await drive.files.get(
    { fileId, alt: "media", supportsAllDrives: true },
    { responseType: "stream", headers: reqHeaders },
  );
  const headers: Record<string, string> = {};
  const passthrough = ["content-type", "content-length", "content-range", "accept-ranges", "etag", "last-modified"];
  for (const k of passthrough) {
    const v = res.headers[k];
    if (typeof v === "string") headers[k] = v;
  }
  if (!headers["accept-ranges"]) headers["accept-ranges"] = "bytes";
  return { stream: res.data as Readable, status: res.status, headers };
}
