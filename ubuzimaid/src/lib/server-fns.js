import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { isNationalAdmin } from "@/lib/super-admin";
import { db } from "@/lib/supabase.server";
import { buildEmergencyPayload } from "@/lib/emergency-summary";
import { userUuid } from "@/lib/user-uuid.server";
import { credentialGate } from "@/lib/credential-gate.server";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function block(length) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

function makeHealthId() {
  return `UBZ-RW-${block(4)}-${block(4)}`;
}

function toTextArray(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value ?? "")
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function fromTextArray(value) {
  return Array.isArray(value) ? value.join(", ") : String(value ?? "");
}

function normalizeProfile(profile) {
  if (!profile) return null;
  return {
    ...profile,
    allergies: fromTextArray(profile.allergies),
    conditions: fromTextArray(profile.conditions),
    medications: fromTextArray(profile.medications)
  };
}

function randomQrToken(bytes = 32) {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  let binary = "";
  for (const byte of data) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

const contactSchema = z.object({
  name: z.string().max(120).optional().default(""),
  relationship: z.string().max(60).optional().default(""),
  phone: z.string().max(30).optional().default("")
});

const profileInput = z.object({
  full_name: z.string().min(2).max(120),
  date_of_birth: z.string().max(30).optional().default(""),
  sex: z.enum(["female", "male", "other"]).nullable().optional(),
  phone: z.string().max(30).optional().default(""),
  district: z.string().max(60).optional().default(""),
  sector: z.string().max(60).optional().default(""),
  blood_group: z.string().max(10).optional().default("unknown"),
  allergies_status: z.enum(["unknown", "none_known", "known"]).optional().default("unknown"),
  allergies: z.string().max(600).optional().default(""),
  conditions: z.string().max(600).optional().default(""),
  medications: z.string().max(600).optional().default(""),
  emergency_contacts: z.array(contactSchema).max(5).optional().default([]),
  consent: z.boolean().optional().default(false)
});

const CLINICAL_FIELDS = ["blood_group", "allergies_status", "allergies", "conditions", "medications"];
const PURPOSES = ["emergency", "consultation", "verification", "pharmacy", "other"];
const CLINICIAN_ROLES = [
  "doctor",
  "nurse",
  "midwife",
  "pharmacist",
  "emergency_responder",
  "lab_technician",
  "other"
];

async function myProfile(userId) {
  const rows = await db.select("health_profiles", {
    owner_id: `eq.${await userUuid(userId)}`,
    order: "created_at.desc",
    limit: 1
  });
  return normalizeProfile(rows[0] ?? null);
}

async function myClinician(userId) {
  const rows = await db.select("clinician_access", {
    user_id: `eq.${await userUuid(userId)}`,
    limit: 1
  });
  return rows[0] ?? null;
}

// Facility membership and professional verification are both required before a
// clinician can look a patient up. A pending, suspended or rejected credential
// closes clinical access immediately.
async function approvedClinician(context) {
  if (isNationalAdmin(context.user)) return { admin: true };
  const record = await myClinician(context.user.id);
  if (!record || record.status !== "approved") return null;

  const gate = await credentialGate(context.getBase44(), context.user.id, record.facility_id);
  if (gate.status === "pending" || gate.status === "suspended" || gate.status === "rejected") {
    return { blocked: gate.status, record };
  }
  return record;
}

async function facilityName(facilityId) {
  if (!facilityId) return "";
  const rows = await db.select("facilities", { id: `eq.${facilityId}`, select: "name", limit: 1 });
  return rows[0]?.name ?? "";
}

// Audit events are best effort: a rejected enum value must not break a clinical action.
async function logEvent(entry) {
  try {
    await db.insert("access_logs", entry);
    return true;
  } catch {
    return false;
  }
}

function normalizeCard(row) {
  return {
    id: row.id,
    serial: row.card_serial ?? "",
    status: row.status ?? "",
    issuedAt: row.issued_at ?? row.created_at ?? "",
    revokedAt: row.revoked_at ?? "",
    replacedBy: row.replaced_by ?? "",
    profileId: row.profile_id ?? ""
  };
}

/* ------------------------------------------------------------------ public */

// Tells the app whether the server can reach the health database, so a wrong
// or rotated key is shown as a setup message instead of a silent empty screen.
export const getDatabaseStatus = createServerFn({ method: "GET" }).handler(async () => {
  try {
    await db.select("facilities", { select: "id", limit: 1 });
    return { ok: true, message: "" };
  } catch (error) {
    return { ok: false, message: error.message };
  }
});

// The public scan page: an opaque token in the QR resolves to the emergency
// summary the patient consented to share. Only the hash of the token is stored.
export const fetchEmergencyProfile = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string().min(8).max(200) }))
  .handler(async ({ data }) => {
    const tokens = await db.select("patient_qr_tokens", {
      token_hash: `eq.${await sha256Hex(data.token)}`,
      limit: 1
    });
    const record = tokens[0];
    if (!record) return { ok: false, status: 404, payload: { status: "invalid_token" } };
    if (record.revoked_at) return { ok: false, status: 410, payload: { status: "revoked" } };
    if (record.expires_at && new Date(record.expires_at) < new Date()) {
      return { ok: false, status: 410, payload: { status: "disabled" } };
    }

    // A card can carry more than one code: the one printed on it and any code
    // the patient showed from the app. Any of them works while the card itself
    // is active, and stops working the moment the card is revoked.
    // A code printed on a physical card stops working the moment that card is
    // revoked. The patient's own in-app code is not tied to a printed card, so
    // only the emergency-sharing consent below decides whether it answers.
    if (record.card_type !== "digital") {
      const cards = await db.select("patient_cards", {
        profile_id: `eq.${record.profile_id}`,
        status: "eq.active",
        order: "created_at.desc",
        limit: 1
      });
      if (!cards[0]) {
        return { ok: false, status: 410, payload: { status: "revoked" } };
      }
    }

    const rows = await db.select("health_profiles", { id: `eq.${record.profile_id}`, limit: 1 });
    const profile = rows[0];
    if (!profile) return { ok: false, status: 404, payload: { status: "not_found" } };
    if (!profile.public_emergency_enabled) {
      return { ok: false, status: 403, payload: { status: "disabled" } };
    }

    await logEvent({
      profile_id: profile.id,
      action: "view",
      purpose: "emergency",
      reason: "Emergency QR scanned"
    });

    // A code shown in the app is used once: as soon as it opens a summary its
    // remaining life drops to a minute (a short window so the page itself can
    // still load), after which the same code answers "expired". A code printed
    // on a physical card carries no expiry and keeps working while that card
    // is active, so a card is never burned by a single scan.
    if (record.expires_at) {
      const graceEnd = new Date(Date.now() + 60 * 1000);
      if (new Date(record.expires_at) > graceEnd) {
        await db.update(
          "patient_qr_tokens",
          { id: `eq.${record.id}` },
          { expires_at: graceEnd.toISOString() }
        );
      }
    }

    // Only fields the patient consented to share leave the database.
    return { ok: true, status: 200, payload: buildEmergencyPayload(profile) };
  });

