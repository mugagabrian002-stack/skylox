import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { isNationalAdmin } from "@/lib/super-admin";
import { db } from "@/lib/supabase.server";
import { userUuid } from "@/lib/user-uuid.server";
import { credentialGate } from "@/lib/credential-gate.server";

// A longitudinal clinical record shared across participating facilities, with
// authorization decided on the server: an approved facility membership, a
// verified professional credential, the patient's consent and a stated care
// purpose. The browser never decides who may see what.

const KINDS = [
  "encounter",
  "observation",
  "lab_result",
  "diagnostic_report",
  "medication",
  "allergy",
  "condition",
  "procedure",
  "note"
];

// What each profession may record, sign and see. A pharmacist reconciles
// medicines but never writes a diagnosis or a lab result; a laboratory
// professional signs results but not clinical notes.
const ROLE_RULES = {
  doctor: { create: KINDS, validate: KINDS, visible: KINDS },
  midwife: {
    create: ["encounter", "observation", "condition", "medication", "procedure", "lab_result", "note"],
    validate: ["encounter", "observation", "procedure"],
    visible: KINDS
  },
  nurse: {
    create: ["encounter", "observation", "medication", "procedure", "note"],
    validate: ["observation", "procedure"],
    visible: KINDS
  },
  pharmacist: {
    create: ["medication", "observation"],
    validate: ["medication"],
    visible: ["allergy", "condition", "medication", "lab_result", "observation"]
  },
  lab_technician: {
    create: ["lab_result", "diagnostic_report"],
    validate: ["lab_result", "diagnostic_report"],
    visible: ["allergy", "condition", "lab_result", "diagnostic_report"]
  },
  emergency_responder: {
    create: ["encounter", "observation", "procedure"],
    validate: ["encounter", "observation"],
    visible: ["allergy", "condition", "medication", "observation", "encounter"]
  },
  // Non-clinical staff (reception, administration) get demographic details only:
  // no clinical entry is ever returned for this role.
  other: { create: [], validate: [], visible: [] }
};

function pageItems(result) {
  if (!result) return [];
  if (Array.isArray(result)) return result;
  return Array.isArray(result.items) ? result.items : [];
}

async function facilityRow(id) {
  if (!id) return null;
  const rows = await db.select("facilities", { id: `eq.${id}`, select: "id,name", limit: 1 });
  return rows[0] ?? null;
}

async function myStaffRow(userId) {
  const rows = await db.select("clinician_access", {
    user_id: `eq.${await userUuid(userId)}`,
    limit: 1
  });
  return rows[0] ?? null;
}

// Who is asking, and what may they do? Nothing clinical is served until this
// returns allowed: true. Membership, credential and role are all checked here.
async function clinicalStaff(context) {
  if (isNationalAdmin(context.user)) {
    return {
      allowed: true,
      national: true,
      facilityId: "",
      facilityName: "National administration",
      roleTitle: "administrator",
      credentialStatus: "verified",
      permissions: { create: [], validate: KINDS, visible: KINDS }
    };
  }

  const staff = await myStaffRow(context.user.id);
  if (!staff) {
    return { allowed: false, reason: "no_membership", permissions: { create: [], validate: [], visible: [] } };
  }
  if (staff.status !== "approved") {
    return {
      allowed: false,
      reason: staff.status === "rejected" ? "membership_rejected" : "membership_pending",
      permissions: { create: [], validate: [], visible: [] }
    };
  }

  const gate = await credentialGate(context.getBase44(), context.user.id, staff.facility_id);
  if (gate.status === "pending") {
    return { allowed: false, reason: "credential_pending", permissions: { create: [], validate: [], visible: [] } };
  }
  if (gate.status === "suspended") {
    return { allowed: false, reason: "credential_suspended", permissions: { create: [], validate: [], visible: [] } };
  }
  if (gate.status === "rejected") {
    return { allowed: false, reason: "credential_rejected", permissions: { create: [], validate: [], visible: [] } };
  }

  const facility = await facilityRow(staff.facility_id);
  const role = ROLE_RULES[staff.role_title] ? staff.role_title : "other";

  return {
    allowed: true,
    national: false,
    facilityId: staff.facility_id,
    facilityName: staff.facility_name || facility?.name || "",
    roleTitle: role,
    credentialStatus: gate.status,
    permissions: ROLE_RULES[role]
  };
}

