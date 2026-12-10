import { cn } from "@/lib/utils";
import StarOfLife from "@/components/health/StarOfLife";

// The card's emblem, used everywhere the app shows its mark.
export default function BrandMark({ className }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl bg-white ring-1 ring-[#D70000]/15 shadow-sm",
        className
      )}
    >
      <StarOfLife className="h-[74%] w-[74%]" />
    </span>
  );
}