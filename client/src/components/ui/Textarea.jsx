import { useId } from "react";
import { cn } from "../../utils/cn";

export default function Textarea({
  label,
  error,
  helperText,
  className,
  id,
  rows = 4,
  ...props
}) {
  const generatedId = useId();
  const textareaId = id || generatedId;

  return (
    <div className="space-y-2">
      {label && (
        <label
          htmlFor={textareaId}
          className="block text-sm font-medium text-foreground"
        >
          {label}
        </label>
      )}

      <textarea
        {...props}
        id={textareaId}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error
            ? `${textareaId}-error`
            : helperText
              ? `${textareaId}-helper`
              : undefined
        }
        className={cn(
          "w-full rounded-lg border border-border bg-background",
          "px-3.5 py-2.5 text-sm text-foreground",
          "placeholder:text-muted/60",
          "focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20",
          "disabled:cursor-not-allowed disabled:opacity-50",
          error && "border-danger",
          className
        )}
      />

      {error && (
        <p id={`${textareaId}-error`} className="text-xs text-danger">
          {error}
        </p>
      )}

      {!error && helperText && (
        <p id={`${textareaId}-helper`} className="text-xs text-muted">
          {helperText}
        </p>
      )}
    </div>
  );
}