async function consentRow(base44, profileId) {
  const rows = await base44.asServiceRole.entities.PatientConsent.filter(
    { profile_id: profileId },
    { sort: "-created_date", limit: 1 }
  );
  return pageItems(rows)[0] ?? null;
}

async function activeGrant(base44, userId, profileId) {
  const rows = await base44.asServiceRole.entities.EmergencyAccess.filter(
    { user_id: userId, profile_id: profileId },
    { sort: "-created_date", limit: 5 }
  );
  const now = Date.now();
  return (
    pageItems(rows).find(
      (grant) => grant.expires_at && new Date(grant.expires_at).getTime() > now
    ) ?? null
  );
}

async function careRelationshipAt(profileId, facilityId) {
  if (!facilityId) return false;
  try {
    const rows = await db.select("care_relationships", {
      profile_id: `eq.${profileId}`,
      facility_id: `eq.${facilityId}`,
      status: "eq.active",
      limit: 1
    });
    return rows.length > 0;
  } catch {
    return false;
  }
}

async function audit(context, profileId, { facilityId, action, purpose, reason }) {
  try {
    await db.insert("access_logs", {
      profile_id: profileId,
      actor_user_id: await userUuid(context.user.id),
      facility_id: facilityId || null,
      action,
      purpose,
      reason
    });
  } catch {
    // An audit write must never undo the clinical action, but it is always attempted.
  }
}

function mapEntry(row) {
  return {
    id: row.id,
    profileId: row.profile_id,
    kind: row.kind ?? "note",
    title: row.title ?? "",
    detail: row.detail ?? "",
    value: row.value ?? "",
    unit: row.unit ?? "",
    severity: row.severity ?? "",
    status: row.status ?? "verified",
    facilityId: row.facility_id ?? "",
    facilityName: row.facility_name ?? "",
    authorName: row.author_name ?? "",
    authorRole: row.author_role ?? "",
    authorId: row.author_user_id ?? "",
    encounterId: row.encounter_id ?? "",
    effectiveDate: row.effective_date ?? row.created_date ?? "",
    verifiedBy: row.verified_by ?? "",
    verifiedAt: row.verified_at ?? "",
    supersedesId: row.supersedes_id ?? "",
    source: row.source ?? "in_app",
    attachmentUri: row.attachment_uri ?? "",
    createdAt: row.created_date ?? ""
  };
}

async function entriesFor(base44, profileId, visible) {
  const result = await base44.asServiceRole.entities.ClinicalEntry.list({
    filter: { profile_id: profileId },
    sort: "-effective_date",
    limit: 200
  });
  return pageItems(result)
    .filter((row) => !visible || visible.includes(row.kind))
    .map(mapEntry);
}

// The single authorization decision behind every read and write of one record.
async function resolveAccess(context, profileId) {
  const staff = await clinicalStaff(context);
  if (!staff.allowed) return { status: staff.reason, staff };

  const rows = await db.select("health_profiles", { id: `eq.${profileId}`, limit: 1 });
  const profile = rows[0];
  if (!profile) return { status: "not_found", staff };

  const base44 = context.getBase44();
  const consent = await consentFor(base44, profileId);
  const grant = staff.national ? null : await activeGrant(base44, context.user.id, profileId);

  if (staff.national) return { status: "ok", staff, profile, consent, basis: "administration" };
  if (grant) {
    return { status: "ok", staff, profile, consent, basis: "break_glass", expiresAt: grant.expires_at };
  }
  if (consent && consent.clinical_sharing === false) {
    return { status: "restricted", staff, profile, consent };
  }
  if (consent && consent.cross_facility === false) {
    const linked = await careRelationshipAt(profileId, staff.facilityId);
    if (!linked) return { status: "restricted", staff, profile, consent };
  }
  return { status: "ok", staff, profile, consent, basis: "care_relationship" };
}

