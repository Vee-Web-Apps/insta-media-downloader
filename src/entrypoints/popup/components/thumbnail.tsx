import { useEffect, useState } from "react";
import type { MediaType } from "@/storage/downloads";
import { fetchThumbnail } from "@/messaging/contract";
import { ImageIcon, VideoIcon } from "@/components/icons";

// Session cache: source URL → proxied data URL. Scoped to the popup's lifetime;
// the popup is short-lived, so persisting this isn't worth it.
const cache = new Map<string, string>();

type Phase = "direct" | "proxy" | "failed";

interface ThumbnailProps {
  src: string;
  type: MediaType;
  className?: string;
}

function Thumbnail({ src, type, className }: ThumbnailProps) {
  const [phase, setPhase] = useState<Phase>(() =>
    cache.has(src) ? "proxy" : "direct",
  );
  const [dataUrl, setDataUrl] = useState<string | undefined>(() =>
    cache.get(src),
  );

  // The component is reused across list items; re-sync when the URL changes.
  useEffect(() => {
    const hit = cache.get(src);
    setPhase(hit ? "proxy" : "direct");
    setDataUrl(hit);
  }, [src]);

  // Direct embed was CORP-blocked → fetch via the background once. On success
  // swap to the data URL; on failure drop to the icon placeholder.
  const onError = (): void => {
    if (phase !== "direct") return;
    void fetchThumbnail(src).then((result) => {
      if (result) {
        cache.set(src, result);
        setDataUrl(result);
        setPhase("proxy");
      } else {
        setPhase("failed");
      }
    });
  };

  if (phase === "failed") {
    return (
      <div
        className={`flex items-center justify-center bg-neutral-100 text-neutral-400 dark:bg-neutral-800 ${className ?? ""}`}
      >
        {type === "video" ? (
          <VideoIcon className="h-5 w-5" />
        ) : (
          <ImageIcon className="h-5 w-5" />
        )}
      </div>
    );
  }

  return (
    <img
      src={phase === "proxy" ? dataUrl : src}
      alt=""
      className={className}
      onError={onError}
    />
  );
}

export default Thumbnail;
