import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { HeartPulse } from "lucide-react";
import { getMyClinicalRecord, updateMyConsent } from "@/lib/clinical-server-fns";
import { KIND_LABELS, STATUS_LABELS } from "@/lib/clinical-labels";
import { formatDateTime } from "@/lib/format";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_authed/record")({
  head: () => ({ meta: [{ title: "My health record · Ubuzima ID" }] }),
  component: MyRecordPage
});

function MyRecordPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getMyClinicalRecord()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch(() => {
        if (!cancelled) setData({ status: "error", entries: [] });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = async (key) => {
    const consent = data.consent ?? { clinicalSharing: true, crossFacility: true };
    const next = {
      clinical_sharing: key === "clinical" ? !consent.clinicalSharing : consent.clinicalSharing,
      cross_facility: key === "cross" ? !consent.crossFacility : consent.crossFacility
    };
    setData({
      ...data,
      consent: { clinicalSharing: next.clinical_sharing, crossFacility: next.cross_facility }
    });
    await updateMyConsent({ data: next }).catch(() => {});
  };

  if (!data) {
    return (
      <div className="space-y-3">
        <div className="h-9 w-48 animate-pulse rounded-full bg-muted" />
        <div className="h-32 animate-pulse rounded-2xl bg-muted" />
        <div className="h-24 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  if (data.status === "no_profile") {
    return (
      <div className="rounded-2xl border border-border bg-card px-6 py-10 text-center">
        <HeartPulse className="mx-auto h-6 w-6 text-primary" />
        <h1 className="mt-3 font-heading text-xl tracking-tight">Your record starts with your profile</h1>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          Complete the four setup steps and your clinical record opens here.
        </p>
        <Link
          to="/onboarding"
          className="mt-5 inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Start setup
        </Link>
      </div>
    );
  };

  const consent = data.consent ?? { clinicalSharing: true, crossFacility: true };

  return (
    <div className="space-y-4">
      <header>
        <h1 className="font-heading text-2xl tracking-tight">My health record</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          What treating facilities recorded, and the sharing rules you control.
        </p>
      </header>

      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="font-heading text-[0.95rem] font-semibold">Who can open my clinical record</h2>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Approved clinicians</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Verified doctors, nurses, midwives, pharmacists and laboratory professionals treating you.
            </p>
          </div>
          <Switch checked={consent.clinicalSharing !== false} onCheckedChange={() => toggle("clinical")} />
        </div>
        <div className="mt-3 flex items-start justify-between gap-3 border-t border-border pt-3">
          <div>
            <p className="text-sm font-semibold">Other facilities</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              When off, only a facility already treating you can open the record, unless a clinician
              uses emergency access, which is logged and reviewed.
            </p>
          </div>
          <Switch checked={consent.crossFacility} onCheckedChange={() => toggle("cross")} />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="font-heading text-[0.95rem] font-semibold">Clinical history</h2>
        <RecordEntries entries={data.entries} />
      </section>
    </div>
  );
}

function RecordEntries({ entries }) {
  if (!entries || entries.length === 0) {
    return (
      <p className="py-4 text-sm text-muted-foreground">
        No clinical records yet. A treating facility adds them during your care.
      </p>
    );
  }

  return (
    <ul className="mt-2 divide-y divide-border">
      {entries.map((entry) => (
        <li key={entry.id} className="py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-muted px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-muted-foreground">
              {KIND_LABELS[entry.kind] ?? entry.kind}
            </span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-muted-foreground">
              {STATUS_LABELS[entry.status] ?? entry.status}
            </span>
          </div>
          <p className="mt-1.5 text-sm font-semibold">{entry.title}</p>
          {entry.value ? (
            <p className="text-sm">
              {entry.value}
              {entry.unit ? ` ${entry.unit}` : ""}
            </p>
          ) : null}
          {entry.detail ? (
            <p className="mt-1 text-[0.8rem] leading-relaxed text-muted-foreground">{entry.detail}</p>
          ) : null}
          <p className="mt-1.5 text-[0.68rem] text-muted-foreground">
            {entry.facilityName || "—"}
            {entry.authorName ? ` · ${entry.authorName}` : ""}
            {entry.effectiveDate ? ` · ${formatDateTime(entry.effectiveDate)}` : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}