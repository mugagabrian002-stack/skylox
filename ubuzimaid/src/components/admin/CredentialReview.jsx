import { useEffect, useState } from "react";
import { listCredentials, reviewCredential } from "@/lib/credential-server-fns";
import { useI18n } from "@/lib/i18n";
import SectionCard from "@/components/ui-kit/SectionCard";
import SegmentedTabs from "@/components/ui-kit/SegmentedTabs";

const STATUS_STYLE = {
  pending: "bg-warning/15 text-foreground",
  verified: "bg-success/10 text-success",
  rejected: "bg-destructive/10 text-destructive",
  suspended: "bg-muted text-muted-foreground"
};

const inputClass =
  "w-full rounded-xl border border-input bg-card px-3 py-2 text-[0.8rem] outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";

// The licence queue. A facility can invite a worker, but the professional
// credential is verified here, by the national administrator, with the
// registration number and the regulator recorded.
export default function CredentialReview() {
  const { t } = useI18n();
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState("pending");
  const [busyId, setBusyId] = useState("");
  const [drafts, setDraft] = useState({});
  const [notice, setNotice] = useState("");

  const load = async () => {
    const result = await listCredentials();
    setRows(result.status === "ok" ? result.rows : []);
  };

  useEffect(() => {
    load();
  }, []);

  const setField = (id, key, value) =>
    setDraft((current) => ({ ...current, [id]: { ...(current[id] ?? {}), [key]: value } }));

  const decide = async (row, status) => {
    setBusyId(row.id);
    setNotice("");
    const fields = drafts[row.id] ?? {};
    try {
      const result = await reviewCredential({
        data: {
          id: row.id,
          status,
          registration_number: fields.registration_number ?? row.registrationNumber,
          issuing_authority: fields.issuing_authority ?? row.issuingAuthority,
          evidence_ref: fields.evidence_ref ?? row.evidenceRef
        }
      });
      if (result.status === "ok") {
        await load();
      } else if (result.status === "details_required") {
        setNotice("Enter the registration number and the issuing authority before verifying.");
      } else {
        setNotice("Could not save that decision.");
      }
    } finally {
      setBusyId("");
    }
  };

  const filtered = rows.filter((row) => (filter === "all" ? true : row.status === filter));
  const counts = (key) => rows.filter((row) => row.status === key).length;

  return (
    <SectionCard
      title="Professional verification"
      subtitle="Check the licence with the regulator before a clinician can open patient records."
      bodyClassName="space-y-3 p-4"
    >
      <SegmentedTabs
        value={filter}
        onChange={setFilter}
        items={[
          { key: "pending", label: "Pending", count: counts("pending") },
          { key: "verified", label: "Verified", count: counts("verified") },
          { key: "rejected", label: "Rejected", count: counts("rejected") },
          { key: "all", label: "All", count: rows.length }
        ]}
      />

      {notice ? (
        <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">{notice}</p>
      ) : null}

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          No credentials in this queue.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {filtered.map((row) => (
            <li key={row.id} className="rounded-2xl border border-border p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{row.fullName || row.email}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {t(`role.${row.roleTitle}`)} · {row.facilityName || "—"}
                  </p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-wide ${STATUS_STYLE[row.status]}`}>
                  {row.status}
                </span>
              </div>

              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-[0.6rem] font-semibold uppercase tracking-wide text-muted-foreground">Licence number</span>
                  <input
                    value={drafts[row.id]?.registration_number ?? row.registrationNumber}
                    onChange={(event) => setField(row.id, "registration_number", event.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[0.6rem] font-semibold uppercase tracking-wide text-muted-foreground">Issuing authority</span>
                  <input
                    value={drafts[row.id]?.issuing_authority ?? row.issuingAuthority}
                    onChange={(event) => setField(row.id, "issuing_authority", event.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[0.6rem] font-semibold uppercase tracking-wide text-muted-foreground">Evidence reference</span>
                  <input
                    value={drafts[row.id]?.evidence_ref ?? row.evidenceRef}
                    onChange={(event) => setField(row.id, "evidence_ref", event.target.value)}
                    className={inputClass}
                  />
                </label>
              </div>

              {notice ? <p className="mt-2 text-[0.7rem] text-destructive">{notice}</p> : null}

              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === row.id}
                  onClick={() => decide(row, "verified")}
                  className="rounded-full bg-primary px-3.5 py-1.5 text-[0.7rem] font-semibold text-primary-foreground disabled:opacity-50"
                >
                  Verify licence
                </button>
                <button
                  type="button"
                  disabled={busyId === row.id}
                  onClick={() => decide(row, "rejected")}
                  className="rounded-full border border-border px-3.5 py-1.5 text-[0.7rem] font-semibold disabled:opacity-50"
                >
                  Reject
                </button>
                {row.status === "verified" ? (
                  <button
                    type="button"
                    disabled={busyId === row.id}
                    onClick={() => decide(row, "suspended")}
                    className="rounded-full border border-destructive/40 px-3.5 py-1.5 text-[0.7rem] font-semibold text-destructive disabled:opacity-50"
                  >
                    Suspend
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}