import { Activity, Droplets, PhoneCall, Pill, ShieldAlert } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const ROWS = [
  { icon: Droplets, label: "data.blood", value: "O+" },
  { icon: ShieldAlert, label: "data.allergies", value: "Penicillin" },
  { icon: Activity, label: "data.conditions", value: "Asthma" },
  { icon: Pill, label: "data.meds", value: "Salbutamol" },
  { icon: PhoneCall, label: "data.contacts", value: "+250 78 ••• 412" }
];

export default function Essentials() {
  const { t } = useI18n();

  return (
    <section id="card" className="border-y border-border bg-muted/50">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-8 px-5 py-14 sm:px-6 sm:py-20 lg:grid-cols-2 lg:gap-16">
        <div>
          <p className="text-[0.6rem] font-semibold uppercase tracking-[0.22em] text-primary">
            {t("data.eyebrow")}
          </p>
          <h2 className="mt-3 max-w-md font-heading text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
            {t("data.title")}
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("data.lede")}
          </p>
          <p className="mt-5 inline-flex rounded-full border border-border bg-card px-3 py-1 text-[0.7rem] text-muted-foreground">
            {t("data.note")}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-2">
          {ROWS.map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.label}
                className="flex items-center gap-3.5 rounded-xl px-3 py-3 transition-colors hover:bg-muted/60"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[0.6rem] uppercase tracking-[0.14em] text-muted-foreground">
                    {t(row.label)}
                  </p>
                  <p className="truncate text-sm font-semibold">{row.value}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}