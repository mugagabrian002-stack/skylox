import { Link } from "@tanstack/react-router";
import { BadgeCheck, Building2, ShieldAlert, ShieldCheck, UserRound } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { ageFromDob } from "@/lib/profile-validation";
import { BASIS_LABELS } from "@/lib/clinical-labels";

// The patient banner: who is in front of the clinician, how the access was
// granted, and how fresh the verified data is. Always the first thing on screen.
export default function PatientBanner({ profile, access, basis, expiresAt }) {
  const { t } = useI18n();
  const age = ageFromDob(profile.date_of_birth);
  const emergency = basis === "break_glass";

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="border-b border-border px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-xl leading-tight tracking-tight sm:text-2xl">
                {profile.full_name}
              </h1>
              {profile.verified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[0.62rem] font-semibold text-success">
                  <BadgeCheck className="h-3 w-3" />
                  {t("verify.verified")}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[0.62rem] font-semibold text-muted-foreground">
                  {t("verify.selfReported")}
                </span>
              )}
            </div>
            <p className="mt-1 font-mono text-[0.72rem] uppercase tracking-[0.14em] text-muted-foreground">
              {profile.health_id}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {access?.facilityName ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[0.65rem] font-semibold">
                <Building2 className="h-3 w-3" />
                {access.facilityName}
              </span>
            ) : null}
            {access?.roleTitle ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[0.65rem] font-semibold">
                <UserRound className="h-3 w-3" />
                {t(`role.${access.roleTitle}`)}
              </span>
            ) : null}
          </div>
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[0.78rem] sm:grid-cols-4">
          <div>
            <dt className="text-[0.6rem] uppercase tracking-wide text-muted-foreground">{t("field.dob")}</dt>
            <dd className="font-semibold">
              {profile.date_of_birth || "—"}
              {age !== null ? ` · ${age}` : ""}
            </dd>
          </div>
          <div>
            <dt className="text-[0.6rem] uppercase tracking-wide text-muted-foreground">{t("field.sex")}</dt>
            <dd className="font-semibold">{profile.sex || "—"}</dd>
          </div>
          <div>
            <dt className="text-[0.6rem] uppercase tracking-wide text-muted-foreground">{t("field.bloodGroup")}</dt>
            <dd className="font-semibold">{profile.blood_group === "unknown" ? "—" : profile.blood_group}</dd>
          </div>
          <div>
            <dt className="text-[0.6rem] uppercase tracking-wide text-muted-foreground">{t("field.district")}</dt>
            <dd className="truncate font-semibold">{[profile.district, profile.sector].filter(Boolean).join(" · ") || "—"}</dd>
          </div>
        </dl>
      </div>

      <div
        className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-[0.72rem] sm:px-5 ${
          emergency ? "bg-destructive/5 text-destructive" : "bg-muted/40 text-muted-foreground"
        }`}
      >
        {emergency ? <ShieldAlert className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
        <span className="font-semibold">{BASIS_LABELS[basis] ?? "Care access"}</span>
        <span>·</span>
        <span>This access is recorded in the patient's history.</span>
        {emergency && expiresAt ? (
          <span className="font-semibold">
            · Ends {new Date(expiresAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
          </span>
        ) : null}
        <Link to="/access" className="ml-auto font-semibold underline-offset-2 hover:underline">
          {t("nav.access")}
        </Link>
      </div>
    </section>
  );
}