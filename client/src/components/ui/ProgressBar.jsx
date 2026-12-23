import { cn } from "../../utils/cn";

export default function ProgressBar({
  value = 0,
  threshold,
  size = "md",
  showLabel = false,
  className
}) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const meetsThreshold = threshold === undefined || clamped >= threshold;

  const barColor = clamped === 100
    ? "bg-success"
    : meetsThreshold
      ? "bg-primary"
      : clamped >= 40
        ? "bg-warning"
        : "bg-info";

  const heightClass = size === "sm" ? "h-1.5" : size === "lg" ? "h-3" : "h-2";

  return (
    <div className={cn("w-full", className)}>
      {showLabel && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-muted">Verification coverage</span>
          <span className="font-semibold text-foreground">
            {Number(clamped.toFixed(1))}%
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn(
          "relative w-full overflow-hidden rounded-full bg-background",
          heightClass
        )}
      >
        <div
          className={cn("h-full rounded-full transition-all duration-300", barColor)}
          style={{ width: `${clamped}%` }}
        />
        {threshold !== undefined && threshold > 0 && threshold < 100 && (
          <div
            title={`Minimum required coverage: ${threshold}%`}
            className="absolute top-0 bottom-0 w-0.5 bg-foreground/70"
            style={{ left: `${threshold}%` }}
          />
        )}
      </div>
    </div>
  );
}
