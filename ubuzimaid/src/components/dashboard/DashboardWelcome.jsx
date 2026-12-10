import { Link } from "@tanstack/react-router";
import { CreditCard, Pencil, ShieldCheck, ShieldOff } from "lucide-react";
import { useI18n } from "@/lib/i18n";

function Chip({ icon: Icon, label, tone = "muted" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.68rem] font-semibold ${
        tone === "on" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

export default function DashboardWelcome({ user, profile, activeCard }) {
  const { t } = useI18n();
  const firstName = String(user?.full_name || "").trim().split(" ")[0];

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-primary">
        {t("dash.title")}
      </p>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
            {t("dash.welcome")}
            {firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
            {t("dash.welcomeSub")}
          </p>
        </div>
        <Link
          to="/profile"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-muted"
        >
          <Pencil className="h-3.5 w-3.5" />
          {t("dash.qaProfile")}
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Chip
          icon={CreditCard}
          label={activeCard ? t("dash.active") : t("dash.pendingCard")}
          tone={activeCard ? "on" : "muted"}
        />
        <Chip
          icon={profile.public_emergency_enabled ? ShieldCheck : ShieldOff}
          label={`${t("dash.sharing")}: ${
            profile.public_emergency_enabled ? t("dash.on") : t("dash.off")
          }`}
          tone={profile.public_emergency_enabled ? "on" : "muted"}
        />
        <span className="rounded-full bg-muted px-2.5 py-1 font-mono text-[0.68rem] tracking-[0.1em] text-muted-foreground">
          {profile.health_id}
        </span>
      </div>
    </div>
  );
}