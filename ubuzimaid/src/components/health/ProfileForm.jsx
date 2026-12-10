import { useState } from "react";
import { AlertCircle, HeartPulse, Info, MapPin, Phone, ShieldCheck, UserRound } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import {
  CONTACT_COUNT,
  ageFromDob,
  isValidRwPhone,
  normalizeRwPhone,
  validateProfile
} from "@/lib/profile-validation";
import AddressFields from "@/components/health/AddressFields";

const BLOOD_GROUPS = ["unknown", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const ALLERGY_STATUS = ["unknown", "none_known", "known"];

const emptyContact = () => ({ name: "", relationship: "", phone: "" });

const defaults = {
  full_name: "",
  date_of_birth: "",
  sex: "",
  phone: "",
  national_id: "",
  blood_group: "unknown",
  allergies_status: "unknown",
  allergies: "",
  conditions: "",
  medications: "",
  share_location: false,
  alerts_enabled: false,
  consent: false,
  province_id: "",
  province_name: "",
  district_id: "",
  district_name: "",
  sector_id: "",
  sector_name: "",
  cell_id: "",
  cell_name: "",
  village_id: "",
  village_name: ""
};

const inputClass =
  "w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";
const labelClass =
  "mb-1.5 block text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground";

function Field({ label, hint, error, children }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
      {error ? (
        <span className="mt-1 flex items-start gap-1 text-[0.7rem] font-medium text-destructive">
          <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
          {error}
        </span>
      ) : hint ? (
        <span className="mt-1 block text-[0.7rem] leading-relaxed text-muted-foreground">{hint}</span>
      ) : null}
    </label>
  );
}

