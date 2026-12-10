import { PenLine, ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import { KIND_LABELS, STATUS_LABELS, STATUS_STYLES } from "@/lib/clinical-labels";
import { cn } from "@/lib/utils";

// One clinical fact, with its provenance: who wrote it, where, in what role,
// and whether it has been signed. Source facility and author are never hidden.
export default function ClinicalEntryCard({ entry, canValidate, onValidate, onAmend, busy }) {
  const { t } = useI18n();
  const signed = entry.status === "verified";
  const canSign = !signed && (canValidate ?? []).includes(entry.kind);

  return (
    <article className="rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-muted px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-muted-foreground">
              {KIND_LABELS[entry.kind] ?? entry.kind}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide ${
                STATUS_STYLES[entry.status] ?? STATUS_STYLES.draft
              }`}
            >
              {STATUS_LABELS[entry.status] ?? entry.status}
            </span>
            {entry.source === "external_report" ? (
              <span className="rounded-full bg-secondary/30 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide">
                External report
              </span>
            ) : null}
          </div>
          <h3 className="mt-1.5 font-heading text-[0.98rem] font-semibold leading-snug">
            {entry.title}
          </h3>
        </div>
        <time className="shrink-0 text-[0.7rem] text-muted-foreground">
          {formatDateTime(entry.effectiveDate || entry.createdAt)}
        </time>
      </div>

      {(entry.value || entry.detail) && (
        <div className="mt-2 space-y-1">
          {entry.value ? (
            <p className="text-sm font-semibold">
              {entry.value}
              {entry.unit ? <span className="ml-1 text-xs font-normal text-muted-foreground">{entry.unit}</span> : null}
            </p>
          ) : null}
          {entry.detail ? (
            <p className="whitespace-pre-line text-[0.82rem] leading-relaxed text-muted-foreground">
              {entry.detail}
            </p>
          ) : null}
        </div>
      )}

      <p className="mt-2.5 border-t border-border pt-2 text-[0.7rem] leading-relaxed text-muted-foreground">
        {entry.facilityName || "—"}
        {entry.authorName ? ` · ${entry.authorName}` : ""}
        {entry.authorRole ? ` (${t(`role.${entry.authorRole}`)})` : ""}
        {entry.verifiedBy ? ` · ${entry.verifiedBy}` : ""}
        {entry.supersedesId ? " · Corrects an earlier entry" : ""}
      </p>

      {(canSign || onAmend) && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {canSign ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onValidate?.(entry)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border border-success/40 px-3 py-1.5 text-[0.7rem] font-semibold text-success transition-colors hover:bg-success/10",
                busy && "opacity-50"
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Sign and verify
            </button>
          ) : null}
          {onAmend && entry.status !== "amended" ? (
            <button
              type="button"
              onClick={() => onAmend(entry)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[0.7rem] font-semibold transition-colors hover:bg-muted"
            >
              <PenLine className="h-3.5 w-3.5" />
              Correct
            </button>
          ) : null}
        </div>
      )}
    </article>
  );
}