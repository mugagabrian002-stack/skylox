import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { db } from "@/lib/supabase.server";
import { userUuid } from "@/lib/user-uuid.server";
import { isNationalAdmin } from "@/lib/super-admin";
import { notifyJoin } from "@/lib/notifications-server-fns";

// An invite link is a one-time key: it names one facility, works for one
// signed-in account, stops working after ten minutes and after the first
// successful redemption. Only the hash of the token is stored, so a link
// cannot be recovered from the database.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const INVITE_MINUTES = 10;

const ROLES = [
  "doctor",
  "nurse",
  "midwife",
  "pharmacist",
  "emergency_responder",
  "lab_technician",
  "other"
];

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  const raw = Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join("");
  return raw.match(/.{1,4}/g).join("-");
}

function normalizeToken(value) {
  return String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

async function hashToken(value) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(normalizeToken(value))
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function findInvite(base44, token) {
  const rows = await base44.asServiceRole.entities.FacilityInvite.filter(
    { token_hash: await hashToken(token) },
    { limit: 1 }
  );
  const list = Array.isArray(rows) ? rows : rows?.items ?? [];
  return list[0] ?? null;
}

// The verdict for one visitor, without spending the link.
function inspect(invite, user) {
  if (!invite) return { status: "invalid" };
  if (invite.revoked_at) return { status: "revoked" };
  if (invite.used_at) return { status: "used" };
  if (!invite.expires_at || new Date(invite.expires_at) <= new Date()) return { status: "expired" };

  const kind = invite.kind === "clinician" ? "clinician" : "facility_admin";
  const lockedEmail = String(invite.email ?? "").trim().toLowerCase();
  const myEmail = String(user.email ?? "").trim().toLowerCase();
  if (lockedEmail && lockedEmail !== myEmail) {
    return { status: "wrong_email", kind, facilityName: invite.facility_name ?? "" };
  }

  return {
    status: "ok",
    kind,
    roleTitle: invite.role_title ?? "",
    facilityName: invite.facility_name ?? "",
    emailLocked: Boolean(lockedEmail)
  };
}

// Administration of the facility, granted to the invited account.
async function bindFacilityAdmin(base44, user, invite) {
  const payload = {
    user_id: user.id,
    email: user.email || "",
    full_name: user.full_name || "",
    facility_id: invite.facility_id,
    facility_name: invite.facility_name || "",
    assigned_by: invite.created_by || ""
  };
  const existing = await base44.asServiceRole.entities.FacilityAdmin.filter({ user_id: user.id });
  if (existing[0]) {
    await base44.asServiceRole.entities.FacilityAdmin.update(existing[0].id, payload);
  } else {
    await base44.asServiceRole.entities.FacilityAdmin.create(payload);
  }
  return invite.facility_name || "";
}

// Growth tracking: the national administrator is told about every account that
// joins through an invitation link. Best effort, so a failed notice can never
// undo the access that was just granted.
// The notice goes to the administrator who issued this invitation, never to
// every administrator in the system.
async function recordJoin(base44, { kind, user, invite, facilityName, verificationStatus }) {
  await notifyJoin(base44, {
    invite: { ...invite, kind },
    user,
    facilityName,
    roleTitle: kind === "clinician" ? invite.role_title || "other" : "",
    verificationStatus
  });
}

const REGULATED = ["doctor", "nurse", "midwife", "pharmacist", "emergency_responder", "lab_technician"];

// An invited clinician joins the staff, but a regulated role opens a pending
// professional verification. Until a national administrator verifies the
// licence, the clinical record stays closed.
async function openCredentialCheck(base44, { user, invite, facilityName }) {
  if (!REGULATED.includes(invite.role_title || "")) return "";
  try {
    const existing = await base44.asServiceRole.entities.ProfessionalCredential.filter({
      user_id: user.id
    });
    if (existing[0]) return existing[0].status || "pending";
    await base44.asServiceRole.entities.ProfessionalCredential.create({
      user_id: user.id,
      full_name: user.full_name || user.email || "",
      email: user.email || "",
      facility_id: invite.facility_id,
      facility_name: facilityName || invite.facility_name || "",
      role_title: invite.role_title || "other",
      registration_number: "",
      status: "pending"
    });
    return "pending";
  } catch {
    return "pending";
  }
}

// Staff access for invited: the link carries the facility and the role the
// administrator picked, so the worker is approved without applying.
async function addStaff(context, invite) {
  const userId = await userUuid(context.user.id);
  const payload = {
    user_id: userId,
    full_name: context.user.full_name || context.user.email || "",
    email: context.user.email || "",
    facility_id: invite.facility_id,
    facility_name: invite.facility_name || "",
    role_title: invite.role_title || "other",
    license_number: "",
    status: "approved",
    reviewed_by: invite.created_by || "Administration",
    reviewed_at: new Date().toISOString()
  };

  const existing = await db.select("clinician_access", {
    user_id: `eq.${userId}`,
    limit: 1
  });
  if (existing[0]) {
    await db.update("clinician_access", { id: `eq.${existing[0].id}` }, payload);
  } else {
    await db.insert("clinician_access", payload);
  }

  const verificationStatus = await openCredentialCheck(context.getBase44(), {
    user: context.user,
    invite,
    facilityName: invite.facility_name || ""
  });

  return { facilityName: invite.facility_name || "", verificationStatus };
}

const tokenInput = z.object({ token: z.string().min(8).max(80) });

/* ------------------------------------------------------------- administrator */

export const createFacilityInvite = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      facility_id: z.string().uuid(),
      email: z.string().max(160).optional().default(""),
      kind: z.enum(["facility_admin", "clinician"]).optional().default("facility_admin"),
      role_title: z.enum(ROLES).optional().default("other")
    })
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    let facilityId = data.facility_id;

    if (!isNationalAdmin(context.user)) {
      // A hospital administrator invites health workers into their own facility
      // only, and can never create another hospital administrator: that is the
      // national administrator's decision alone.
      if (data.kind !== "clinician") return { status: "forbidden" };
      const mine = await base44.asServiceRole.entities.FacilityAdmin.filter({
        user_id: context.user.id
      });
      const assignment = mine[0];
      if (!assignment) return { status: "forbidden" };
      facilityId = assignment.facility_id;
    }

    const rows = await db.select("facilities", {
      id: `eq.${facilityId}`,
      select: "id,name",
      limit: 1
    });
    const facility = rows[0];
    if (!facility) return { status: "invalid_facility" };

    // A burst of links is either a mistake or an abuse: ten per issuer per
    // ten-minute window, then the issuer is asked to wait.
    const recent = await base44.asServiceRole.entities.FacilityInvite.filter(
      { created_by_id: context.user.id },
      { sort: "-created_date", limit: 25 }
    );
    const recentList = Array.isArray(recent) ? recent : recent?.items ?? [];
    const cutoff = Date.now() - INVITE_MINUTES * 60 * 1000;
    const inWindow = recentList.filter(
      (row) => new Date(row.created_date).getTime() > cutoff
    ).length;
    if (inWindow >= 10) return { status: "rate_limited" };

    const token = randomToken();
    const expiresAt = new Date(Date.now() + INVITE_MINUTES * 60 * 1000).toISOString();

    await base44.asServiceRole.entities.FacilityInvite.create({
      token_hash: await hashToken(token),
      kind: data.kind,
      role_title: data.kind === "clinician" ? data.role_title : "",
      facility_id: facility.id,
      facility_name: facility.name,
      email: String(data.email ?? "").trim().toLowerCase(),
      expires_at: expiresAt,
      created_by: context.user.email || "",
      created_by_id: context.user.id
    });

    return {
      status: "ok",
      kind: data.kind,
      roleTitle: data.role_title,
      token,
      path: `/invite/${token}`,
      facilityName: facility.name,
      expiresAt,
      minutes: INVITE_MINUTES
    };
  });

