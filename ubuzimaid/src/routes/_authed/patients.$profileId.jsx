import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Phone, Plus, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import {
  openPatientRecord,
  requestBreakGlass,
  validateClinicalEntry
} from "@/lib/clinical-server-fns";
import { DENIAL_COPY } from "@/lib/clinical-labels";
import { useI18n } from "@/lib/i18n";
import { phoneHref } from "@/lib/profile-validation";
import PatientBanner from "@/components/clinical/PatientBanner";
import ClinicalEntryCard from "@/components/clinical/ClinicalEntryCard";
import ClinicalEntryForm from "@/components/clinical/ClinicalEntryForm";
import SegmentedTabs from "@/components/ui-kit/SegmentedTabs";

export const Route = createFileRoute("/_authed/patients/$profileId")({
  head: () => ({ meta: [{ title: "Patient record · Ubuzima ID" }] }),
  component: PatientRecordPage
});

function PatientRecordPage() {
  const { profileId } = Route.useParams();
  const { t } = useI18n();
  const [record, setRecord] = useState(null);
  const [denial, setDenial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("timeline");
  const [formOpen, setFormOpen] = useState(false);
  const [amendTarget, setAmendTarget] = useState(null);
  const [busyId, setBusyId] = useState("");
  const [bgReason, setBgReason] = useState("");
  const [bgBusy, setBgBusy] = useState(false);

  const load = useCallback(
    async (purpose = "consultation") => {
      setLoading(true);
      try {
        const result = await openPatientRecord({
          data: { profile_id: profileId, purpose }
        });
        if (result.status === "ok") {
          setRecord(result);
          setDenial(null);
        } else {
          setDenial(result);
          setRecord(null);
        }
      } catch (error) {
        setDenial({ status: "not_found", message: error?.message });
      } finally {
        setLoading(false);
      }
    },
    [profileId]
  );

  useEffect(() => {
    load();
  }, [load]);

  const sign = async (entry) => {
    setBusyId(entry.id);
    try {
      const result = await validateClinicalEntry({ data: { id: entry.id, outcome: "verified" } });
      if (result.status === "ok") {
        toast.success("Entry signed");
        await load();
      } else if (result.status === "not_permitted") {
        toast.error("Your role cannot sign this entry.");
      } else {
        toast.error("Could not sign this entry.");
      }
    } finally {
      setBusyId("");
    }
  };

  const breakGlass = async (event) => {
    event.preventDefault();
    setBgBusy(true);
    try {
      const result = await requestBreakGlass({ data: { profile_id: profileId, reason: bgReason } });
      if (result.status === "ok") {
        toast.success("Emergency access granted for 15 minutes. The privacy administrators were alerted.");
        setBgReason("");
        await load("emergency");
      } else {
        toast.error("Emergency access could not be granted.");
      }
    } finally {
      setBgBusy(false);
    }
  };

  if (loading && !record && !denial) {
    return (
      <div className="space-y-4">
        <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        <div className="h-10 w-72 animate-pulse rounded-full bg-muted" />
        <div className="h-28 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  if (denial) {
    const copy = DENIAL_COPY[denial.status] ?? {
      title: "Record unavailable",
      body: "This record cannot be opened from your account."
    };
    const restricted = denial.status === "restricted";
    const needsMembership = ["no_membership", "membership_pending", "membership_rejected"].includes(
      denial.status
    );

    return (
      <div className="space-y-5">
        <Link
          to="/lookup"
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-semibold transition-colors hover:bg-muted"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t("lookup.back")}
        </Link>

        <div className="rounded-2xl border border-border bg-card px-5 py-10 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <h1 className="mt-4 font-heading text-xl tracking-tight">{copy.title}</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{copy.body}</p>

          {needsMembership ? (
            <Link
              to="/clinician"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              {t("lookup.notAuthorizedCta")}
            </Link>
          ) : null}

          {restricted ? (
            <form onSubmit={breakGlass} className="mx-auto mt-6 max-w-md space-y-3 text-left">
              <p className="rounded-xl bg-destructive/5 px-3 py-2 text-[0.72rem] leading-relaxed text-destructive">
                Emergency access is for a genuine emergency only. It is time-limited, logged, and
                reviewed by the privacy administrators.
              </p>
              <textarea
                required
                minLength={15}
                rows={3}
                value={bgReason}
                onChange={(event) => setBgReason(event.target.value)}
                placeholder="Why is this record needed right now?"
                className="w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
              <button
                type="submit"
                disabled={bgBusy || bgReason.trim().length < 15}
                className="w-full rounded-full bg-destructive px-4 py-2.5 text-sm font-semibold text-destructive-foreground disabled:opacity-50"
              >
                {bgBusy ? "Opening…" : "Break glass and open the record"}
              </button>
            </form>
          ) : null}
        </div>
      </div>
    );
  }

  const entries = record.entries;
  const tabs = [
    { key: "timeline", label: "Timeline", count: entries.length },
    { key: "allergies", label: "Allergies", count: entries.filter((e) => e.kind === "allergy").length },
    { key: "medications", label: "Medications", count: entries.filter((e) => e.kind === "medication").length },
    {
      key: "labs",
      label: "Labs & reports",
      count: entries.filter((item) => ["lab_result", "diagnostic_report"].includes(item.kind)).length
    },
    { key: "emergency", label: "Emergency summary" }
  ];

  const shown =
    tab === "allergies"
      ? record.entries.filter((entry) => entry.kind === "allergy")
      : tab === "medications"
        ? record.entries.filter((entry) => entry.kind === "medication")
        : tab === "labs"
          ? record.entries.filter((entry) => ["lab_result", "diagnostic_report"].includes(entry.kind))
          : record.entries;

  const canCreate = record.access?.canCreate ?? [];

  return (
    <div className="space-y-4 pb-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/lookup"
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-muted"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t("lookup.back")}
        </Link>
        {canCreate.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setAmendTarget(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            Add entry
          </button>
        ) : null}
      </div>

      <PatientBanner
        profile={record.profile}
        access={record.access}
        basis={record.basis}
        expiresAt={record.expiresAt}
      />

      {record.consent?.clinicalSharing === false ? (
        <p className="rounded-2xl border border-chart-3/40 bg-chart-3/10 px-4 py-3 text-xs leading-relaxed">
          This patient has limited clinical sharing. You are seeing this record through emergency access.
        </p>
      ) : null}

      <SegmentedTabs items={tabs} value={tab} onChange={setTab} />

      {tab === "emergency" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("lookup.essential")}
            </p>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{t("field.bloodGroup")}</dt>
                <dd className="font-semibold">{record.profile.blood_group === "unknown" ? "—" : record.profile.blood_group}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{t("data.allergies")}</dt>
                <dd className="max-w-[60%] text-right font-semibold">
                  {[t(`allergy.${record.profile.allergies_status}`), record.profile.allergies].filter(Boolean).join(" · ")}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{t("data.conditions")}</dt>
                <dd className="max-w-[60%] text-right font-semibold">{record.profile.conditions || "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{t("data.meds")}</dt>
                <dd className="max-w-[60%] text-right font-semibold">{record.profile.medications || "—"}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("lookup.contacts")}
            </p>
            {record.profile.emergency_contacts.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">{t("scan.noContacts")}</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {record.profile.emergency_contacts.map((contact, index) => {
                  const href = phoneHref(contact.phone);
                  return (
                    <li key={index} className="flex items-center justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{contact.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {contact.relationship}
                        </span>
                      </span>
                      {href ? (
                        <a
                          href={`tel:${href}`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold"
                        >
                          <Phone className="h-3 w-3" />
                          {t("scan.call")}
                        </a>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
          No entries of this kind in the record yet.
        </p>
      ) : (
        <div className="space-y-2.5">
          {shown.map((entry) => (
            <ClinicalEntryCard
              key={entry.id}
              entry={entry}
              canValidate={record.access?.canValidate}
              busy={busyId === entry.id}
              onValidate={sign}
              onAmend={(target) => {
                setAmendTarget(target);
                setFormOpen(true);
              }}
            />
          ))}
        </div>
      )}

      <ClinicalEntryForm
        open={formOpen}
        onOpenChange={setFormOpen}
        profileId={profileId}
        canCreate={canCreate}
        amendTarget={amendTarget}
        onSaved={() => load()}
      />
    </div>
  );
}