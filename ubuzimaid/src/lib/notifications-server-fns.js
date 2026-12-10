import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { isNationalAdmin } from "@/lib/super-admin";

// Notices are routed to one person: the administrator who issued the invitation,
// or the national privacy administrators for a break-glass alert. Nobody sees a
// notice that was not addressed to them.

function mapNotification(row) {
  return {
    id: row.id,
    kind: row.kind ?? "clinician_joined",
    fullName: row.full_name ?? "",
    email: row.email ?? "",
    facility: row.facility_name ?? "",
    roleTitle: row.role_title ?? "",
    verificationStatus: row.verification_status ?? "",
    detail: row.detail ?? "",
    read: Boolean(row.read),
    createdAt: row.created_date ?? ""
  };
}

function pageItems(page) {
  if (!page) return [];
  return Array.isArray(page) ? page : page?.items ?? [];
}

async function myNotifications(base44, user) {
  const rows = pageItems(
    await base44.asServiceRole.entities.AdminNotification.list({
      sort: "-created_date",
      limit: 60
    })
  );
  return rows.filter((row) => {
    if (row.recipient_id) return row.recipient_id === user.id;
    // Unaddressed notices are the national oversight queue: break-glass alerts
    // and records created before routing existed.
    return isNationalAdmin(user);
  });
}

export const listNotifications = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const rows = await myNotifications(context.getBase44(), context.user);
    return {
      status: "ok",
      unread: rows.filter((row) => !row.read).length,
      notifications: rows.map(mapNotification)
    };
  });

export const markNotificationsRead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const rows = await myNotifications(base44, context.user);
    const unread = rows.filter((row) => !row.read);
    if (unread.length > 0) {
      await base44.asServiceRole.entities.AdminNotification.bulkUpdate(
        unread.map((row) => ({ id: row.id, read: true }))
      );
    }
    return { status: "ok" };
  });

// Called by the invitation flow once an invitation has been accepted. The
// notice names the person, the role and the facility, never a patient.
export async function notifyJoin(base44, { invite, user, facilityName, roleTitle, verificationStatus }) {
  const recipientId = await resolveRecipient(base44, invite);
  try {
    await base44.asServiceRole.entities.AdminNotification.create({
      kind: invite.kind === "facility_admin" ? "facility_admin_joined" : "clinician_joined",
      recipient_id: recipientId,
      recipient_email: invite.created_by || "",
      full_name: user.full_name || user.email || "",
      email: user.email || "",
      facility_id: invite.facility_id || "",
      facility_name: facilityName || invite.facility_name || "",
      role_title: roleTitle || "",
      verification_status: verificationStatus || "",
      invite_id: invite.id || "",
      read: false
    });
  } catch {
    // A missing notice must never undo access that was just granted.
  }
}

async function resolveRecipient(base44, invite) {
  const email = String(invite.created_by || "").trim().toLowerCase();
  if (!email) return "";
  try {
    const users = await base44.asServiceRole.entities.User.filter({ email });
    return users[0]?.id ?? "";
  } catch {
    return "";
  }
}