import { cn } from "@/lib/utils";

export default function EmptyState({ icon: Icon, title, body, action, className = "" }) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-2xl border border-dashed border-border px-5 py-10 text-center",
        className
      )}
    >
      {Icon && (
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <Icon className="h-5 w-5" />
        </span>
      )}
      {title && <p className="mt-4 font-heading text-base font-semibold tracking-tight">{title}</p>}
      {body && (
        <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{body}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}