/* ----------------------------------------------------------------- patient */

export const getMyDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    try {
      const profile = await myProfile(context.user.id);
      if (!profile) return { profile: null, cards: [], logs: [] };
      const [cards, logs] = await Promise.all([
        db.select("patient_cards", {
          profile_id: `eq.${profile.id}`,
          order: "created_at.desc",
          limit: 20
        }),
        db.select("access_logs", {
          profile_id: `eq.${profile.id}`,
          order: "created_at.desc",
          limit: 6
        })
      ]);
      return {
        profile,
        cards: cards.map(normalizeCard),
        logs: logs.map((log) => ({
          id: log.id,
          action: log.action ?? "",
          purpose: log.purpose ?? "",
          reason: log.reason ?? "",
          facilityId: log.facility_id ?? "",
          createdAt: log.created_at ?? ""
        }))
      };
    } catch (error) {
      return { profile: null, cards: [], logs: [], error: error.message };
    }
  });

export const createMyHealthProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(profileInput)
  .handler(async ({ data, context }) => {
    const existing = await myProfile(context.user.id);
    if (existing) return { status: "exists", profile: existing };

    let healthId = makeHealthId();
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const clash = await db.select("health_profiles", {
        health_id: `eq.${healthId}`,
        select: "id",
        limit: 1
      });
      if (clash.length === 0) break;
      healthId = makeHealthId();
    }

    const { consent, sex, ...rest } = data;
    const payload = {
      owner_id: await userUuid(context.user.id),
      health_id: healthId,
      ...rest,
      allergies: toTextArray(rest.allergies),
      conditions: toTextArray(rest.conditions),
      medications: toTextArray(rest.medications),

      public_emergency_enabled: Boolean(consent),
      verified: false,
      verified_by: "",
      blood_group_verified: false,
      allergies_verified: false
    };
    if (sex) payload.sex = sex;

    const [profile] = await db.insert("health_profiles", payload);

    await logEvent({
      profile_id: profile.id,
      actor_user_id: await userUuid(context.user.id),
      action: "update",
      purpose: "other",
      reason: "Profile created by the patient"
    });

    return { status: "ok", profile };
  });

