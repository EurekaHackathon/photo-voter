"use client";

export default function MediaViewer({
  driveFileId,
  kind,
  name,
}: {
  driveFileId: string;
  kind: "image" | "video";
  name: string;
}) {
  if (kind === "video") {
    return (
      <iframe
        key={driveFileId}
        src={`https://drive.google.com/file/d/${driveFileId}/preview`}
        allow="autoplay; fullscreen"
        allowFullScreen
        className="w-[min(90vw,1200px)] aspect-video rounded-lg bg-black border-0"
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={driveFileId}
      src={`https://lh3.googleusercontent.com/d/${driveFileId}=w2000`}
      alt={name}
      className="max-h-[75vh] max-w-full rounded-lg object-contain bg-black"
      loading="eager"
    />
  );
}
