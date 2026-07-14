import ToggleRow from "../../components/toggle-row";
import SectionHeader from "../../components/section-header";
import { useSettings } from "@/hooks/useSettings";
import type { ImageFormat } from "@/storage/settings";

function Preferences() {
  const { settings, loading, update } = useSettings();

  const inputClasses =
    "mt-1.5 block w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-neutral-700 dark:bg-neutral-900";

  if (loading) {
    return (
      <section>
        <SectionHeader
          title="Preferences"
          description="Control how media is fetched and saved."
        />
        <p className="text-sm text-neutral-400">Loading…</p>
      </section>
    );
  }

  return (
    <section>
      <SectionHeader
        title="Preferences"
        description="Control how media is fetched and saved."
      />

      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800">
        <div className="divide-y divide-neutral-100 px-5 dark:divide-neutral-800">
          <ToggleRow
            label="Show download button on hover"
            description="Overlay a button on Instagram media when you hover it."
            on={settings.hoverButton}
            onChange={(v) => void update({ hoverButton: v })}
          />
          <ToggleRow
            label="Ask where to save each file"
            description="Otherwise files go straight to your default downloads folder."
            on={settings.askWhereToSave}
            onChange={(v) => void update({ askWhereToSave: v })}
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
            value={settings.imageFormat}
            onChange={(e) =>
              void update({ imageFormat: e.target.value as ImageFormat })
            }
            className={inputClasses}
          >
            <option value="original">Original (no conversion)</option>
            <option value="jpg">JPG</option>
            <option value="png">PNG</option>
          </select>
          <p className="mt-1.5 text-xs text-neutral-400">
            Instagram serves JPEG. Converting to PNG is lossless but produces
            much larger files with no quality gain — choose PNG only if you
            specifically need it. "Original" keeps the smallest size.
          </p>
        </div>

        <div>
          <label className="text-sm font-medium" htmlFor="template">
            Filename template
          </label>
          <input
            id="template"
            value={settings.filenameTemplate}
            onChange={(e) => void update({ filenameTemplate: e.target.value })}
            className={`${inputClasses} font-mono text-xs`}
          />
          <p className="mt-1.5 text-xs text-neutral-400">
            Valid tokens: {"{username}"}, {"{date}"}, {"{time}"}, {"{id}"}.
            Anything else is kept as typed; unknown {"{tokens}"} are removed.
            Leading and trailing dots, spaces and underscores are trimmed.
          </p>
        </div>

        <div>
          <label className="text-sm font-medium" htmlFor="interval">
            Delay between bulk downloads (seconds)
          </label>
          <input
            id="interval"
            type="number"
            min={1}
            value={settings.bulkIntervalSeconds}
            onChange={(e) =>
              void update({
                bulkIntervalSeconds: Math.max(1, Number(e.target.value) || 1),
              })
            }
            className={inputClasses}
          />
          <p className="mt-1.5 text-xs text-neutral-400">
            How long to wait after each file finishes before starting the next.
          </p>
        </div>
      </div>
    </section>
  );
}

export default Preferences;