export const updateMyHealthProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(profileInput)
  .handler(async ({ data, context }) => {
    const current = await myProfile(context.user.id);
    if (!current) return { status: "not_found" };

    const { consent, sex, ...rest } = data;
    const patch = {
      ...rest,
      allergies: toTextArray(rest.allergies),
      conditions: toTextArray(rest.conditions),
      medications: toTextArray(rest.medications),

      public_emergency_enabled: Boolean(consent),
      updated_at: new Date().toISOString()
    };
    if (sex) patch.sex = sex;

    const clinicalChanged = CLINICAL_FIELDS.some(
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

    return { status: "ok", profile };
  });

export const listMyAccessLogs = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ limit: z.number().int().min(1).max(200).optional().default(50) }))
  .handler(async ({ data, context }) => {
    const profile = await myProfile(context.user.id);
    if (!profile) return [];
    const logs = await db.select("access_logs", {
      profile_id: `eq.${profile.id}`,
      order: "created_at.desc",
      limit: data.limit
    });
    const facilities = await db.select("facilities", { select: "id,name", limit: 200 });
    const names = Object.fromEntries(facilities.map((item) => [item.id, item.name]));
    return logs.map((log) => ({
      id: log.id,
      action: log.action ?? "",
      purpose: log.purpose ?? "",
      reason: log.reason ?? "",
      facility: names[log.facility_id] ?? "",
      createdAt: log.created_at ?? ""
    }));
  });

export const reportLostCard = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ card_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const profile = await myProfile(context.user.id);
    if (!profile) return { status: "not_found" };
    const rows = await db.select("patient_cards", {
      id: `eq.${data.card_id}`,
      profile_id: `eq.${profile.id}`,
      limit: 1
    });
    if (rows.length === 0) return { status: "not_found" };

    const card = rows[0];
    const actorId = await userUuid(context.user.id);
    const revokedAt = new Date().toISOString();
    const revoked = await db.update(
      "patient_cards",
      { id: `eq.${card.id}`, profile_id: `eq.${profile.id}` },
      { status: "revoked", revoked_at: revokedAt, revoked_by: actorId }
    );
    if (!revoked || revoked.length === 0) return { status: "not_found" };
    if (card.qr_token_id) {
      await db.update("patient_qr_tokens", { id: `eq.${card.qr_token_id}` }, { revoked_at: revokedAt });
    }
    await logEvent({
      profile_id: profile.id,
      actor_user_id: await userUuid(context.user.id),
      action: "revoke",
      purpose: "other",
      reason: "Card reported lost by the patient"
    });
    return { status: "ok" };
  });

