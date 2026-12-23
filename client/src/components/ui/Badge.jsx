import { cn } from "../../utils/cn";

const variants = {
  low: "bg-success/10 text-success border border-success/20",
  medium: "bg-info/10 text-info border border-info/20",
  high: "bg-warning/10 text-warning border border-warning/20",
  critical: "bg-danger/10 text-danger border border-danger/20",

  draft: "bg-slate-500/15 text-slate-300 border border-slate-500/20",
  in_verification: "bg-info/10 text-info border border-info/20",
  pending_review: "bg-warning/10 text-warning border border-warning/20",
  completed: "bg-success/10 text-success border border-success/20",

  accepted: "bg-success/10 text-success border border-success/20",
  modified_accepted: "bg-primary/10 text-primary border border-primary/20",
  rejected: "bg-danger/10 text-danger border border-danger/20",
  pending: "bg-slate-500/15 text-slate-400 border border-slate-500/20",

  owner: "bg-primary/15 text-primary border border-primary/25",
  developer: "bg-info/10 text-info border border-info/20",
  reviewer: "bg-warning/10 text-warning border border-warning/20",

  active: "bg-success/10 text-success border border-success/20",
  archived: "bg-slate-500/15 text-slate-400 border border-slate-500/20",

  required: "bg-danger/10 text-danger border border-danger/20",
  optional: "bg-slate-500/15 text-slate-300 border border-slate-500/20",
  escalated: "bg-warning/10 text-warning border border-warning/20"
};

export default function Badge({ value, label, className }) {
  const key = String(value || "").toLowerCase();
  const display = label ?? String(value || "—").replaceAll("_", " ");

  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full",
        "px-2.5 py-0.5 text-xs font-medium capitalize",
        variants[key] || variants.draft,
        className
      )}
    >
      {display}
    </span>
  );
}