/* -------------------------------------------------------------- invitee */

// Shows what the link is for without consuming it, so the page can explain
// itself before the visitor presses the button.
export const getFacilityInvite = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(tokenInput)
  .handler(async ({ data, context }) =>
    inspect(await findInvite(context.getBase44(), data.token), context.user)
  );

export const redeemFacilityInvite = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(tokenInput)
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const invite = await findInvite(base44, data.token);
    const verdict = inspect(invite, context.user);
    if (verdict.status !== "ok") return verdict;

    const spent = await base44.asServiceRole.entities.FacilityInvite.update(invite.id, {
      used_at: new Date().toISOString(),
      used_by: context.user.id
    });
    // Whoever loses the race on a one-time link does not get the access.
    if (spent?.used_by && spent.used_by !== context.user.id) return { status: "used" };

    const joined =
      verdict.kind === "clinician"
        ? await addStaff(context, invite)
        : { facilityName: await bindFacilityAdmin(base44, context.user, invite), verificationStatus: "" };

    await recordJoin(base44, {
      kind: verdict.kind,
      user: context.user,
      invite,
      facilityName: joined.facilityName,
      verificationStatus: joined.verificationStatus
    });

    return {
      status: "ok",
      kind: verdict.kind,
      roleTitle: invite.role_title ?? "",
      facilityName: joined.facilityName,
      verificationStatus: joined.verificationStatus
    };
  });