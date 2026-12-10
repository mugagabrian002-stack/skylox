import { cn } from "@/lib/utils";

const TONES = {
  default: "border-border bg-card",
  primary: "border-primary/25 bg-primary/[0.04]",
  muted: "border-border bg-muted/50"
};

// A single number with a label, used across the administration overview. With
// `onClick` it becomes a button that opens the section the number belongs to.
export default function StatCard({ icon: Icon, label, value, hint, tone = "default", onClick }) {
  const className = cn(
    "rounded-2xl border px-4 py-3.5 text-left",
    TONES[tone] ?? TONES.default,
    onClick && "transition-colors hover:border-primary/40 hover:bg-muted/60"
  );

  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </p>
        {Icon && <Icon className="h-3.5 w-3.5 text-primary" />}
      </div>
      <p className="mt-1 font-heading text-2xl font-bold tabular-nums tracking-tight">{value}</p>
      {hint && <p className="mt-0.5 text-[0.65rem] leading-tight text-muted-foreground">{hint}</p>}
    </>
  );

  if (!onClick) return <div className={className}>{body}</div>;

  return (
    <button type="button" onClick={onClick} className={className}>
      {body}
    </button>
  );
}