function publicProfile(profile) {
  const list = (value) => (Array.isArray(value) ? value.join(", ") : value ?? "");
  return {
    id: profile.id,
    full_name: profile.full_name ?? "",
    health_id: profile.health_id ?? "",
    date_of_birth: profile.date_of_birth ?? "",
    sex: profile.sex ?? "",
    phone: profile.phone ?? "",
    district: profile.district ?? "",
    sector: profile.sector ?? "",
    blood_group: profile.blood_group ?? "unknown",
    allergies_status: profile.allergies_status ?? "unknown",
    allergies: list(profile.allergies),
    conditions: list(profile.conditions),
    medications: list(profile.medications),
    emergency_contacts: Array.isArray(profile.emergency_contacts) ? profile.emergency_contacts : [],
    verified: Boolean(profile.verified),
    verified_by: profile.verified_by ?? "",
    verified_at: profile.verified_at ?? "",
    public_emergency_enabled: Boolean(profile.public_emergency_enabled)
  };
}

function accessSummary(staff) {
  return {
    roleTitle: staff.roleTitle ?? "",
    facilityName: staff.facilityName ?? "",
    facilityId: staff.facilityId ?? "",
    canCreate: staff.permissions?.create ?? [],
    canValidate: staff.permissions?.validate ?? [],
    national: Boolean(staff.national)
  };
}

export const getClinicalAccess = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const staff = await clinicalStaff(context);
    if (!staff.allowed) {
      return { status: "ok", allowed: false, reason: staff.reason, ...accessSummary(staff) };
    }
    return {
      status: "ok",
      allowed: true,
      credentialStatus: staff.credentialStatus,
      ...accessSummary(staff)
    };
  });

export const searchClinicalPatients = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ query: z.string().min(2).max(80) }))
  .handler(async ({ data, context }) => {
    const staff = await clinicalStaff(context);
    if (!staff.allowed) return { status: staff.reason, patients: [] };

    const term = data.query.trim().replace(/[%*,()]/g, "");
    const rows = await db.select("health_profiles", {
      select: "id,full_name,health_id,date_of_birth,sex,district,verified",
      or: `(health_id.ilike.*${term.toUpperCase()}*,full_name.ilike.*${term}*)`,
      limit: 10
    });
    return {
      status: "ok",
      patients: rows.map((row) => ({
        id: row.id,
        fullName: row.full_name ?? "",
        healthId: row.health_id ?? "",
        dateOfBirth: row.date_of_birth ?? "",
        sex: row.sex ?? "",
        district: row.district ?? "",
        verified: Boolean(row.verified)
      }))
    };
  });

async function consentFor(base44, profileId) {
  const rows = await base44.asServiceRole.entities.PatientConsent.filter(
    { profile_id: profileId },
    { sort: "-created_date", limit: 1 }
  );
  return pageItems(rows)[0] ?? null;
}

export const openPatientRecord = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      profile_id: z.string().uuid(),
      purpose: z.enum(["emergency", "consultation", "verification", "pharmacy", "other"]).default("consultation"),
      reason: z.string().max(300).optional().default("")
    })
  )
  .handler(async ({ data, context }) => {
    const resolved = await resolveAccess(context, data.profile_id);
    if (resolved.status !== "ok") {
      return {
        status: resolved.status,
        access: resolved.staff ? accessSummary(resolved.staff) : null
      };
    }

    const { staff, profile, consent, basis } = resolved;
    const entries = await entriesFor(context.getBase44(), profile.id, staff.permissions.visible ?? []);

    await audit(context, profile.id, {
      facilityId: staff.facilityId,
      action: "view",
      purpose: data.purpose,
      reason: `${basis === "break_glass" ? "BREAK-GLASS · " : ""}${data.reason || "Opened the clinical record"}`
    });

    return {
      status: "ok",
      basis,
      expiresAt: resolved.expiresAt ?? "",
      access: accessSummary(staff),
      consent: {
        clinicalSharing: resolved.consent ? resolved.consent.clinical_sharing !== false : true,
        crossFacility: resolved.consent ? resolved.consent.cross_facility !== false : true
      },
      profile: publicProfile(resolved.profile),
      entries
    };
  });