export const requestCorrection = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ message: z.string().min(5).max(600) }))
  .handler(async ({ data, context }) => {
    const profile = await myProfile(context.user.id);
    if (!profile) return { status: "not_found" };
    const logged = await logEvent({
      profile_id: profile.id,
      actor_user_id: await userUuid(context.user.id),
      action: "correction_request",
      purpose: "other",
      reason: data.message
    });
    return logged ? { status: "ok" } : { status: "not_enabled" };
  });

/* -------------------------------------------------------------- facilities */

export const listFacilities = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async () => db.select("facilities", { order: "name.asc", limit: 200 }));

/* --------------------------------------------------------------- clinician */

export const getMyClinicianAccess = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const record = await myClinician(context.user.id);
    if (!record) return null;
    return { ...record, facility_name: await facilityName(record.facility_id) };
  });

export const submitClinicianAccess = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      facility_id: z.string().uuid(),
      role_title: z.enum(CLINICIAN_ROLES),
      license_number: z.string().max(60).optional().default("")
    })
  )
  .handler(async ({ data, context }) => {
    const existing = await myClinician(context.user.id);
    if (existing) return { status: "exists", application: existing };

    const facility = await db.select("facilities", { id: `eq.${data.facility_id}`, limit: 1 });
    if (facility.length === 0) return { status: "invalid_facility" };

    const [application] = await db.insert("clinician_access", {
      user_id: await userUuid(context.user.id),
      full_name: context.user.full_name || context.user.email || "",
      email: context.user.email || "",
      facility_id: facility[0].id,
      role_title: data.role_title,
      license_number: data.license_number,
      status: "pending"
    });

    // A licence is never taken on trust: the application opens a pending
    // professional verification that only a national administrator can close.
    try {
      await context.getBase44().asServiceRole.entities.ProfessionalCredential.create({
        user_id: context.user.id,
        full_name: context.user.full_name || context.user.email || "",
        email: context.user.email || "",
        facility_id: facility[0].id,
        facility_name: facility[0].name || "",
        role_title: data.role_title,
        registration_number: data.license_number || "",
        status: "pending"
      });
    } catch {
      // The application stands; verification can be opened from the admin queue.
    }

    return { status: "ok", application };
  });

export const lookupPatient = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      health_id: z.string().min(4).max(60),
      purpose: z.enum(PURPOSES),
      reason: z.string().max(300).optional().default("")
    })
  )
  .handler(async ({ data, context }) => {
    const clinician = await approvedClinician(context);
    if (clinician?.blocked) return { status: "credential_pending" };
    if (!clinician) return { status: "not_authorized" };

    const rows = await db.select("health_profiles", {
      health_id: `eq.${data.health_id.trim().toUpperCase()}`,
      limit: 1
    });
    const profile = rows[0];
    if (!profile) return { status: "not_found" };

    await logEvent({
      profile_id: profile.id,
      actor_user_id: await userUuid(context.user.id),
      facility_id: clinician.admin ? null : clinician.facility_id,
      action: "view",
      purpose: data.purpose,
      reason: data.reason
    });

    const cards = await db.select("patient_cards", {
      profile_id: `eq.${profile.id}`,
      order: "created_at.desc",
      limit: 10
    });

    return {
      status: "ok",
      profile: normalizeProfile(profile),
      cards: cards.map(normalizeCard),
      facilityName: clinician.admin ? "Administration" : await facilityName(clinician.facility_id)
    };
  });

