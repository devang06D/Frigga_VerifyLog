import Card from "../ui/Card";
import { cn } from "../../utils/cn";

export default function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "primary",
  className
}) {
  const accentStyles = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    danger: "bg-danger/10 text-danger",
    info: "bg-info/10 text-info",
    muted: "bg-slate-500/15 text-slate-300"
  };

  return (
    <Card className={cn("flex flex-col justify-between gap-3", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted">
          {title}
        </p>
        {Icon && (
          <div className={cn("rounded-lg p-2 shrink-0", accentStyles[accent] || accentStyles.primary)}>
            <Icon size={16} />
          </div>
        )}
      </div>

      <div>
        <p className="text-2xl font-bold tracking-tight text-foreground">
          {value}
        </p>
        {subtitle && (
          <p className="mt-1 text-xs text-muted">
            {subtitle}
          </p>
        )}
      </div>
    </Card>
  );
}
