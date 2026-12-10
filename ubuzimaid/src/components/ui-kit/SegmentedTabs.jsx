import { cn } from "@/lib/utils";

// A horizontally scrollable pill tab bar: readable on a 360px phone, a plain
// row of tabs on desktop. Counts are optional.
export default function SegmentedTabs({ items, value, onChange, onSelect, className = "" }) {
  // `onChange` is the usual name; `onSelect` is accepted so either spelling works.
  const select = onChange ?? onSelect;

  return (
    <div
      className={cn(
        "-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className
      )}
      role="tablist"
    >
      {items.map((item) => {
        const active = item.key === value;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => (item.onSelect ?? select)?.(item.key)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[0.8rem] font-semibold transition-colors",
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            {item.label}
            {item.count !== undefined && item.count !== null && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[0.6rem] font-bold tabular-nums",
                  active ? "bg-primary-foreground/20" : "bg-muted text-foreground"
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}