// A staff scan resolves the code's random identifier here, never in the browser.
// Authorisation, the professional credential gate and the audit entry are the
// same as a health ID typed by hand: scanning on its own grants nothing.
export const resolveLookupQr = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      code: z.string().min(4).max(400),
      purpose: z.enum(PURPOSES),
      reason: z.string().max(300).optional().default("")
    })
  )
  .handler(async ({ data, context }) => {
    const clinician = await approvedClinician(context);
    if (clinician?.blocked) return { status: "credential_pending" };
    if (!clinician) return { status: "not_authorized" };

    const scanned = data.code.trim();
    const token = scanned.includes("/e/")
      ? scanned.split("/e/")[1].split(/[?#]/)[0]
      : scanned;
    if (!token) return { status: "invalid_qr" };

    const records = await db.select("patient_qr_tokens", {
      token_hash: `eq.${await sha256Hex(token)}`,
      limit: 1
    });
    const record = records[0];
    if (!record || record.revoked_at) return { status: "invalid_qr" };
    if (record.expires_at && new Date(record.expires_at) < new Date()) {
      return { status: "expired_qr" };
    }

    const rows = await db.select("health_profiles", { id: `eq.${record.profile_id}`, limit: 1 });
    const profile = rows[0];
    if (!profile) return { status: "not_found" };

    await logEvent({
      profile_id: profile.id,
      actor_user_id: await userUuid(context.user.id),
      facility_id: clinician.admin ? null : clinician.facility_id,
      action: "view",
      purpose: data.purpose,
      reason: data.reason || "Card QR scanned by staff"
    });

    const cards = await db.select("patient_cards", {
      profile_id: `eq.${profile.id}`,
      order: "created_at.desc",
      limit: 10
    });

    return {
      status: "ok",
      profile: normalizeProfile(profile),
      cards: cards.map(normalizeCard),
      facilityName: clinician.admin ? "Administration" : await facilityName(clinician.facility_id)
    };
  });

export const verifyProfileFields = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      profile_id: z.string().uuid(),
      blood_group: z.string().max(10).optional(),
      allergies_status: z.enum(["unknown", "none_known", "known"]).optional(),
      allergies: z.string().max(600).optional(),
      conditions: z.string().max(600).optional(),
      medications: z.string().max(600).optional()
    })
  )
  .handler(async ({ data, context }) => {
    const clinician = await approvedClinician(context);
    if (clinician?.blocked) return { status: "credential_pending" };
    if (!clinician) return { status: "not_authorized" };

    const rows = await db.select("health_profiles", { id: `eq.${data.profile_id}`, limit: 1 });
    if (rows.length === 0) return { status: "not_found" };

    const patch = { verified: true, verified_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    if (clinician.admin) {
      patch.verified_by = "Administration";
    } else {
      patch.verified_by = await facilityName(clinician.facility_id);
    }
    if (data.blood_group) {
      patch.blood_group = data.blood_group;
      patch.blood_group_verified = true;
    }
    if (data.allergies_status) {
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

export const issueCard = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ profile_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const clinician = await approvedClinician(context);
    if (clinician?.blocked) return { status: "credential_pending" };
    if (
      !clinician ||
      clinician.admin ||
      !["doctor", "nurse", "midwife"].includes(clinician.role_title)
    ) {
      return { status: "not_authorized" };
    }

    const profiles = await db.select("health_profiles", { id: `eq.${data.profile_id}`, limit: 1 });
    if (profiles.length === 0) return { status: "not_found" };
    const profile = profiles[0];

    if (!profile.public_emergency_enabled) {
      return {
        status: "emergency_opt_in_required",
        reason: "The patient has not consented to public emergency QR access. Ask them to enable the emergency-summary consent in their profile."
      };
    }

    const activeCards = await db.select("patient_cards", {
      profile_id: `eq.${data.profile_id}`,
      status: "eq.active",
      limit: 1
    });
    if (activeCards.length > 0) {
      return {
        status: "active_card_exists",
        reason: "This patient already has an active Ubuzima ID card. Revoke the previous card before issuing a replacement."
      };
    }

    const actorId = await userUuid(context.user.id);
    const existing = await db.select("care_relationships", {
      profile_id: `eq.${data.profile_id}`,
      created_by: `eq.${actorId}`,
      status: "eq.active",
      expires_at: `gt.${new Date().toISOString()}`,
      limit: 1
    });
    if (existing.length === 0) {
      await db.insert("care_relationships", {
        profile_id: data.profile_id,
        created_by: actorId,
        facility_id: clinician.facility_id,
        status: "active",
        started_at: new Date().toISOString()
      });
    }

    const token = randomQrToken();
    const serial = `UBZ-${randomQrToken(9).slice(0, 12).toUpperCase()}`;
    const [tokenRow] = await db.insert("patient_qr_tokens", {
      profile_id: data.profile_id,
      token_hash: await sha256Hex(token),
      card_serial: serial,
      card_type: "physical",
      expires_at: null
    });

    const [card] = await db.insert("patient_cards", {
      profile_id: data.profile_id,
      qr_token_id: tokenRow?.id ?? null,
      card_serial: serial,
      card_type: "physical",
      status: "active",
      issued_by: actorId,
      issued_at: new Date().toISOString()
    });

    if (!card?.id) throw new Error("The database did not confirm card issuance.");

    await logEvent({
      profile_id: data.profile_id,
      actor_user_id: actorId,
      facility_id: clinician.facility_id,
      action: "issue",
      purpose: "other",
      reason: `Card ${serial} issued`
    });

    return {
      status: "ok",
      serial,
      token,
      cardId: card.id,
      profileName: profile.full_name,
      healthId: profile.health_id,
      facilityName: await facilityName(clinician.facility_id)
    };
  });

/* ------------------------------------------------------------------- admin */

export const adminOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (!isNationalAdmin(context.user)) return { status: "forbidden" };

    const [facilities, applications, cards, logs, profiles] = await Promise.all([
      db.select("facilities", { order: "name.asc", limit: 200 }),
      db.select("clinician_access", { order: "created_at.desc", limit: 100 }),
      db.select("patient_cards", { order: "created_at.desc", limit: 100 }),
      db.select("access_logs", { order: "created_at.desc", limit: 100 }),
      db.select("health_profiles", { select: "id,full_name,verified", limit: 1000 })
    ]);

    const facilityNames = Object.fromEntries(facilities.map((item) => [item.id, item.name]));
    const profileNames = Object.fromEntries(profiles.map((item) => [item.id, item.full_name]));

    return {
      status: "ok",
      metrics: {
        profiles: profiles.length,
        verifiedProfiles: profiles.filter((item) => item.verified).length,
        cards: cards.length,
        activeCards: cards.filter((item) => item.status === "active").length,
        pendingApplications: applications.filter((item) => item.status === "pending").length,
        facilities: facilities.length
      },
      facilities: facilities.map((item) => ({
        id: item.id,
        name: item.name,
        type: item.type ?? "",
        district: item.district ?? "",
        code: item.code ?? "",
        isDemo: Boolean(item.is_demo)
      })),
      applications: applications.map((item) => ({
        id: item.id,
        fullName: item.full_name ?? "",
        email: item.email ?? "",
        roleTitle: item.role_title ?? "",
        license: item.license_number ?? "",
        status: item.status ?? "",
        facility: facilityNames[item.facility_id] ?? "",
        createdAt: item.created_at ?? ""
      })),
      cards: cards.map((item) => ({
        id: item.id,
        serial: item.card_serial ?? "",
        status: item.status ?? "",
        profile: profileNames[item.profile_id] ?? "",
        issuedAt: item.issued_at ?? item.created_at ?? "",
        revokedAt: item.revoked_at ?? ""
      })),
      logs: logs.map((item) => ({
        id: item.id,
        action: item.action ?? "",
        purpose: item.purpose ?? "",
        reason: item.reason ?? "",
        profile: profileNames[item.profile_id] ?? "",
        facility: facilityNames[item.facility_id] ?? "",
        createdAt: item.created_at ?? ""
      }))
    };
  });

