import type { MediaType } from "@/storage/downloads";
import { ImageIcon, VideoIcon } from "@/components/icons";

export type MediaFilter = "all" | MediaType;

interface TypeToggleProps {
  value: MediaFilter;
  onChange: (v: MediaFilter) => void;
}

const OPTIONS: { value: MediaFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "image", label: "Images" },
  { value: "video", label: "Videos" },
];

function TypeToggle({ value, onChange }: TypeToggleProps) {
  return (
    <div className="flex rounded-lg border border-neutral-200 p-0.5">
      {OPTIONS.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={[
              "flex flex-1 items-center justify-center gap-1 rounded-md py-1 text-[11px] font-medium transition-colors",
              active
                ? "bg-violet-600 text-white"
                : "text-neutral-500 hover:text-neutral-800",
            ].join(" ")}
          >
            {opt.value === "image" && <ImageIcon className="h-3 w-3" />}
            {opt.value === "video" && <VideoIcon className="h-3 w-3" />}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export default TypeToggle;
