export type MediaKind = "image" | "video";

export function classifyMime(mime: string | null | undefined): MediaKind | null {
  if (!mime) return null;
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  return null;
}
