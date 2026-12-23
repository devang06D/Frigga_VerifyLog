import { useId } from "react";
import { cn } from "../../utils/cn";

export default function Select({
  label,
  error,
  helperText,
  options = [],
  placeholder,
  className,
  containerClassName,
  id,
  children,
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <div className={cn("space-y-2", containerClassName)}>
      {label && (
        <label
          htmlFor={selectId}
          className="block text-sm font-medium text-foreground"
        >
          {label}
        </label>
      )}

      <select
        {...props}
        id={selectId}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error
            ? `${selectId}-error`
            : helperText
              ? `${selectId}-helper`
              : undefined
        }
        className={cn(
          "w-full rounded-lg border border-border bg-background",
          "px-3.5 py-2.5 text-sm text-foreground",
          "focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20",
          "disabled:cursor-not-allowed disabled:opacity-50",
          error && "border-danger",
          className
        )}
      >
        {placeholder && (
          <option value="" className="bg-sidebar text-muted">
            {placeholder}
          </option>
        )}
        {children ||
          options.map(option => {
            const value = typeof option === "string" ? option : option.value;
            const optLabel = typeof option === "string" ? option : option.label;
            return (
              <option
                key={value}
                value={value}
                className="bg-sidebar text-foreground"
              >
                {optLabel}
              </option>
            );
          })}
      </select>

      {error && (
        <p id={`${selectId}-error`} className="text-xs text-danger">
          {error}
        </p>
      )}

      {!error && helperText && (
        <p id={`${selectId}-helper`} className="text-xs text-muted">
          {helperText}
        </p>
      )}
    </div>
  );
}