const entryInput = z.object({
  profile_id: z.string().uuid(),
  kind: z.enum(KINDS),
  title: z.string().min(2).max(160),
  detail: z.string().max(4000).optional().default(""),
  value: z.string().max(300).optional().default(""),
  unit: z.string().max(40).optional().default(""),
  severity: z.enum(["mild", "moderate", "severe"]).optional(),
  effective_date: z.string().max(40).optional().default(""),
  purpose: z.enum(["emergency", "consultation", "verification", "pharmacy", "other"]).default("consultation")
});

export const createClinicalEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(entryInput)
  .handler(async ({ data, context }) => {
    const resolved = await resolveAccess(context, data.profile_id);
    if (resolved.status !== "ok") return { status: resolved.status };

    const { staff, profile, basis } = resolved;
    if (staff.national) return { status: "not_permitted" };
    if (!(staff.permissions.create ?? []).includes(data.kind)) return { status: "not_permitted" };

    const canSign = (staff.permissions.validate ?? []).includes(data.kind);
    const now = new Date().toISOString();
    const payload = {
      profile_id: profile.id,
      kind: data.kind,
      title: data.title,
      detail: data.detail,
      value: data.value,
      unit: data.unit,
      facility_id: staff.facilityId,
      facility_name: staff.facilityName,
      author_user_id: context.user.id,
      author_name: context.user.full_name || context.user.email || "",
      author_role: staff.roleTitle,
      encounter_id: data.kind === "encounter" ? crypto.randomUUID() : "",
      effective_date: data.effective_date || now,
      status: canSign ? "verified" : "pending",
      verified_by: canSign ? context.user.full_name || context.user.email || "" : "",
      verified_at: canSign ? now : "",
      source: "in_app"
    };
    if (data.severity) payload.severity = data.severity;

    const entry = await context.getBase44().asServiceRole.entities.ClinicalEntry.create(payload);
    await audit(context, profile.id, {
      facilityId: staff.facilityId,
      action: "update",
      purpose: data.purpose,
      reason: `${basis === "break_glass" ? "BREAK-GLASS · " : ""}Recorded ${data.kind}: ${data.title}`
    });
    return { status: "ok", entry: mapEntry(entry) };
  });

export const validateClinicalEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1), outcome: z.enum(["verified", "entered_in_error"]).default("verified") }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const entry = await base44.asServiceRole.entities.ClinicalEntry.get(data.id).catch(() => null);
    if (!entry) return { status: "not_found" };

    const resolved = await resolveAccess(context, entry.profile_id);
    if (resolved.status !== "ok") return { status: resolved.status };
    const { staff, profile } = resolved;
    if (!(staff.permissions.validate ?? []).includes(entry.kind)) return { status: "not_permitted" };

    const now = new Date().toISOString();
    const updated = await base44.asServiceRole.entities.ClinicalEntry.update(entry.id, {
      status: data.outcome,
      verified_by: context.user.full_name || context.user.email || "",
      verified_at: now
    });
    await audit(context, profile.id, {
      facilityId: staff.facilityId,
      action: "verify",
      purpose: "verification",
      reason: `${data.outcome === "verified" ? "Signed" : "Marked in error"}: ${entry.title}`
    });
    return { status: "ok", entry: mapEntry(updated) };
  });

// A correction adds a new entry that points at the one it replaces, and the old
// entry is marked amended. A clinical entry is never silently overwritten.
export const amendClinicalEntry = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1),
      title: z.string().min(2).max(160),
      detail: z.string().max(4000).optional().default(""),
      value: z.string().max(300).optional().default(""),
      unit: z.string().max(40).optional().default("")
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const original = await base44.asServiceRole.entities.ClinicalEntry.get(data.id).catch(() => null);
    if (!original) return { status: "not_found" };

    const resolved = await resolveAccess(context, original.profile_id);
    if (resolved.status !== "ok") return { status: resolved.status };
    const { staff, profile } = resolved;
    if (!(staff.permissions.create ?? []).includes(original.kind)) return { status: "not_permitted" };

    const now = new Date().toISOString();
    const created = await base44.asServiceRole.entities.ClinicalEntry.create({
      profile_id: original.profile_id,
      kind: original.kind,
      title: data.title,
      detail: data.detail,
      value: data.value,
      unit: data.unit,
      facility_id: staff.facilityId,
      facility_name: staff.facilityName,
      author_user_id: context.user.id,
      author_name: context.user.full_name || context.user.email || "",
      author_role: staff.roleTitle,
      effective_date: now,
      status: "verified",
      verified_by: context.user.full_name || context.user.email || "",
      verified_at: now,
      supersedes_id: original.id,
      source: "in_app"
    });

    await base44.asServiceRole.entities.ClinicalEntry.update(original.id, { status: "amended" });
    await audit(context, profile.id, {
      facilityId: staff.facilityId,
      action: "update",
      purpose: "other",
      reason: `Amended entry: ${original.title}`
    });

    return { status: "ok", entry: mapEntry(created) };
  });

