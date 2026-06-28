import { useState } from "react";
import ToggleRow from "../../components/toggle-row";
import SectionHeader from "../../components/section-header";

function Preferences() {
  const [template, setTemplate] = useState("{username}_{date}_{id}");
  const [format, setFormat] = useState("original");

  const inputClasses =
    "mt-1.5 block w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-violet-500 focus:ring-2 focus:ring-violet-500/30 dark:border-neutral-700 dark:bg-neutral-900";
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

export default Preferences;
