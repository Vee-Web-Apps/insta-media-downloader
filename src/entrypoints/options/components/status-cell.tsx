import { type DownloadStatus } from "@/storage/downloads";
import { STATUS_STYLES } from "../../../constants/download";

interface StatusCellProps {
  status: DownloadStatus;
  received: number;
  total: number;
}

function StatusCell({ status, received, total }: StatusCellProps) {
  const { label, cls } = STATUS_STYLES[status];
  const inFlight = status === "downloading" || status === "paused";
  const pct = total > 0 ? Math.round((received / total) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <span
        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}
      >
        {label}
      </span>
      {inFlight && total > 0 && (
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
            <div
              className={
                status === "paused"
                  ? "h-full bg-amber-400"
                  : "h-full bg-brand-500"
              }
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-xs tabular-nums text-neutral-400">{pct}%</span>
        </div>
      )}
    </div>
  );
}

export default StatusCell;