/* ------------------------------------------------------------ break-glass */

export const requestBreakGlass = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ profile_id: z.string().uuid(), reason: z.string().min(15).max(400) }))
  .handler(async ({ data, context }) => {
    const staff = await clinicalStaff(context);
    if (!staff.allowed) return { status: staff.reason };
    if (staff.national) return { status: "not_needed" };

    const rows = await db.select("health_profiles", { id: `eq.${data.profile_id}`, limit: 1 });
    if (rows.length === 0) return { status: "not_found" };

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const base44 = context.getBase44();

    await base44.asServiceRole.entities.EmergencyAccess.create({
      user_id: context.user.id,
      clinician_name: context.user.full_name || context.user.email || "",
      role_title: staff.roleTitle,
      profile_id: data.profile_id,
      facility_id: staff.facilityId,
      facility_name: staff.facilityName,
      reason: data.reason,
      expires_at: expiresAt,
      review_outcome: "pending"
    });

    await audit(context, data.profile_id, {
      facilityId: staff.facilityId,
      action: "view",
      purpose: "emergency",
      reason: `BREAK-GLASS: ${data.reason}`
    });

    // The designated privacy administrators are alerted straight away.
    try {
      await base44.asServiceRole.entities.AdminNotification.create({
        kind: "break_glass",
        full_name: context.user.full_name || context.user.email || "",
        email: context.user.email || "",
        facility_id: staff.facilityId,
        facility_name: staff.facilityName,
        role_title: staff.roleTitle,
        detail: data.reason,
        read: false
      });
    } catch {
      // The grant stands even if the notice cannot be written.
    }

    return { status: "ok", expiresAt, minutes: 15 };
  });

/* ----------------------------------------------------------------- patient */

async function myProfileRow(userId) {
  const rows = await db.select("health_profiles", {
    owner_id: `eq.${await userUuid(userId)}`,
    order: "created_at.desc",
    limit: 1
  });
  return rows[0] ?? null;
}

export const getMyClinicalRecord = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const profile = await myProfileRow(context.user.id);
    if (!profile) return { status: "no_profile", entries: [], consent: null, profile: null };

    const base44 = context.getBase44();
    const consent = await consentFor(base44, profile.id);
    const entries = await entriesFor(base44, profile.id, null);
    return {
      status: "ok",
      profile: publicProfile(profile),
      consent: {
        clinicalSharing: consent ? consent.clinical_sharing !== false : true,
        crossFacility: consent ? consent.cross_facility !== false : true
      },
      entries
    };
  });

export const updateMyConsent = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ clinical_sharing: z.boolean(), cross_facility: z.boolean() }))
  .handler(async ({ data, context }) => {
    const profile = await myProfileRow(context.user.id);
    if (!profile) return { status: "no_profile" };

    const base44 = context.getBase44();
    const existing = await consentFor(base44, profile.id);
    const payload = {
      profile_id: profile.id,
      clinical_sharing: data.clinical_sharing,
      cross_facility: data.cross_facility,
      emergency_sharing: Boolean(profile.public_emergency_enabled),
      updated_by: context.user.email || ""
    };

    if (existing) {
      await base44.asServiceRole.entities.PatientConsent.update(existing.id, payload);
    } else {
      await base44.asServiceRole.entities.PatientConsent.create(payload);
    }

    await audit(context, profile.id, {
      facilityId: "",
      action: "update",
      purpose: "other",
      reason: `Patient ${data.clinical_sharing ? "allowed" : "stopped"} clinical record sharing`
    });

    return { status: "ok" };
  });