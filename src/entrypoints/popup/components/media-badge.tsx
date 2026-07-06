import type { MediaType } from "@/storage/downloads";
import { ImageIcon, VideoIcon } from "@/components/icons";

function MediaBadge({ type }: { type: MediaType }) {
  return (
    <div className="pointer-events-none absolute left-1.5 top-1.5 flex items-center rounded-md bg-black/55 p-1 text-white backdrop-blur-sm">
      {type === "video" ? (
        <VideoIcon className="h-3 w-3" />
      ) : (
        <ImageIcon className="h-3 w-3" />
      )}
    </div>
  );
}

export default MediaBadge;
