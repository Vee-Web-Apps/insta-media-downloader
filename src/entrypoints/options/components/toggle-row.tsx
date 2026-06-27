import { useState } from "react";

interface ToggleRowProps {
  label: string;
  description?: string;
  defaultOn?: boolean;
}

function ToggleRow({ label, description, defaultOn = false }: ToggleRowProps) {
  const [on, setOn] = useState(defaultOn);
  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div>
        <div className="text-sm font-medium">{label}</div>
        {description && (
          <div className="mt-0.5 text-xs text-neutral-500">{description}</div>
        )}
      </div>
      <button
        role="switch"
        aria-checked={on}
        onClick={() => setOn((v) => !v)}
        className={[
          "relative h-6 w-11 shrink-0 rounded-full outline-none transition-colors",
          "focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900",
          on ? "bg-violet-600" : "bg-neutral-300 dark:bg-neutral-700",
        ].join(" ")}
      >
        <span
          className={[
            "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
            on ? "translate-x-5" : "",
          ].join(" ")}
        />
      </button>
    </div>
  );
}

export default ToggleRow;
