import { BadgeCheck, FileSearch, Fingerprint, ToggleRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const POINTS = [
  { Icon: Fingerprint, title: "privacy.p1t", body: "privacy.p1d" },
  { Icon: ToggleRight, title: "privacy.p2t", body: "privacy.p2d" },
  { Icon: FileSearch, title: "privacy.p3t", body: "privacy.p3d" },
  { Icon: BadgeCheck, title: "privacy.p4t", body: "privacy.p4d" }
];

export default function Trust() {
  const { t } = useI18n();

  return (
    <section id="privacy" className="border-y border-border bg-card">
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-6 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
          <div>
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.22em] text-primary">
              {t("privacy.eyebrow")}
            </p>
            <h2 className="mt-3 font-heading text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
              {t("privacy.title")}
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t("privacy.lede")}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            {POINTS.map((point) => (
              <div key={point.title} className="rounded-2xl bg-muted/60 p-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-card text-primary ring-1 ring-border">
                  <point.Icon className="h-4 w-4" />
                </span>
                <h3 className="mt-3 font-heading text-sm font-semibold leading-snug tracking-tight">
                  {t(point.title)}
                </h3>
                <p className="mt-1 text-[0.8rem] leading-relaxed text-muted-foreground">
                  {t(point.body)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}