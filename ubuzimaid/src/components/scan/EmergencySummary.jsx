import { AlertTriangle, BadgeCheck, Droplet, MapPin, PhoneCall, Pill } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import ContactCard from "@/components/scan/ContactCard";

const ALLERGY_KEYS = {
  unknown: "allergy.unknown",
  none_known: "allergy.none_known",
  known: "allergy.known"
};

function Block({ icon: Icon, label, tone = "default", children }) {
  const alert = tone === "alert";
  return (
    <section
      className={`rounded-2xl border p-4 ${
        alert ? "border-destructive/30 bg-destructive/[0.05]" : "border-border bg-card"
      }`}
    >
      <div className="flex items-center gap-2">
        <Icon className={`h-4 w-4 ${alert ? "text-destructive" : "text-primary"}`} />
        <p
          className={`text-[0.62rem] font-semibold uppercase tracking-[0.16em] ${
            alert ? "text-destructive" : "text-muted-foreground"
          }`}
        >
          {label}
        </p>
      </div>
      <div className="mt-2 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

// Only what the patient consented to share is passed in here: no date of birth,
// no national ID, no notes, and no address unless location sharing is on.
export default function EmergencySummary({ profile }) {
  const { t } = useI18n();
  const hasAllergies = profile.allergyStatus === "known" && profile.allergies;
  const alerts = Array.isArray(profile.alerts) ? profile.alerts.join(", ") : String(profile.alerts ?? "");
  const medications = Array.isArray(profile.medications)
    ? profile.medications.join(", ")
    : String(profile.medications ?? "");
  const contacts = Array.isArray(profile.contacts) ? profile.contacts.slice(0, 3) : [];

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-border bg-card p-5 text-foreground">
        <p className="text-[0.6rem] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          {t("scan.emergencyCard")}
        </p>
        <h1 className="mt-1.5 font-heading text-[1.7rem] font-bold leading-tight tracking-tight text-foreground">
          {profile.name || t("common.notSet")}
        </h1>
        {profile.healthId && (
          <p className="mt-1 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted-foreground">
            {profile.healthId}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground">
            <Droplet className="h-3.5 w-3.5" />
            {profile.bloodGroup || t("scan.bloodUnconfirmed")}
          </span>
          {profile.verified ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-foreground">
              <BadgeCheck className="h-3.5 w-3.5" />
              {t("scan.verified")}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-foreground">
              {t("scan.selfReported")}
            </span>
          )}
        </div>
      </div>

      <Block icon={AlertTriangle} label={t("scan.allergies")} tone={hasAllergies ? "alert" : "default"}>
        <p className="font-semibold">{t(ALLERGY_KEYS[profile.allergyStatus] ?? "allergy.unknown")}</p>
        {hasAllergies && <p className="mt-1 text-muted-foreground">{profile.allergies}</p>}
      </Block>

      {alerts && (
        <Block icon={AlertTriangle} label={t("scan.alerts")} tone="alert">
          <p className="font-semibold text-destructive">{alerts}</p>
        </Block>
      )}

      <section className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <PhoneCall className="h-4 w-4 text-primary" />
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {t("scan.contacts")}
          </p>
        </div>
        {contacts.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">{t("scan.noContacts")}</p>
        ) : (
          <div className="mt-2 space-y-2">
            {contacts.map((contact, index) => (
              <ContactCard key={index} contact={contact} />
            ))}
            {contacts.length < 3 && (
              <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
                {t("scan.contactsIncomplete")}
              </p>
            )}
          </div>
        )}
      </section>

      {medications && (
        <Block icon={Pill} label={t("scan.medications")}>
          <p>{medications}</p>
        </Block>
      )}

      {profile.location && (
        <Block icon={MapPin} label={t("scan.location")}>
          <p>{profile.location}</p>
        </Block>
      )}

      <div className="rounded-2xl border border-destructive/30 bg-destructive/[0.05] p-4">
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-destructive">
          {t("scan.emergencyLine")}
        </p>
        <a
          href="tel:112"
          className="mt-2 flex min-h-[2.9rem] items-center justify-center gap-2 rounded-xl bg-destructive px-4 py-3 text-sm font-semibold text-destructive-foreground transition-colors hover:bg-destructive/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
        >
          <PhoneCall className="h-4 w-4" />
          {t("scan.call112")}
        </a>
      </div>

      <div className="rounded-2xl bg-muted/60 px-4 py-3 text-[0.7rem] leading-relaxed text-muted-foreground">
        {profile.verified && (
          <p>
            <span className="font-semibold text-foreground">{t("scan.lastVerified")}:</span>{" "}
            {profile.lastVerified ? formatDateTime(profile.lastVerified) : "—"}
            {profile.verifiedBy ? ` · ${profile.verifiedBy}` : ""}
          </p>
        )}
        {profile.updatedAt && (
          <p className="mt-1">
            <span className="font-semibold text-foreground">{t("scan.updated")}:</span>{" "}
            {formatDateTime(profile.updatedAt)}
          </p>
        )}
        <p className="mt-2">{t("scan.disclaimer")}</p>
      </div>
    </div>
  );
}