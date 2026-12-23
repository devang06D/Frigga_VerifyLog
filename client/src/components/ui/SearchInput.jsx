import { Search, X } from "lucide-react";
import { cn } from "../../utils/cn";

export default function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
  ariaLabel = "Search",
  className
}) {
  return (
    <div className={cn("relative", className)}>
      <Search
        size={16}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
      />
      <input
        type="search"
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={cn(
          "w-full rounded-lg border border-border bg-background",
          "py-2 pl-9 pr-8 text-sm text-foreground",
          "placeholder:text-muted/60",
          "focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