export const reviewClinicianAccess = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().uuid(), status: z.enum(["approved", "rejected"]) }))
  .handler(async ({ data, context }) => {
    if (!isNationalAdmin(context.user)) return { status: "forbidden" };
    const rows = await db.update(
      "clinician_access",
      { id: `eq.${data.id}` },
      {
        status: data.status,
        reviewed_by: context.user.full_name || context.user.email || "",
        reviewed_at: new Date().toISOString()
      }
    );
    return rows.length === 0 ? { status: "not_found" } : { status: "ok" };
  });

export const createFacility = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(120),
      type: z.enum(["hospital", "health_center", "clinic", "pharmacy", "ambulance"]),
      district: z.string().max(60).optional().default(""),
      code: z.string().max(30).optional().default(""),
      is_demo: z.boolean().optional().default(true)
    })
  )
  .handler(async ({ data, context }) => {
    if (!isNationalAdmin(context.user)) return { status: "forbidden" };
    const [facility] = await db.insert("facilities", data);
    return { status: "ok", facility };
  });

/* --------------------------------------------------------------- card QR */

// The QR on a card points at /e/<token> and the database keeps only the hash of
// that token, so a code cannot be read back later. Showing the card in the app
// therefore mints one extra code for the active card and returns it once: the
// browser holds it in memory only, the printed card keeps working, and both
// stop working together as soon as the card is revoked.
export const revealMyCardQr = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const profile = await myProfile(context.user.id);
    if (!profile) return { status: "no_profile" };

    const cards = await db.select("patient_cards", {
      profile_id: `eq.${profile.id}`,
      status: "eq.active",
      order: "created_at.desc",
      limit: 1
    });
    const card = cards[0];
    if (!card) return { status: "no_card" };

    const token = randomQrToken();
    const [tokenRow] = await db.insert("patient_qr_tokens", {
      profile_id: profile.id,
      token_hash: await sha256Hex(token),
      card_serial: card.card_serial,
      card_type: card.card_type ?? "physical",
      // A code shown on a phone is a short-lived single-use code, unlike the
      // code printed on the card, which stays valid while the card is active.
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString()
    });
    if (!tokenRow?.id) throw new Error("The database did not confirm the new scan code.");

    await logEvent({
      profile_id: profile.id,
      actor_user_id: await userUuid(context.user.id),
      action: "view",
      purpose: "other",
      reason: "Patient displayed the card scan code in the app"
    });

    return {
      status: "ok",
      token,
      serial: card.card_serial ?? "",
      profileName: profile.full_name,
      healthId: profile.health_id
    };
  });

// The code the patient gets the moment they save their ID card form. It belongs
// to the record rather than to a printed card, so it can be shown before a
// facility has issued one, and it answers only while emergency sharing is on.
export const createMyCardQr = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const profile = await myProfile(context.user.id);
    if (!profile) return { status: "no_profile" };

    const cards = await db.select("patient_cards", {
      profile_id: `eq.${profile.id}`,
      status: "eq.active",
      order: "created_at.desc",
      limit: 1
    });
    const card = cards[0];

    const token = randomQrToken();
    const [tokenRow] = await db.insert("patient_qr_tokens", {
      profile_id: profile.id,
      token_hash: await sha256Hex(token),
      card_serial: card?.card_serial ?? profile.health_id,
      card_type: card ? card.card_type ?? "physical" : "digital",
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString()
    });
    if (!tokenRow?.id) throw new Error("The database did not confirm the new scan code.");

    await logEvent({
      profile_id: profile.id,
      actor_user_id: await userUuid(context.user.id),
      action: "view",
      purpose: "other",
      reason: "Patient generated their card scan code"
    });

    return {
      status: "ok",
      token,
      serial: card?.card_serial ?? profile.health_id,
      profileName: profile.full_name,
      healthId: profile.health_id
    };
  });