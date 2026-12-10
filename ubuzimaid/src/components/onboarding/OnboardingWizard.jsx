import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { createMyCardQr, createMyHealthProfile, updateMyHealthProfile } from "@/lib/server-fns";
import { validateContacts } from "@/lib/profile-validation";
import QrCode from "@/components/health/QrCode";

const BLOOD_GROUPS = ["unknown", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const ALLERGY_STATUS = ["unknown", "none_known", "known"];
const TITLES = ["Your identity", "Emergency contacts", "Health summary", "Consent"];
const HINTS = [
  "As they appear on your ID. This is what a clinician sees first.",
  "Three different people we can call, each with a different mobile number on your card.",
  "Only the emergency essentials. Keep it short and clear.",
  "You decide what is shared."
];

const inputClass =
  "w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </span>
      {children}
      {error ? <span className="mt-1 block text-[0.68rem] text-destructive">{error}</span> : null}
    </label>
  );
}

export default function OnboardingWizard({ profile: existing }) {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [savedProfile, setSavedProfile] = useState(existing ?? null);
  const [scanUrl, setScanUrl] = useState("");
  const [form, setForm] = useState({
    full_name: existing?.full_name ?? "",
    date_of_birth: existing?.date_of_birth ?? "",
    sex: existing?.sex ?? "",
    phone: existing?.phone ?? "",
    district: existing?.district ?? "",
    sector: existing?.sector ?? "",
    blood_group: existing?.blood_group ?? "unknown",
    allergies_status: existing?.allergies_status ?? "unknown",
    allergies: existing?.allergies ?? "",
    conditions: existing?.conditions ?? "",
    medications: existing?.medications ?? "",
    emergency_contacts:
      Array.isArray(existing?.emergency_contacts) && existing.emergency_contacts.length === 3
        ? existing.emergency_contacts
        : [
            { name: "", relationship: "", phone: "" },
            { name: "", relationship: "", phone: "" },
            { name: "", relationship: "", phone: "" }
          ],
    consent: existing ? Boolean(existing.public_emergency_enabled) : true
  });

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const updateContact = (index, key, value) =>
    setForm((current) => ({
      ...current,
      emergency_contacts: current.emergency_contacts.map((item, i) =>
        i === index ? { ...item, [key]: value } : item
      )
    }));

  const checkStep = () => {
    const next = {};
    if (step === 0) {
      if (form.full_name.trim().length < 2) next.full_name = "Enter your full name.";
      if (!form.date_of_birth) next.date_of_birth = "Enter your date of birth.";
      if (!form.phone.trim()) next.phone = "Enter a mobile number.";
      if (!form.district.trim()) next.district = "Enter your district.";
    }
    if (step === 1) Object.assign(next, validateContacts(form.emergency_contacts).errors);
    if (step === 2 && form.allergies_status === "known" && !form.allergies.trim()) {
      next.allergies = "List the allergies, or choose another allergy status.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goNext = () => {
    if (!checkStep()) return;
    setErrors({});
    setStep((current) => Math.min(current + 1, 3));
  };

  const save = async () => {
    setBusy(true);
    try {
      const payload = {
        full_name: form.full_name.trim(),
        date_of_birth: form.date_of_birth,
        phone: form.phone,
        district: form.district,
        sector: form.sector,
        blood_group: form.blood_group,
        allergies_status: form.allergies_status,
        allergies: form.allergies,
        conditions: form.conditions,
        medications: form.medications,
        emergency_contacts: form.emergency_contacts,
        consent: form.consent,
        ...(form.sex ? { sex: form.sex } : {})
      };

      const result = existing
        ? await updateMyHealthProfile({ data: payload })
        : await createMyHealthProfile({ data: payload });

      if (result.status !== "ok" && result.status !== "exists") {
        toast.error("Your profile could not be saved.");
        return;
      }

      setSavedProfile(result.profile ?? existing);
      const qr = await createMyCardQr();
      if (qr.status === "ok") setScanUrl(`${window.location.origin}/e/${qr.token}`);
      setStep(4);
    } catch (error) {
      toast.error(error?.message || "Your profile could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  if (step === 4) {
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-success/10 text-success">
          <Check className="h-6 w-6" />
        </span>
        <h1 className="font-heading text-2xl tracking-tight">Your Ubuzima ID is ready</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Show this code to a clinician, or let them scan it in an emergency. It opens only the
          summary you chose to share.
        </p>
        <div className="mx-auto w-fit rounded-2xl border border-border bg-card p-4">
          {scanUrl ? (
            <QrCode value={scanUrl} size={200} />
          ) : (
            <p className="py-10 text-xs text-muted-foreground">Preparing your code…</p>
          )}
          <p className="mt-2 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted-foreground">
            {savedProfile?.health_id}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Link
            to="/dashboard"
            className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
          >
            Go to my dashboard
          </Link>
          <Link to="/record" className="rounded-full border border-border px-5 py-3 text-sm font-semibold">
            Review my health record
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-4 flex items-center gap-1.5">
        {[0, 1, 2, 3].map((index) => (
          <span key={index} className={`h-1.5 flex-1 rounded-full ${index <= step ? "bg-primary" : "bg-muted"}`} />
        ))}
      </div>

      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-primary">
        Step {step + 1} of 4
      </p>
      <h1 className="mt-1 font-heading text-2xl tracking-tight">{TITLES[step]}</h1>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{HINTS[step]}</p>

      <div className="mt-5 space-y-3">
        {step === 0 ? (
          <>
            <Field label="Full name" error={errors.full_name}>
              <input
                value={form.full_name}
                onChange={(event) => update("full_name", event.target.value)}
                className={inputClass}
                autoComplete="name"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date of birth" error={errors.date_of_birth}>
                <input
                  type="date"
                  value={form.date_of_birth}
                  onChange={(event) => update("date_of_birth", event.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Sex">
                <select value={form.sex} onChange={(event) => update("sex", event.target.value)} className={inputClass}>
                  <option value="">Not stated</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </Field>
            </div>
            <Field label="Phone number" error={errors.phone}>
              <input
                type="tel"
                inputMode="tel"
                value={form.phone}
                onChange={(event) => update("phone", event.target.value)}
                className={inputClass}
                placeholder="0788123456"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="District" error={errors.district}>
                <input value={form.district} onChange={(event) => update("district", event.target.value)} className={inputClass} />
              </Field>
              <Field label="Sector">
                <input value={form.sector} onChange={(event) => update("sector", event.target.value)} className={inputClass} />
              </Field>
            </div>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <p className="rounded-xl bg-muted/60 px-3 py-2 text-[0.72rem] leading-relaxed text-muted-foreground">
              Three different numbers for this profile. The same number can still be used by someone
              else's profile.
            </p>
            {form.emergency_contacts.map((contact, index) => (
              <div key={index} className="rounded-2xl border border-border bg-card p-3">
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Contact {index + 1}
                </p>
                <div className="mt-2 space-y-2">
                  <Field label="Name" error={errors[`contacts.${index}.name`]}>
                    <input
                      value={contact.name}
                      onChange={(event) => updateContact(index, "name", event.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Relationship" error={errors[`contacts.${index}.relationship`]}>
                      <input
                        value={contact.relationship}
                        onChange={(event) => updateContact(index, "relationship", event.target.value)}
                        className={inputClass}
                        placeholder="Sister"
                      />
                    </Field>
                    <Field label="Phone" error={errors[`contacts.${index}.phone`]}>
                      <input
                        type="tel"
                        inputMode="tel"
                        value={contact.phone}
                        onChange={(event) => updateContact(index, "phone", event.target.value)}
                        className={inputClass}
                        placeholder="0788123456"
                      />
                    </Field>
                  </div>
                </div>
              </div>
            ))}
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Blood group">
                <select value={form.blood_group} onChange={(event) => update("blood_group", event.target.value)} className={inputClass}>
                  {BLOOD_GROUPS.map((group) => (
                    <option key={group} value={group}>
                      {group === "unknown" ? "Not known" : group}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Allergies">
                <select
                  value={form.allergies_status}
                  onChange={(event) => update("allergies_status", event.target.value)}
                  className={inputClass}
                >
                  {ALLERGY_STATUS.map((status) => (
                    <option key={status} value={status}>
                      {status === "unknown" ? "Not known" : status === "none_known" ? "None known" : "Known allergies"}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            {form.allergies_status === "known" ? (
              <Field label="Which allergies" error={errors.allergies}>
                <input
                  value={form.allergies}
                  onChange={(event) => update("allergies", event.target.value)}
                  className={inputClass}
                  placeholder="penicillin, peanuts"
                />
              </Field>
            ) : null}
            <Field label="Important conditions">
              <input
                value={form.conditions}
                onChange={(event) => update("conditions", event.target.value)}
                className={inputClass}
                placeholder="asthma, diabetes"
              />
            </Field>
            <Field label="Current medicines">
              <textarea
                rows={2}
                value={form.medications}
                onChange={(event) => update("medications", event.target.value)}
                className={inputClass}
                placeholder="salbutamol"
              />
            </Field>
            <p className="text-[0.7rem] leading-relaxed text-muted-foreground">
              Everything you enter is self-reported. A health facility can check it against your paper
              summary and mark it verified.
            </p>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <label className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4">
              <input
                type="checkbox"
                checked={form.consent}
                onChange={(event) => update("consent", event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-primary"
              />
              <span className="text-[0.8rem] leading-relaxed">
                I agree that my emergency summary (name, blood group, allergies, important
                conditions, medicines and the three contacts above) may be shown to anyone who scans
                my Ubuzima card.
              </span>
            </label>
            <p className="rounded-2xl bg-muted/60 p-4 text-[0.72rem] leading-relaxed text-muted-foreground">
              Date of birth, address and notes are never shown on the public scan page. Approved
              clinicians can open your clinical record for care, every access is logged, and you can
              stop sharing at any time from your record page.
            </p>
          </>
        ) : null}
      </div>

      <div className="sticky bottom-16 mt-5 flex gap-2 rounded-2xl border border-border bg-card/95 p-2 backdrop-blur lg:bottom-4">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => setStep((current) => current - 1)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-sm font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        ) : null}
        {step < 3 ? (
          <button
            type="button"
            onClick={goNext}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            {busy ? "Saving…" : "Save and create my QR card"}
          </button>
        )}
      </div>
    </div>
  );
}