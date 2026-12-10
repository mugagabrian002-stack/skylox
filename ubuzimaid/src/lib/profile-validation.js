// Profile rules shared by the browser form and the server, so a number the form
// accepts is a number the database accepts. No secrets here: safe to import in
// both places.

export const CONTACT_COUNT = 3;

// Rwandan mobile numbers: +250 followed by 72, 73, 78 or 79 and 7 digits.
const RW_MOBILE = /^\+2507[2389]\d{7}$/;

export function normalizeRwPhone(value) {
  const raw = String(value ?? "").replace(/[\s\-().]/g, "");
  if (!raw) return "";
  if (raw.startsWith("+250")) return raw;
  if (raw.startsWith("250")) return `+${raw}`;
  if (raw.startsWith("07")) return `+250${raw.slice(1)}`;
  if (/^7[2389]\d{7}$/.test(raw)) return `+250${raw}`;
  return raw;
}

export function isValidRwPhone(value) {
  return RW_MOBILE.test(normalizeRwPhone(value));
}

// How a number is shown to a reader: +250 788 123 456. Anything that is not a
// Rwandan mobile number is shown exactly as the patient entered it.
export function formatRwPhone(value) {
  const normalized = normalizeRwPhone(value);
  const match = /^\+250(7[2389]\d{7})$/.exec(normalized);
  if (!match) return String(value ?? "").trim();
  const digits = match[1];
  return `+250 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

// The value that goes into a tel: link. Accepts 078..., 25078... and +25078...
export function phoneHref(value) {
  const digits = normalizeRwPhone(value).replace(/[^\d+]/g, "");
  return digits.replace(/\D/g, "").length >= 7 ? digits : "";
}

// Age in whole years, worked out in UTC so a birthday is not off by one day.
export function ageFromDob(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ""));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const today = new Date();
  const now = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const born = Date.UTC(year, month - 1, day);
  if (!Number.isFinite(born) || born > now) return null;
  const passed =
    today.getUTCMonth() + 1 > month ||
    (today.getUTCMonth() + 1 === month && today.getUTCDate() >= day);
  return today.getUTCFullYear() - year - (passed ? 0 : 1);
}

export function isAdult(value) {
  const age = ageFromDob(value);
  return age !== null && age >= 18;
}

export function normalizeNationalId(value) {
  return String(value ?? "").replace(/[\s-]/g, "").toUpperCase();
}

// Rwanda's national ID is 16 digits. This only checks the shape: the app cannot
// confirm that the number belongs to the person, so it stays "not verified".
export function isValidNationalId(value) {
  const id = normalizeNationalId(value);
  return id === "" || /^\d{16}$/.test(id);
}

export function validateContacts(contacts) {
  const list = Array.isArray(contacts) ? contacts : [];
  const errors = {};
  const normalized = [];
  const seen = new Map();

  if (list.length !== CONTACT_COUNT) {
    errors.contacts = `Add exactly ${CONTACT_COUNT} emergency contacts.`;
  }

  list.forEach((contact, index) => {
    const name = String(contact?.name ?? "").trim();
    const relationship = String(contact?.relationship ?? "").trim();
    const phone = normalizeRwPhone(contact?.phone);

    if (name.length < 2) errors[`contacts.${index}.name`] = "Enter the contact's name.";
    if (relationship.length < 2) errors[`contacts.${index}.relationship`] = "Enter how this person knows you.";
    if (!RW_MOBILE.test(phone)) {
      errors[`contacts.${index}.phone`] = "Use a Rwandan mobile number, for example 0788123456.";
    } else if (seen.has(phone)) {
      errors[`contacts.${index}.phone`] = "This number is already used by another contact.";
      const first = seen.get(phone);
      if (first !== undefined) {
        errors[`contacts.${first}.phone`] = "This number is already used by another contact.";
      }
    } else {
      seen.set(phone, index);
    }

    normalized.push({ name, relationship, phone, verified: false });
  });

  return { errors, contacts: normalized };
}

export function validateProfile(values) {
  const errors = {};
  const age = ageFromDob(values.date_of_birth);

  if (String(values.full_name ?? "").trim().length < 2) {
    errors.full_name = "Enter the full name as it appears on your ID.";
  }
  if (age === null) errors.date_of_birth = "Enter a valid date of birth.";
  if (!isValidRwPhone(values.phone)) {
    errors.phone = "Use a Rwandan mobile number, for example 0788123456.";
  }

  const contactCheck = validateContacts(values.emergency_contacts);
  Object.assign(errors, contactCheck.errors);

  if (age !== null && age >= 18 && !isValidNationalId(values.national_id)) {
    errors.national_id = "A national ID has 16 digits.";
  }

  if (!values.province_id || !values.district_id || !values.sector_id || !values.cell_id || !values.village_id) {
    errors.address = "Choose your province, district, sector, cell and village.";
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    contacts: contactCheck.contacts,
    age
  };
}