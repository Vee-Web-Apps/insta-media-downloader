import { ReactNode } from "react";
import { MediaDescriptor } from "@/content/types";
import { extractActiveTabMedia } from "@/content/run-extractor";
import { DownloadRecord } from "@/storage/downloads";
import { statusInfo, startDownload } from "../utils/download-actions";
import DetailRow from "../components/detail-row";

const COLS = 3;

function InstagramPanel() {
  const { settings } = useSettings();
  const { downloads } = useDownloads();
  const [media, setMedia] = useState<MediaDescriptor[] | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null); // accordion

  useEffect(() => {
    extractActiveTabMedia()
      .then(setMedia)
      .catch(() => setMedia([]));
  }, []);

  // The bridge: descriptor → tracking record, matched by sourceUrl.
  const recordFor = (d: MediaDescriptor): DownloadRecord | undefined =>
    downloads.find((r) => r.sourceUrl === d.sourceUrl);

  if (media === null)
    return (
      <div className="px-4 py-6 text-center text-xs text-neutral-400">
        Scanning page…
      </div>
    );

  if (media.length === 0)
    return (
      <div className="px-4 py-6 text-center">
        <p className="text-sm font-medium">No downloadable media found</p>
        <p className="mt-1 text-xs text-neutral-400">
          Please open an image or video to view it in the popup. If it fails to
          load, please refresh the page.
        </p>
      </div>
    );

  const expandedIndex = media.findIndex((d) => d.id === expandedId);
  const insertAfter =
    expandedIndex === -1
      ? -1
      : Math.min(
          Math.floor(expandedIndex / COLS) * COLS + (COLS - 1),
          media.length - 1,
        );

  const items: ReactNode[] = [];
  media.forEach((d, index) => {
    const s = statusInfo(recordFor(d));
    const isOpen = d.id === expandedId;

    items.push(
      <li
        key={d.id}
        className={[
          "group relative overflow-hidden rounded-lg border transition-colors",
          isOpen
            ? "border-violet-400 ring-2 ring-violet-300"
            : "border-neutral-100",
        ].join(" ")}
      >
        <img
          src={d.thumbnailUrl ?? d.sourceUrl}
          alt=""
          className="aspect-square w-full object-cover"
        />

        {/* progress sliver for in-flight items */}
        {s.active && (
          <div className="absolute inset-x-0 top-0 h-1 bg-black/20">
            <div
              className="h-full bg-violet-500"
              style={{ width: `${s.pct}%` }}
            />
          </div>
        )}

        {/* two affordances, revealed on hover (stay visible when done or open) */}
        <div
          className={[
            "absolute inset-x-0 bottom-0 flex text-[11px] font-medium transition-opacity",
            s.done || isOpen
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100",
          ].join(" ")}
        >
          <button
            onClick={() => void startDownload(d, settings.askWhereToSave)}
            disabled={s.done || s.active}
            className={[
              "flex-1 py-1 text-white transition-colors",
              s.done
                ? "bg-emerald-600/90"
                : s.active
                  ? "bg-violet-500/90"
                  : "bg-violet-600/90 hover:bg-violet-700/90",
            ].join(" ")}
          >
            {s.label}
          </button>
          <button
            onClick={() => setExpandedId(isOpen ? null : d.id)}
            aria-label="More options"
            className="bg-neutral-900/80 px-2 py-1 text-white transition-colors hover:bg-neutral-900"
          >
            •••
          </button>
        </div>
      </li>,
    );

    // Inline panel: spans all columns, lands right after the clicked tile's row.
    if (index === insertAfter && expandedIndex !== -1) {
      const expanded = media[expandedIndex];
      items.push(
        <li key="detail" className="col-span-3">
          <DetailRow
            d={expanded}
            rec={recordFor(expanded)}
            onDownload={() =>
              void startDownload(expanded, settings.askWhereToSave)
            }
            onClose={() => setExpandedId(null)}
          />
        </li>,
      );
    }
  });

  return (
    <div className="px-4 py-3">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-400">
        {media.length} item{media.length > 1 ? "s" : ""} on this page
      </p>
      <ul className="grid grid-cols-3 gap-2">{items}</ul>
    </div>
  );
}

export default InstagramPanel;
