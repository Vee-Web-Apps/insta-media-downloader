import { useState } from "react";
import { DownloadIcon } from "@/components/icons";

const CONFIRM_THRESHOLD = 10;

interface BulkDownloadButtonProps {
  pendingCount: number;
  running: boolean;
  canceling: boolean;
  done: number;
  total: number;
  onRun: () => void;
  onCancel: () => void;
}

function BulkDownloadButton({
  pendingCount,
  running,
  canceling,
  done,
  total,
  onRun,
  onCancel,
}: BulkDownloadButtonProps) {
  const [confirming, setConfirming] = useState(false);

  if (canceling) {
    return (
      <button
        disabled
        className="w-full rounded-lg bg-neutral-300 py-1.5 text-xs font-medium text-neutral-600"
      >
        Stopping…
      </button>
    );
  }

  if (running) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex-1 rounded-lg bg-violet-600/70 py-1.5 text-center text-xs font-medium text-white">
          Downloading {Math.min(done + 1, total)} of {total}…
        </div>
        <button
          onClick={onCancel}
          className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-100"
        >
          Stop
        </button>
      </div>
    );
  }

  if (pendingCount === 0) {
    return (
      <button
        disabled
        className="w-full rounded-lg border border-neutral-200 py-1.5 text-xs font-medium text-neutral-400"
      >
        All downloaded
      </button>
    );
  }

  if (confirming) {
    return (
      <div className="flex items-center gap-2">
        <span className="flex-1 text-xs text-neutral-500">
          Download {pendingCount} items?
        </span>
        <button
          onClick={() => setConfirming(false)}
          className="rounded-md px-2 py-1 text-xs font-medium text-neutral-500 transition-colors hover:bg-neutral-100"
        >
          Cancel
        </button>
        <button
          onClick={() => {
            setConfirming(false);
            onRun();
          }}
          className="rounded-md bg-violet-600 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-violet-700"
        >
          Download
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() =>
        pendingCount > CONFIRM_THRESHOLD ? setConfirming(true) : onRun()
      }
      className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-violet-600 py-1.5 text-xs font-medium text-white transition-colors hover:bg-violet-700"
    >
      <DownloadIcon className="h-3.5 w-3.5" />
      Download all ({pendingCount})
    </button>
  );
}

export default BulkDownloadButton;
