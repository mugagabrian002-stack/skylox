import { cn } from "@/lib/utils";

// One card style for every panel in the app: a quiet border, a clear header,
// and a body that can opt out of padding.
export default function SectionCard({
  id,
  title,
  subtitle,
  icon: Icon,
  action,
  children,
  className = "",
  bodyClassName = "p-5"
}) {
  return (
    <section id={id} className={cn("rounded-2xl border border-border bg-card", className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h2 className="flex items-center gap-2 font-heading text-[0.95rem] font-semibold leading-tight tracking-tight">
                {Icon && <Icon className="h-4 w-4 shrink-0 text-primary" />}
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
            )}
          </div>
          {action}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}