import { useEffect, useState } from "react";
import { toast } from "sonner";
import { amendClinicalEntry, createClinicalEntry } from "@/lib/clinical-server-fns";
import { KIND_LABELS } from "@/lib/clinical-labels";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const inputClass =
  "w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";
const labelClass =
  "mb-1.5 block text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground";

export default function ClinicalEntryForm({ open, onOpenChange, profileId, canCreate = [], amendTarget, onSaved }) {
  const [kind, setKind] = useState(canCreate[0] ?? "note");
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [value, setValue] = useState("");
  const [unit, setUnit] = useState("");
  const [severity, setSeverity] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (amendTarget) {
      setKind(amendTarget.kind);
      setTitle(amendTarget.title);
      setDetail(amendTarget.detail ?? "");
      setValue(amendTarget.value ?? "");
      setUnit(amendTarget.unit ?? "");
      setSeverity(amendTarget.severity ?? "");
    } else {
      setKind(canCreate[0] ?? "note");
      setTitle("");
      setDetail("");
      setValue("");
      setUnit("");
      setSeverity("");
      setEffectiveDate("");
    }
  }, [open, amendTarget]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = amendTarget
        ? await amendClinicalEntry({ data: { id: amendTarget.id, title, detail, value, unit } })
        : await createClinicalEntry({
            data: {
              profile_id: profileId,
              kind,
              title,
              detail,
              value,
              unit,
              ...(severity ? { severity } : {}),
              effective_date: effectiveDate
            }
          });

      if (result.status === "ok") {
        toast.success(amendTarget ? "Correction saved" : "Entry added to the record");
        onSaved?.(result.entry);
        onOpenChange(false);
      } else if (result.status === "not_permitted") {
        setError("Your role cannot record this type of entry.");
      } else if (result.status === "restricted") {
        setError("The patient restricted this record. Use emergency access with a reason.");
      } else {
        setError("Could not save this entry.");
      }
    } catch (err) {
      setError(err?.message || "Could not save this entry.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg tracking-tight">
            {amendTarget ? "Correct this entry" : "Add a clinical entry"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          {!amendTarget ? (
            <label className="block">
              <span className={labelClass}>Type</span>
              <select value={kind} onChange={(event) => setKind(event.target.value)} className={inputClass}>
                {canCreate.map((item) => (
                  <option key={item} value={item}>
                    {KIND_LABELS[item] ?? item}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label className="block">
            <span className={labelClass}>{kind === "condition" ? "Diagnosis" : "Title"}</span>
            <input
              required
              minLength={2}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className={inputClass}
              placeholder={kind === "lab_result" ? "Haemoglobin" : "Short, specific summary"}
            />
          </label>

          {kind === "allergy" || kind === "condition" ? (
            <label className="block">
              <span className={labelClass}>Severity</span>
              <select value={severity} onChange={(event) => setSeverity(event.target.value)} className={inputClass}>
                <option value="">Not stated</option>
                <option value="mild">Mild</option>
                <option value="moderate">Moderate</option>
                <option value="severe">Severe</option>
              </select>
            </label>
          ) : null}

          {kind === "observation" || kind === "lab_result" || amendTarget ? (
            <div className="grid grid-cols-[1.4fr_0.6fr] gap-2">
              <label className="block">
                <span className={labelClass}>Value</span>
                <input value={value} onChange={(event) => setValue(event.target.value)} className={inputClass} placeholder="12.4" />
              </label>
              <label className="block">
                <span className={labelClass}>Unit</span>
                <input value={unit} onChange={(event) => setUnit(event.target.value)} className={inputClass} placeholder="g/dL" />
              </label>
            </div>
          ) : null}

          <label className="block">
            <span className={labelClass}>Detail</span>
            <textarea
              rows={4}
              value={detail}
              onChange={(event) => setDetail(event.target.value)}
              className={inputClass}
              placeholder="What was found, given or planned"
            />
          </label>

          {!amendTarget ? (
            <label className="block">
              <span className={labelClass}>Clinical date</span>
              <input
                type="date"
                value={effectiveDate}
                onChange={(event) => setEffectiveDate(event.target.value)}
                className={inputClass}
              />
            </label>
          ) : (
            <p className="rounded-xl bg-muted/60 px-3 py-2 text-[0.72rem] leading-relaxed text-muted-foreground">
              The original entry stays in the record, marked amended. This correction is added as a new
              signed entry and both stay visible.
            </p>
          )}

          {error ? <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p> : null}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="flex-1 rounded-full border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || title.trim().length < 2}
              className="flex-1 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {busy ? "Saving…" : amendTarget ? "Save correction" : "Save entry"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}