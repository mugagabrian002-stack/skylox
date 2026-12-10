import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Phone, ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import { formatRwPhone, phoneHref } from "@/lib/profile-validation";
import SectionCard from "@/components/ui-kit/SectionCard";

export default function StatusColumn({ profile, percent, done, total }) {
  const { t } = useI18n();
  const contacts = Array.isArray(profile.emergency_contacts) ? profile.emergency_contacts : [];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {t("dash.complete")}
          </p>
          <span className="text-[0.7rem] font-semibold text-muted-foreground">
            {total - done} {t("dash.fieldsLeft")}
          </span>
        </div>
        <p className="mt-1 font-heading text-3xl font-bold tabular-nums tracking-tight">{percent}%</p>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${percent}%` }}
          />
        </div>
        <Link
          to="/profile"
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          {t("common.edit")}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {t("dash.verification")}
        </p>
        <div className="mt-2.5 flex items-start gap-2">
          <BadgeCheck
            className={`mt-0.5 h-4 w-4 shrink-0 ${profile.verified ? "text-primary" : "text-muted-foreground"}`}
          />
          <div className="min-w-0 text-xs leading-relaxed">
            {profile.verified ? (
              <>
                <p className="font-semibold text-foreground">{t("dash.verified")}</p>
                <p className="text-muted-foreground">
                  {profile.verified_by || "—"}
                  {profile.verified_at ? ` · ${formatDateTime(profile.verified_at)}` : ""}
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">{t("dash.notVerified")}</p>
            )}
          </div>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 border-t border-border pt-2.5 text-xs">
          <ShieldCheck
            className={`h-3.5 w-3.5 ${profile.public_emergency_enabled ? "text-primary" : "text-destructive"}`}
          />
          <span className="text-muted-foreground">{t("dash.consent")}</span>
          <span
            className={`font-semibold ${
              profile.public_emergency_enabled ? "text-primary" : "text-destructive"
            }`}
          >
            {profile.public_emergency_enabled ? t("dash.granted") : t("dash.notGranted")}
          </span>
        </div>
      </div>

      <SectionCard
        title={t("dash.contacts")}
        icon={Phone}
        subtitle={t("dash.contactsHint")}
        bodyClassName="p-3"
      >
        {contacts.length === 0 ? (
          <p className="px-2 py-3 text-sm text-muted-foreground">{t("dash.noContacts")}</p>
        ) : (
          <ul className="space-y-1.5">
            {contacts.slice(0, 3).map((contact, index) => {
              const href = phoneHref(contact?.phone);
              return (
                <li
                  key={index}
                  className="flex items-center justify-between gap-3 rounded-xl bg-muted/50 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[0.8rem] font-semibold">
                      {contact?.name || t("common.notSet")}
                    </p>
                    <p className="truncate text-[0.7rem] text-muted-foreground">
                      {contact?.relationship || formatRwPhone(contact?.phone)}
                    </p>
                  </div>
                  {href && (
                    <a
                      href={`tel:${href}`}
                      aria-label={`${t("scan.call")} ${contact?.name ?? ""}`.trim()}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
                    >
                      <Phone className="h-3.5 w-3.5" />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}