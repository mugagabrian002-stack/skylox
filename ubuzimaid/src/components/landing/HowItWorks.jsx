import { HeartPulse, Smartphone, UserRoundPlus } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const STEPS = [
  { n: "01", Icon: UserRoundPlus, title: "how.s1t", body: "how.s1d" },
  { n: "02", Icon: HeartPulse, title: "how.s2t", body: "how.s2d" },
  { n: "03", Icon: Smartphone, title: "how.s3t", body: "how.s3d" }
];

export default function HowItWorks() {
  const { t } = useI18n();

  return (
    <section id="how" className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-6 sm:py-20">
      <div className="max-w-2xl">
        <p className="text-[0.6rem] font-semibold uppercase tracking-[0.22em] text-primary">
          {t("how.eyebrow")}
        </p>
        <h2 className="mt-3 font-heading text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
          {t("how.title")}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          {t("how.lede")}
        </p>
      </div>

      <div className="mt-9 grid gap-3 sm:mt-12 sm:grid-cols-3 sm:gap-5">
        {STEPS.map((step) => (
          <div
            key={step.n}
            className="rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/30"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <step.Icon className="h-5 w-5" />
              </span>
              <span className="font-heading text-sm font-bold tabular-nums text-muted-foreground/60">
                {step.n}
              </span>
            </div>
            <h3 className="mt-4 font-heading text-base font-semibold tracking-tight">
              {t(step.title)}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(step.body)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}