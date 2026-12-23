import { useState, useId } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "../../utils/cn";

export default function Input({
  label,
  icon: Icon,
  type = "text",
  error,
  className,
  id,
  ...props
}) {

  const generatedId = useId();
  const inputId = id || generatedId;

  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === "password";

  const inputType = isPassword
    ? showPassword ? "text" : "password"
    : type;

  return (
    <div className="space-y-2">

      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium"
        >
          {label}
        </label>
      )}

      <div className="relative">

        {Icon && (
          <Icon
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
        )}

        <input
          {...props}
          id={inputId}
          type={inputType}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={cn(
            "w-full rounded-lg border border-border",
            "bg-background px-4 py-3 text-sm",
            "placeholder:text-muted/60",
            "focus:border-primary focus:outline-none",
            "focus:ring-2 focus:ring-primary/20",
            Icon && "pl-10",
            isPassword && "pr-11",
            error && "border-danger",
            className
          )}
        />

        {isPassword && (
          <button
            type="button"
            aria-label={
              showPassword
                ? "Hide password"
                : "Show password"
            }
            onClick={() => setShowPassword(v => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
          >
            {showPassword
              ? <EyeOff size={18} />
              : <Eye size={18} />
            }
          </button>
        )}

      </div>

      {error && (
        <p
          id={`${inputId}-error`}
          className="text-xs text-danger"
        >
          {error}
        </p>
      )}

    </div>
  );
}