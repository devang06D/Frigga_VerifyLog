import { Loader2 } from "lucide-react";
import { cn } from "../../utils/cn";

const variants = {
  primary:
    "bg-primary text-slate-950 hover:bg-primary-hover",

  secondary:
    "bg-surface text-foreground border border-border hover:bg-surface-hover",

  danger:
    "bg-danger/10 text-danger border border-danger/20 hover:bg-danger/20",

  ghost:
    "text-muted hover:text-foreground hover:bg-surface"
};

const sizes = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2.5 text-sm",
  lg: "px-5 py-3 text-base"
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  className,
  type = "button",
  ...props
}) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={cn(
        "inline-flex items-center justify-center gap-2",
        "rounded-lg font-semibold transition-colors",
        variants[variant],
        sizes[size],
        className
      )}
    >
      {loading && (
        <Loader2 className="h-4 w-4 animate-spin" />
      )}

      {children}
    </button>
  );
}