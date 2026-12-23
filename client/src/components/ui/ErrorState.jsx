import { AlertCircle, RefreshCw } from "lucide-react";
import Button from "./Button";

export default function ErrorState({
  title = "Unable to load data",
  message = "An unexpected error occurred. Please try again.",
  onRetry
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-danger/30 bg-danger/5 px-6 py-10 text-center"
    >
      <div className="mb-3 rounded-xl bg-danger/10 p-3 text-danger">
        <AlertCircle size={24} />
      </div>
      <h3 className="text-base font-semibold text-foreground">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-muted">
        {message}
      </p>
      {onRetry && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          className="mt-5"
        >
          <RefreshCw size={14} />
          Retry
        </Button>
      )}
    </div>
  );
}
