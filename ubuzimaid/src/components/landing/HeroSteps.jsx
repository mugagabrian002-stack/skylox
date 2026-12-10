import { HeartPulse, Smartphone, UserRoundPlus } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const STEPS = [
  { key: "hero.step1", Icon: UserRoundPlus },
  { key: "hero.step2", Icon: HeartPulse },
  { key: "hero.step3", Icon: Smartphone }
];

// Three short lines so the whole journey reads at a glance, before signing up.
export default function HeroSteps() {
  const { t } = useI18n();

  return (
    <ul className="mt-7 grid gap-2 sm:grid-cols-3 sm:gap-2.5">
      {STEPS.map((step, index) => (
        <li
          key={step.key}
          className="flex items-center gap-2.5 rounded-2xl border border-border bg-card px-3 py-2.5"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
            <step.Icon className="h-3.5 w-3.5" />
          </span>
          <span className="text-[0.78rem] font-semibold leading-snug text-foreground">
            <span className="mr-1 text-muted-foreground">{index + 1}.</span>
            {t(step.key)}
          </span>
        </li>
      ))}
    </ul>
  );
}