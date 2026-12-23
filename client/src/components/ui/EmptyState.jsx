import { Inbox } from "lucide-react";
import { cn } from "../../utils/cn";

export default function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface/50 px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-4 rounded-xl border border-border bg-background p-3 text-muted">
        <Icon size={24} />
      </div>
      <h3 className="text-base font-semibold text-foreground">
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm text-muted">
          {description}
        </p>
      )}
      {action && (
        <div className="mt-5">
          {action}
        </div>
      )}
    </div>
  );
}
