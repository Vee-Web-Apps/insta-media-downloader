import type { ComponentType, SVGProps } from "react";
import { useState } from "react";
import {
  ExternalLinkIcon,
  HistoryIcon,
  ImageIcon,
  InfoIcon,
  Logo,
  SlidersIcon,
  TrashIcon,
  VideoIcon,
} from "./components/icons";
import SectionHeader from "./components/section-header";
import ToggleRow from "./components/toggle-row";
import StatusCell from "./components/status-cell";

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

export interface NavItem {
  id: string;
  label: string;
  icon: IconType;
  component: ComponentType;
}

const inputClasses =
  "mt-1.5 block w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-violet-500 focus:ring-2 focus:ring-violet-500/30 dark:border-neutral-700 dark:bg-neutral-900";

// ---------------------------------------------------------------------------
// Sections — replace the placeholder bodies with real logic + storage later
// ---------------------------------------------------------------------------
import { useDownloads } from "@/hooks/useDownloads";
import { clear, seedDownloads, type DownloadStatus } from "@/storage/downloads";
import { formatBytes, formatDate } from "../../utils/format";

function DownloadHistory() {
  const { downloads, loading } = useDownloads();

  return (
    <section>
      <SectionHeader
        title="Download History"
        description="Files you've saved with the extension."
      />

      <div className="mb-4 flex items-center justify-between">
        <span className="text-sm text-neutral-500">
          {loading ? "Loading…" : `${downloads.length} downloads`}
        </span>
        <div className="flex gap-2">
          {/* Dev-only — remove with seed.ts before shipping. */}
          <button
            onClick={() => void seedDownloads(100)}
            className="rounded-lg border border-dashed border-violet-300 px-3 py-1.5 text-xs font-medium text-violet-600 outline-none transition-colors hover:bg-violet-50 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-500/40 dark:text-violet-300 dark:hover:bg-violet-500/10"
          >
            Seed 100
          </button>
          <button
            onClick={() => void clear()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-600 outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            <TrashIcon className="h-3.5 w-3.5" />
            Clear all
          </button>
        </div>
      </div>

      {!loading && downloads.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-200 py-16 text-center dark:border-neutral-800">
          <p className="text-sm text-neutral-500">No downloads yet.</p>
          <button
            onClick={() => void seedDownloads(100)}
            className="mt-3 text-sm font-medium text-violet-600 hover:underline dark:text-violet-300"
          >
            Seed 100 example rows
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-900">
              <tr>
                <th className="px-4 py-2.5 font-medium">File</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Source</th>
                <th className="px-4 py-2.5 font-medium">Date</th>
                <th className="px-4 py-2.5 text-right font-medium">Size</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {downloads.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={[
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                          row.mediaType === "video"
                            ? "bg-rose-50 text-rose-500 dark:bg-rose-500/10"
                            : "bg-sky-50 text-sky-500 dark:bg-sky-500/10",
                        ].join(" ")}
                      >
                        {row.mediaType === "video" ? (
                          <VideoIcon className="h-4 w-4" />
                        ) : (
                          <ImageIcon className="h-4 w-4" />
                        )}
                      </span>
                      <span className="font-mono text-xs text-neutral-700 dark:text-neutral-300">
                        {row.filename}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusCell
                      status={row.status}
                      received={row.received}
                      total={row.total}
                    />
                  </td>
                  <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">
                    {row.source}
                  </td>
                  <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">
                    {formatDate(row.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-neutral-600 dark:text-neutral-400">
                    {formatBytes(row.total || row.received)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Preferences() {
  const [template, setTemplate] = useState("{username}_{date}_{id}");
  const [format, setFormat] = useState("original");

  return (
    <section>
      <SectionHeader
        title="Preferences"
        description="Control how media is fetched and saved. These controls aren't persisted yet."
      />

      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800">
        <div className="divide-y divide-neutral-100 px-5 dark:divide-neutral-800">
          <ToggleRow
            label="Show download button on hover"
            description="Overlay a button on Instagram media when you hover it."
            defaultOn
          />
          <ToggleRow
            label="Ask where to save each file"
            description="Otherwise files go straight to your default downloads folder."
          />
          <ToggleRow
            label="Prefer highest available quality"
            description="Grab the largest resolution Instagram serves."
            defaultOn
          />
        </div>
      </div>

      <div className="mt-6 space-y-5 rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
        <div>
          <label className="text-sm font-medium" htmlFor="format">
            Image format
          </label>
          <select
            id="format"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className={inputClasses}
          >
            <option value="original">Original (no conversion)</option>
            <option value="jpg">JPG</option>
            <option value="png">PNG</option>
          </select>
        </div>

        <div>
          <label className="text-sm font-medium" htmlFor="template">
            Filename template
          </label>
          <input
            id="template"
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
            className={`${inputClasses} font-mono text-xs`}
          />
          <p className="mt-1.5 text-xs text-neutral-400">
            Tokens: {"{username}"}, {"{date}"}, {"{id}"}
          </p>
        </div>
      </div>
    </section>
  );
}

function About() {
  const { version } = browser.runtime.getManifest();

  return (
    <section>
      <SectionHeader title="About" description="Extension info and links." />

      <div className="flex items-center gap-4 rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
        <Logo className="h-12 w-12" />
        <div>
          <div className="font-semibold">Instagram Downloader</div>
          <div className="text-sm text-neutral-500">Version {version}</div>
        </div>
      </div>

      <p className="mt-5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
        Save images and videos from Instagram to your computer. Built with WXT,
        React, TypeScript and Tailwind as a reusable extension template.
      </p>

      <div className="mt-5 flex gap-2">
        <a
          href="#"
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-sm font-medium outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-neutral-800 dark:hover:bg-neutral-800"
        >
          <ExternalLinkIcon className="h-3.5 w-3.5" />
          GitHub
        </a>
        <a
          href="#"
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-sm font-medium outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-neutral-800 dark:hover:bg-neutral-800"
        >
          Report an issue
        </a>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Navigation registry — add a section by appending one entry here.
// ---------------------------------------------------------------------------

export const NAV: NavItem[] = [
  {
    id: "history",
    label: "Download History",
    icon: HistoryIcon,
    component: DownloadHistory,
  },
  {
    id: "preferences",
    label: "Preferences",
    icon: SlidersIcon,
    component: Preferences,
  },
  { id: "about", label: "About", icon: InfoIcon, component: About },
];
