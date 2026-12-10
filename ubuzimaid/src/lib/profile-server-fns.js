import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { db } from "@/lib/supabase.server";
import { normalizeNationalId, validateProfile } from "@/lib/profile-validation";
import { isNationalAdmin } from "@/lib/super-admin";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function block(length) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join("");
}

function makeHealthId() {
  return `UBZ-RW-${block(4)}-${block(4)}`;
}

function toTextArray(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value ?? "")
    .split(/[,;]/)
    .flatMap((part) => part.split(String.fromCharCode(10)))
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeProfile(profile) {
  if (!profile) return null;
  return {
    ...profile,
    allergies: Array.isArray(profile.allergies) ? profile.allergies.join(", ") : String(profile.allergies ?? ""),
    conditions: Array.isArray(profile.conditions) ? profile.conditions.join(", ") : String(profile.conditions ?? ""),
    medications: Array.isArray(profile.medications) ? profile.medications.join(", ") : String(profile.medications ?? "")
  };
}

async function userUuid(userId) {
  const data = new TextEncoder().encode(`ubuzima-id:${userId}`);
  const digest = await crypto.subtle.digest("SHA-1", data);
  const bytes = new Uint8Array(digest).slice(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const contactSchema = z.object({
  name: z.string().max(120).optional().default(""),
  relationship: z.string().max(60).optional().default(""),
  phone: z.string().max(30).optional().default("")
});

const addressSchema = {
  province_id: z.string().max(10).optional().default(""),
  district_id: z.string().max(10).optional().default(""),
  sector_id: z.string().max(12).optional().default(""),
  cell_id: z.string().max(14).optional().default(""),
  village_id: z.string().max(16).optional().default("")
};

const profileInput = z.object({
  full_name: z.string().min(2).max(120),
  date_of_birth: z.string().max(30).optional().default(""),
  sex: z.enum(["female", "male", "other"]).nullable().optional(),
  phone: z.string().max(30).optional().default(""),
  national_id: z.string().max(30).optional().default(""),
  blood_group: z.string().max(10).optional().default("unknown"),
  allergies_status: z.enum(["unknown", "none_known", "known"]).optional().default("unknown"),
  allergies: z.string().max(600).optional().default(""),
  conditions: z.string().max(600).optional().default(""),
  medications: z.string().max(600).optional().default(""),
  emergency_contacts: z.array(contactSchema).max(6).optional().default([]),
  share_location: z.boolean().optional().default(false),
  alerts_enabled: z.boolean().optional().default(false),
  consent: z.boolean().optional().default(false),
  ...addressSchema
});

async function myProfile(userId) {
  const rows = await db.select("health_profiles", {
    owner_id: `eq.${await userUuid(userId)}`,
    order: "created_at.desc",
    limit: 1
  });
  return normalizeProfile(rows[0] ?? null);
}

async function logEvent(entry) {
  try {
    await db.insert("access_logs", entry);
  } catch {
    // A failed audit insert must not hide a successful profile save.
  }
}

// The browser sends administrative codes only. Names are read back from the
// national dataset so a tampered label can never reach the database.
async function resolveAddress(data) {
  if (!data.province_id || !data.district_id || !data.sector_id || !data.cell_id || !data.village_id) {
    return null;
  }
  const [province] = await db.select("rw_provinces", { id: `eq.${data.province_id}`, limit: 1 });
  if (!province) return null;
  const [district] = await db.select("rw_districts", {
    id: `eq.${data.district_id}`,
    province_id: `eq.${province.id}`,
    limit: 1
  });
  if (!district) return null;
  const [sector] = await db.select("rw_sectors", {
    id: `eq.${data.sector_id}`,
    district_id: `eq.${district.id}`,
    limit: 1
  });
  if (!sector) return null;
  const [cell] = await db.select("rw_cells", {
    id: `eq.${data.cell_id}`,
    sector_id: `eq.${sector.id}`,
    limit: 1
  });
  if (!cell) return null;
  const [village] = await db.select("rw_villages", {
    id: `eq.${data.village_id}`,
    cell_id: `eq.${cell.id}`,
    limit: 1
  });
  if (!village) return null;

  return {
    province_id: province.id,
    province_name: province.name,
    district_id: district.id,
    district_name: district.name,
    sector_id: sector.id,
    sector_name: sector.name,
    cell_id: cell.id,
    cell_name: cell.name,
    village_id: village.id,
    village_name: village.name
  };
}

async function prepare(data) {
  const check = validateProfile(data);
  if (!check.ok) return { errors: check.errors };
  const address = await resolveAddress(data);
  if (!address) {
    return { errors: { address: "Choose your province, district, sector, cell and village from the list." } };
  }
  const adult = check.age !== null && check.age >= 18;
  return {
    contacts: check.contacts,
    address,
    nationalId: adult ? normalizeNationalId(data.national_id) : ""
  };
}

export const createMyHealthProfileSafe = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(profileInput)
  .handler(async ({ data, context }) => {
    const existing = await myProfile(context.user.id);
    if (existing) return { status: "exists", profile: existing };

    const prepared = await prepare(data);
    if (prepared.errors) return { status: "invalid", errors: prepared.errors };

    let healthId = makeHealthId();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const clash = await db.select("health_profiles", {
        health_id: `eq.${healthId}`,
        select: "id",
        limit: 1
      });
      if (clash.length === 0) break;
      healthId = makeHealthId();
    }

    const ownerId = await userUuid(context.user.id);
    const [profile] = await db.insert("health_profiles", {
      owner_id: ownerId,
      health_id: healthId,
      full_name: data.full_name.trim(),
      date_of_birth: data.date_of_birth,
      sex: data.sex || null,
      phone: data.phone,
      national_id: prepared.nationalId,
      ...prepared.address,
      district: prepared.address.district_name,
      sector: prepared.address.sector_name,
      blood_group: data.blood_group,
      allergies_status: data.allergies_status,
      allergies: toTextArray(data.allergies),
      conditions: toTextArray(data.conditions),
      medications: toTextArray(data.medications),
      emergency_contacts: prepared.contacts,
      contacts_verified: false,
      share_location: Boolean(data.share_location),
      alerts_enabled: Boolean(data.alerts_enabled),
      public_emergency_enabled: Boolean(data.consent),
      verified: false,
      verified_by: "",
      blood_group_verified: false,
      allergies_verified: false
    });

    await logEvent({
      profile_id: profile.id,
      actor_user_id: ownerId,
      action: "update",
      purpose: "other",
      reason: "Profile created by the patient"
    });

    return { status: "ok", profile: normalizeProfile(profile) };
  });

export const updateMyHealthProfileSafe = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(profileInput)
  .handler(async ({ data, context }) => {
    const current = await myProfile(context.user.id);
    if (!current) return { status: "not_found" };

    const prepared = await prepare(data);
    if (prepared.errors) return { status: "invalid", errors: prepared.errors };

    const patch = {
      full_name: data.full_name.trim(),
      date_of_birth: data.date_of_birth,
      sex: data.sex || null,
      phone: data.phone,
      national_id: prepared.nationalId,
      ...prepared.address,
      district: prepared.address.district_name,
      sector: prepared.address.sector_name,
      blood_group: data.blood_group,
      allergies_status: data.allergies_status,
      allergies: toTextArray(data.allergies),
      conditions: toTextArray(data.conditions),
      medications: toTextArray(data.medications),
      emergency_contacts: prepared.contacts,
      share_location: Boolean(data.share_location),
      alerts_enabled: Boolean(data.alerts_enabled),
      public_emergency_enabled: Boolean(data.consent),
      updated_at: new Date().toISOString()
    };

    const clinicalChanged = ["blood_group", "allergies_status", "allergies", "conditions", "medications"].some(
      (field) => String(current[field] ?? "") !== String(data[field] ?? "")
    );
    if (clinicalChanged) {
      patch.verified = false;
      patch.verified_by = "";
      patch.blood_group_verified = false;
      patch.allergies_verified = false;
    }

    const [profile] = await db.update("health_profiles", { id: `eq.${current.id}` }, patch);
    await logEvent({
      profile_id: current.id,
      actor_user_id: await userUuid(context.user.id),
      action: "update",
      purpose: "other",
      reason: clinicalChanged
        ? "Emergency details changed by the patient; facility verification cleared"
        : "Profile details updated by the patient"
    });

    return { status: "ok", profile: normalizeProfile(profile) };
  });

async function facilityName(facilityId) {
  if (!facilityId) return "";
  const rows = await db.select("facilities", { id: `eq.${facilityId}`, select: "name", limit: 1 });
  return rows[0]?.name ?? "";
}

async function approvedClinician(user) {
  if (isNationalAdmin(user)) return { admin: true };
  const rows = await db.select("clinician_access", {
    user_id: `eq.${await userUuid(user.id)}`,
    limit: 1
  });
  const record = rows[0];
  return record?.status === "approved" ? record : null;
}

export const verifyProfileFieldsSafe = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    profile_id: z.string().uuid(),
    blood_group: z.string().max(10).optional(),
    allergies_status: z.enum(["unknown", "none_known", "known"]).optional(),
    allergies: z.string().max(600).optional(),
    conditions: z.string().max(600).optional(),
    medications: z.string().max(600).optional()
  }))
  .handler(async ({ data, context }) => {
    const clinician = await approvedClinician(context.user);
    if (!clinician) return { status: "not_authorized" };

    const rows = await db.select("health_profiles", { id: `eq.${data.profile_id}`, limit: 1 });
    if (rows.length === 0) return { status: "not_found" };

    const patch = {
      verified: true,
      verified_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      verified_by: clinician.admin ? "Administration" : await facilityName(clinician.facility_id)
    };
    if (data.blood_group !== undefined) {
      patch.blood_group = data.blood_group;
      patch.blood_group_verified = true;
    }
    if (data.allergies_status !== undefined) {
      patch.allergies_status = data.allergies_status;
      patch.allergies_verified = true;
    }
    if (data.allergies !== undefined) patch.allergies = toTextArray(data.allergies);
    if (data.conditions !== undefined) patch.conditions = toTextArray(data.conditions);
    if (data.medications !== undefined) patch.medications = toTextArray(data.medications);

    const [profile] = await db.update("health_profiles", { id: `eq.${data.profile_id}` }, patch);
    await logEvent({
      profile_id: data.profile_id,
      actor_user_id: await userUuid(context.user.id),
      facility_id: clinician.admin ? null : clinician.facility_id,
      action: "verify",
      purpose: "verification",
      reason: "Emergency summary checked against the patient's paper summary"
    });

    return { status: "ok", profile: normalizeProfile(profile) };
  });

/* ------------------------------------------------------- address lookup */

export const listProvinces = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async () => db.select("rw_provinces", { order: "name.asc", limit: 10 }));

export const listDistricts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ province_id: z.string().max(10) }))
  .handler(async ({ data }) =>
    db.select("rw_districts", { province_id: `eq.${data.province_id}`, order: "name.asc", limit: 60 })
  );

export const listSectors = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ district_id: z.string().max(10) }))
  .handler(async ({ data }) =>
    db.select("rw_sectors", { district_id: `eq.${data.district_id}`, order: "name.asc", limit: 80 })
  );

export const listCells = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ sector_id: z.string().max(12) }))
  .handler(async ({ data }) =>
    db.select("rw_cells", { sector_id: `eq.${data.sector_id}`, order: "name.asc", limit: 120 })
  );

export const listVillages = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ cell_id: z.string().max(14) }))
  .handler(async ({ data }) =>
    db.select("rw_villages", { cell_id: `eq.${data.cell_id}`, order: "name.asc", limit: 120 })
  );