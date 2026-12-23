import { cn } from "../../utils/cn";

export default function Card({
  children,
  className,
  ...props
}) {
  return (
    <div
      {...props}
      className={cn(
        "rounded-xl border border-border",
        "bg-surface p-5",
        className
      )}
    >
      {children}
    </div>
  );
}
