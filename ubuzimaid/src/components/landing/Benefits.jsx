import { ClipboardCheck, Eye, HeartPulse, ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const CARDS = [
  { Icon: HeartPulse, title: "benefits.b1t", body: "benefits.b1d" },
  { Icon: ShieldCheck, title: "benefits.b2t", body: "benefits.b2d" },
  { Icon: ClipboardCheck, title: "benefits.b3t", body: "benefits.b3d" },
  { Icon: Eye, title: "benefits.b4t", body: "benefits.b4d" }
];

export default function Benefits() {
  const { t } = useI18n();

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-6 sm:py-20">
      <div className="max-w-2xl">
        <p className="text-[0.6rem] font-semibold uppercase tracking-[0.22em] text-primary">
          {t("benefits.eyebrow")}
        </p>
        <h2 className="mt-3 font-heading text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
          {t("benefits.title")}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          {t("benefits.lede")}
        </p>
      </div>

      <div className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {CARDS.map((card) => (
          <div key={card.title} className="rounded-2xl border border-border bg-card p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <card.Icon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-heading text-[0.95rem] font-semibold leading-snug tracking-tight">
              {t(card.title)}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(card.body)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}