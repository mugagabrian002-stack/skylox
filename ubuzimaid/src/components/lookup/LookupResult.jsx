import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, CreditCard, FileText, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import { issueCard } from "@/lib/server-fns";
import { verifyProfileFieldsSafe } from "@/lib/profile-server-fns";
import PrintableCard from "@/components/health/PrintableCard";

const BLOOD_GROUPS = ["unknown", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const ALLERGY_STATUS = ["unknown", "none_known", "known"];

const inputClass =
  "w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";
const labelClass =
  "mb-1.5 block text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground";

function Row({ label, value, verified, t }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </p>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide ${
            verified ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
          }`}
        >
          {verified ? <BadgeCheck className="h-3 w-3" /> : null}
          {verified ? t("verify.verified") : t("verify.selfReported")}
        </span>
      </div>
      <p className="mt-1.5 text-sm font-medium leading-relaxed">{value || t("common.notSet")}</p>
    </div>
  );
}

export default function LookupResult({ profile, cards = [], facilityName, onChanged }) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [issued, setIssued] = useState(null);
  const [form, setForm] = useState({
    blood_group: profile.blood_group ?? "unknown",
    allergies_status: profile.allergies_status ?? "unknown",
    allergies: profile.allergies ?? "",
    conditions: profile.conditions ?? "",
    medications: profile.medications ?? ""
  });

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const verify = async (event) => {
    event.preventDefault();
    if (!confirm) return;
    setBusy(true);
    try {
      const result = await verifyProfileFieldsSafe({
        data: { profile_id: profile.id, ...form }
      });
      if (result.status === "ok") {
        toast.success(t("verify.done"));
        onChanged?.(result.profile);
        setEditing(false);
        setConfirm(false);
      } else {
        toast.error(t("verify.failed"));
      }
    } catch (error) {
      toast.error(error?.message || t("verify.failed"));
    } finally {
      setBusy(false);
    }
  };

  const issue = async () => {
    setBusy(true);
    setNotice("");
    try {
      const result = await issueCard({ data: { profile_id: profile.id } });
      if (result.status === "ok") {
        const scanUrl =
          typeof window === "undefined" ? "" : `${window.location.origin}/e/${result.token}`;
        setIssued({ ...result, scanUrl });
        toast.success(t("issue.done"));
      } else if (result.status === "not_enabled") {
        setNotice(result.reason || t("issue.notEnabled"));
      } else if (result.status === "not_authorized") {
        setNotice(t("issue.notAuthorized"));
      } else {
        setNotice(result.reason || t("issue.failed"));
      }
    } catch (error) {
      setNotice(error?.message || t("issue.failed"));
    } finally {
      setBusy(false);
    }
  };

  if (issued) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-primary">
            {t("issue.once")}
          </p>
          <p className="mt-2 text-sm leading-relaxed">{t("issue.tokenWarning")}</p>
          <div className="mt-3 space-y-1 rounded-2xl bg-card p-3 font-mono text-xs">
            <p>
              <span className="text-muted-foreground">{t("issue.serial")}: </span>
              <span className="font-semibold">{issued.serial || "—"}</span>
            </p>
            <p className="break-all">
              <span className="text-muted-foreground">{t("issue.token")}: </span>
              <span className="font-semibold">{issued.token}</span>
            </p>
          </div>
        </div>
        <PrintableCard
          name={issued.profileName}
          healthId={issued.healthId}
          serial={issued.serial}
          scanUrl={issued.scanUrl}
          facilityName={issued.facilityName}
          onDone={() => setIssued(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-heading text-2xl leading-tight tracking-tight">{profile.full_name}</h1>
            <p className="mt-1 font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
              {profile.health_id}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
              profile.verified ? "bg-primary/10 text-primary" : "bg-secondary/20 text-secondary-foreground"
            }`}
          >
            {profile.verified ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
            {profile.verified ? t("dash.verified") : t("dash.notVerified")}
          </span>
        </div>

        <div className="mt-3 grid gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
          <p>
            {t("field.dob")}: <span className="font-semibold text-foreground">{profile.date_of_birth || "—"}</span>
          </p>
          <p>
            {t("field.sex")}: <span className="font-semibold text-foreground">{profile.sex || "—"}</span>
          </p>
          <p>
            {t("field.phone")}: <span className="font-semibold text-foreground">{profile.phone || "—"}</span>
          </p>
          <p>
            {t("field.district")}:{" "}
            <span className="font-semibold text-foreground">
              {[profile.district, profile.sector].filter(Boolean).join(" · ") || "—"}
            </span>
          </p>
        </div>

        {profile.verified && (
          <p className="mt-3 rounded-xl bg-muted/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            {t("dash.verified")} · {profile.verified_by || "—"}
            {profile.verified_at ? ` · ${formatDateTime(profile.verified_at)}` : ""}
          </p>
        )}
      </div>

      <Link
        to="/patients/$profileId"
        params={{ profileId: profile.id }}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <FileText className="h-4 w-4" />
        Open the full clinical record
      </Link>

      <div className="grid gap-3 sm:grid-cols-2">
        <Row
          label={t("field.bloodGroup")}
          value={profile.blood_group === "unknown" ? "" : profile.blood_group}
          verified={Boolean(profile.blood_group_verified)}
          t={t}
        />
        <Row
          label={t("data.allergies")}
          value={[t(`allergy.${profile.allergies_status ?? "unknown"}`), profile.allergies]
            .filter(Boolean)
            .join(" · ")}
          verified={Boolean(profile.allergies_verified)}
          t={t}
        />
        <Row
          label={t("data.conditions")}
          value={profile.conditions}
          verified={Boolean(profile.verified)}
          t={t}
        />
        <Row
          label={t("data.meds")}
          value={profile.medications}
          verified={Boolean(profile.verified)}
          t={t}
        />
      </div>

      {(profile.emergency_contacts ?? []).length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {t("data.contacts")}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {profile.emergency_contacts.map((contact, index) => (
              <li key={index} className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">
                  {contact.name}
                  {contact.relationship ? ` · ${contact.relationship}` : ""}
                </span>
                <span className="font-mono text-xs text-muted-foreground">{contact.phone}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {editing ? (
        <form onSubmit={verify} className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-base font-semibold tracking-tight">{t("verify.title")}</h2>
              <p className="mt-1 max-w-lg text-xs leading-relaxed text-muted-foreground">{t("verify.intro")}</p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(false)}
              aria-label={t("common.cancel")}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              <span className={labelClass}>{t("field.bloodGroup")}</span>
              <select value={form.blood_group} onChange={(event) => setField("blood_group", event.target.value)} className={inputClass}>
                {BLOOD_GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {group === "unknown" ? t("common.notSet") : group}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={labelClass}>{t("field.allergiesStatus")}</span>
              <select
                value={form.allergies_status}
                onChange={(event) => setField("allergies_status", event.target.value)}
                className={inputClass}
              >
                {ALLERGY_STATUS.map((status) => (
                  <option key={status} value={status}>
                    {t(`allergy.${status}`)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={labelClass}>{t("data.allergies")}</span>
              <input value={form.allergies} onChange={(event) => setField("allergies", event.target.value)} className={inputClass} />
            </label>
            <label>
              <span className={labelClass}>{t("data.conditions")}</span>
              <input value={form.conditions} onChange={(event) => setField("conditions", event.target.value)} className={inputClass} />
            </label>
            <label className="sm:col-span-2">
              <span className={labelClass}>{t("data.meds")}</span>
              <textarea rows={2} value={form.medications} onChange={(event) => setField("medications", event.target.value)} className={inputClass} />
            </label>
          </div>

          <label className="flex items-start gap-2.5 rounded-2xl bg-muted/60 p-3 text-xs leading-relaxed">
            <input
              type="checkbox"
              checked={confirm}
              onChange={(event) => setConfirm(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
            />
            <span>{t("verify.confirm")}</span>
          </label>

          <p className="text-[0.7rem] leading-relaxed text-muted-foreground">
            {t("verify.stampNote")} · {facilityName || "—"}
          </p>

          <button
            type="submit"
            disabled={busy || !confirm}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {busy ? t("common.saving") : t("verify.button")}
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {t("verify.open")}
          </button>
          <button
            type="button"
            onClick={issue}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-xs font-semibold transition-colors hover:bg-muted disabled:opacity-50"
          >
            <CreditCard className="h-3.5 w-3.5" />
            {busy ? t("common.loading") : t("issue.button")}
          </button>
        </div>
      )}

      {notice && (
        <p className="rounded-2xl border border-chart-3/40 bg-chart-3/10 px-4 py-3 text-xs leading-relaxed">
          <span className="font-semibold">{t("issue.notEnabledTitle")}: </span>
          {notice}
        </p>
      )}

      {cards.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {t("card.title")}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {cards.map((card) => (
              <li key={card.id} className="flex items-center justify-between gap-3">
                <span className="font-mono text-xs">{card.serial || "—"}</span>
                <span className="text-xs text-muted-foreground">
                  {card.status} · {formatDateTime(card.issuedAt)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}