export default function ProfileForm({ initial, saving, onSubmit }) {
  const { t } = useI18n();
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState(() => {
    const contacts = Array.isArray(initial?.emergency_contacts)
      ? initial.emergency_contacts.slice(0, CONTACT_COUNT).map((contact) => ({
          name: contact?.name ?? "",
          relationship: contact?.relationship ?? "",
          phone: contact?.phone ?? ""
        }))
      : [];
    while (contacts.length < CONTACT_COUNT) contacts.push(emptyContact());

    return {
      ...defaults,
      ...(initial ?? {}),
      sex: initial?.sex ?? "",
      allergies_status: initial?.allergies_status ?? "unknown",
      blood_group: initial?.blood_group ?? "unknown",
      national_id: initial?.national_id ?? "",
      share_location: Boolean(initial?.share_location),
      alerts_enabled: Boolean(initial?.alerts_enabled),
      consent: Boolean(initial?.public_emergency_enabled),
      emergency_contacts: contacts
    };
  });

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const updateContact = (index, key, value) => {
    const contacts = form.emergency_contacts.map((contact, i) =>
      i === index ? { ...contact, [key]: value } : contact
    );
    set("emergency_contacts", contacts);
  };

  const age = ageFromDob(form.date_of_birth);
  const adult = age !== null && age >= 18;

  // Public emergency sharing stays locked until three distinct Rwandan mobile
  // numbers are entered, so a scanned card never shows an incomplete contact list.
  const contactNumbers = form.emergency_contacts.map((contact) => normalizeRwPhone(contact.phone));
  const contactsReady =
    contactNumbers.length === CONTACT_COUNT &&
    contactNumbers.every((phone) => isValidRwPhone(phone)) &&
    new Set(contactNumbers).size === contactNumbers.length;

  const submit = (event) => {
    event.preventDefault();
    const check = validateProfile(form);
    setErrors(check.errors);
    if (!check.ok) return;

    const { consent, ...rest } = form;
    onSubmit({
      ...rest,
      sex: form.sex || null,
      phone: normalizeRwPhone(form.phone),
      national_id: adult ? form.national_id : "",
      emergency_contacts: check.contacts,
      consent
    });
  };

  const errorCount = Object.keys(errors).length;

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="flex items-start gap-2 rounded-2xl border border-border bg-muted/40 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p>{t("profile.selfReported")}</p>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-heading text-base font-semibold tracking-tight">
          <UserRound className="h-4 w-4 text-primary" />
          {t("profile.identity")}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label={t("field.fullName")} error={errors.full_name}>
            <input
              required
              value={form.full_name}
              onChange={(event) => set("full_name", event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label={t("field.dob")} error={errors.date_of_birth}>
            <input
              type="date"
              required
              value={form.date_of_birth ?? ""}
              onChange={(event) => set("date_of_birth", event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label={`${t("field.sex")} · ${t("common.optional")}`}>
            <select
              value={form.sex ?? ""}
              onChange={(event) => set("sex", event.target.value)}
              className={inputClass}
            >
              <option value="">{t("field.preferNot")}</option>
              <option value="female">{t("sex.female")}</option>
              <option value="male">{t("sex.male")}</option>
              <option value="other">{t("sex.other")}</option>
            </select>
          </Field>
          <Field label={t("field.phone")} error={errors.phone}>
            <input
              value={form.phone ?? ""}
              onChange={(event) => set("phone", event.target.value)}
              placeholder="0788123456"
              className={inputClass}
            />
          </Field>
          {adult ? (
            <Field
              label={`${t("field.nationalId")} · ${t("common.optional")}`}
              hint={t("profile.nidHint")}
              error={errors.national_id}
            >
              <input
                value={form.national_id ?? ""}
                onChange={(event) => set("national_id", event.target.value)}
                inputMode="numeric"
                className={inputClass}
              />
            </Field>
          ) : form.date_of_birth ? (
            <div className="sm:col-span-2">
              <p className="rounded-xl bg-muted/60 px-3 py-2 text-[0.7rem] leading-relaxed text-muted-foreground">
                {t("profile.nidMinor")}
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" />
          <h2 className="font-heading text-base font-semibold tracking-tight">{t("profile.address")}</h2>
        </div>
        <div className="mt-4">
          <AddressFields value={form} onChange={(patch) => setForm((current) => ({ ...current, ...patch }))} />
        </div>
        {errors.address && (
          <p className="mt-2 flex items-start gap-1 text-[0.7rem] font-medium text-destructive">
            <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
            {errors.address}
          </p>
        )}
        <label className="mt-4 flex items-start gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            checked={form.share_location}
            onChange={(event) => set("share_location", event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
          />
          <span>{t("profile.locationConsent")}</span>
        </label>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-heading text-base font-semibold tracking-tight">
          <HeartPulse className="h-4 w-4 text-primary" />
          {t("profile.medical")}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">{t("profile.emergencyOnly")}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label={t("field.bloodGroup")}>
            <select
              value={form.blood_group}
              onChange={(event) => set("blood_group", event.target.value)}
              className={inputClass}
            >
              {BLOOD_GROUPS.map((group) => (
                <option key={group} value={group}>
                  {group === "unknown" ? t("common.notSet") : group}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("field.allergiesStatus")}>
            <select
              value={form.allergies_status}
              onChange={(event) => set("allergies_status", event.target.value)}
              className={inputClass}
            >
              {ALLERGY_STATUS.map((status) => (
                <option key={status} value={status}>
                  {t(`allergy.${status}`)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("data.allergies")} hint={t("field.allergiesHint")}>
            <input
              value={form.allergies ?? ""}
              onChange={(event) => set("allergies", event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label={t("data.conditions")} hint={t("field.conditionsHint")}>
            <input
              value={form.conditions ?? ""}
              onChange={(event) => set("conditions", event.target.value)}
              className={inputClass}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label={t("data.meds")}>
              <textarea
                rows={2}
                value={form.medications ?? ""}
                onChange={(event) => set("medications", event.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
        </div>
        <label className="mt-4 flex items-start gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            checked={form.alerts_enabled}
            onChange={(event) => set("alerts_enabled", event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
          />
          <span>{t("profile.alertsConsent")}</span>
        </label>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-heading text-base font-semibold tracking-tight">
          <Phone className="h-4 w-4 text-primary" />
          {t("profile.contacts")}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t("profile.contactsRequired")}</p>

        <div className="mt-4 space-y-4">
          {form.emergency_contacts.map((contact, index) => (
            <div key={index} className="rounded-2xl border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {t("profile.contact")} {index + 1}
                </p>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("profile.notVerifiedShort")}
                </span>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <Field label={t("field.contactName")} error={errors[`contacts.${index}.name`]}>
                  <input
                    value={contact.name ?? ""}
                    onChange={(event) => updateContact(index, "name", event.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label={t("field.relationship")} error={errors[`contacts.${index}.relationship`]}>
                  <input
                    value={contact.relationship ?? ""}
                    onChange={(event) => updateContact(index, "relationship", event.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label={t("field.contactPhone")} error={errors[`contacts.${index}.phone`]}>
                  <input
                    value={contact.phone ?? ""}
                    onChange={(event) => updateContact(index, "phone", event.target.value)}
                    placeholder="0788123456"
                    inputMode="tel"
                    className={inputClass}
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>

        {errors.contacts && (
          <p className="mt-3 flex items-start gap-1 text-[0.7rem] font-medium text-destructive">
            <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
            {errors.contacts}
          </p>
        )}
        <p className="mt-3 flex items-start gap-2 text-[0.7rem] leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          {t("profile.contactNote")}
        </p>
      </section>

      <section className="rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-heading text-base font-semibold tracking-tight">
          <ShieldCheck className="h-4 w-4 text-primary" />
          {t("profile.consent")}
        </h2>
        <label
          className={`mt-3 flex items-start gap-3 text-sm leading-relaxed ${
            contactsReady ? "" : "opacity-60"
          }`}
        >
          <input
            type="checkbox"
            checked={form.consent}
            disabled={!contactsReady}
            onChange={(event) => set("consent", event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
          />
          <span>{t("profile.consentText")}</span>
        </label>
        {!contactsReady && (
          <p className="mt-3 flex items-start gap-1.5 text-[0.7rem] font-medium text-destructive">
            <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
            {t("profile.contactsRequired")}
          </p>
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{t("profile.consentNote")}</p>
      </section>

      {errorCount > 0 && (
        <p className="flex items-center gap-2 rounded-xl bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {t("profile.fixErrors")}
        </p>
      )}

      <button
        type="submit"
        disabled={saving || !form.consent || !contactsReady}
        className="inline-flex w-full items-center justify-center rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50 sm:w-auto"
      >
        {saving ? t("common.saving") : t("common.save")}
      </button>
    </form>
  );
}