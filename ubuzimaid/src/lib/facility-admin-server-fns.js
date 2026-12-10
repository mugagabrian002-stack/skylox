import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { db } from "@/lib/supabase.server";
import { isNationalAdmin } from "@/lib/super-admin";

// A hospital administrator is an app user assigned to one facility. The
// assignment lives with the app account; the health data stays in Supabase.
async function assignmentFor(base44, userId) {
  const rows = await base44.entities.FacilityAdmin.filter({ user_id: userId });
  return rows[0] ?? null;
}

async function myFacility(context) {
  const assignment = await assignmentFor(context.getBase44(), context.user.id);
  if (!assignment) return null;
  const rows = await db.select("facilities", {
    id: `eq.${assignment.facility_id}`,
    select: "id,name,type,district",
    limit: 1
  });
  return rows[0] ? { assignment, facility: rows[0] } : null;
}

function mapStaff(row) {
  return {
    id: row.id,
    fullName: row.full_name ?? "",
    email: row.email ?? "",
    roleTitle: row.role_title ?? "",
    license: row.license_number ?? "",
    status: row.status ?? "pending",
    reviewedBy: row.reviewed_by ?? "",
    reviewedAt: row.reviewed_at ?? "",
    createdAt: row.created_at ?? ""
  };
}

async function facilityRows(base44) {
  const page = await base44.asServiceRole.entities.FacilityAdmin.list({
    sort: "-created_date",
    limit: 200
  });
  return Array.isArray(page) ? page : page?.items ?? [];
}

function mapAssignment(row) {
  return {
    id: row.id,
    userId: row.user_id ?? "",
    email: row.email ?? "",
    fullName: row.full_name ?? "",
    facilityId: row.facility_id ?? "",
    facilityName: row.facility_name ?? ""
  };
}

/* ------------------------------------------------------------- hospital admin */

export const getMyFacilityAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const mine = await myFacility(context);
    return mine ? { facility: mine.facility } : null;
  });

async function facilityById(facilityId) {
  const rows = await db.select("facilities", {
    id: `eq.${facilityId}`,
    select: "id,name,type,district",
    limit: 1
  });
  return rows[0] ?? null;
}

// A hospital administrator sees their own facility. The super admin has no
// facility of their own, so they choose one and work on it from this page.
export const listFacilityStaff = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ facility_id: z.string().uuid().optional() }))
  .handler(async ({ data, context }) => {
    const mine = await myFacility(context);
    if (!mine && !isNationalAdmin(context.user)) return { status: "not_authorized" };

    const facility = mine?.facility ?? (data?.facility_id ? await facilityById(data.facility_id) : null);
    if (!facility) {
      const facilities = await db.select("facilities", {
        select: "id,name,type,district",
        order: "name.asc",
        limit: 200
      });
      return { status: "choose", facilities };
    }

    const rows = await db.select("clinician_access", {
      facility_id: `eq.${facility.id}`,
      order: "created_at.desc",
      limit: 200
    });

    return { status: "ok", facility, staff: rows.map(mapStaff) };
  });

// Scoped to the caller's own facility, so one hospital can never approve or
// reject a request that belongs to another.
export const reviewFacilityStaff = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().uuid(),
      status: z.enum(["approved", "rejected"]),
      facility_id: z.string().uuid().optional()
    })
  )
  .handler(async ({ data, context }) => {
    const mine = await myFacility(context);
    const facilityId = mine?.facility.id ?? (isNationalAdmin(context.user) ? data.facility_id : null);
    if (!facilityId) return { status: "not_authorized" };

    const rows = await db.update(
      "clinician_access",
      { id: `eq.${data.id}`, facility_id: `eq.${facilityId}` },
      {
        status: data.status,
        reviewed_by: context.user.full_name || context.user.email || "",
        reviewed_at: new Date().toISOString()
      }
    );

    return rows.length === 0 ? { status: "not_found" } : { status: "ok" };
  });

// One facility's staff, for the national administrator looking at a facility.
export const listStaffForFacility = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ facility_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    if (!isNationalAdmin(context.user)) return { status: "forbidden", staff: [] };
    const rows = await db.select("clinician_access", {
      facility_id: `eq.${data.facility_id}`,
      order: "created_at.desc",
      limit: 200
    });
    return { status: "ok", staff: rows.map(mapStaff) };
  });

/* --------------------------------------------------------------- national admin */

export const listFacilityAdmins = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (!isNationalAdmin(context.user)) return { status: "forbidden", assignments: [] };
    const rows = await facilityRows(context.getBase44());
    return { status: "ok", assignments: rows.map(mapAssignment) };
  });

export const assignFacilityAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ email: z.string().min(5).max(160), facility_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    if (!isNationalAdmin(context.user)) return { status: "forbidden" };

    const facilities = await db.select("facilities", {
      id: `eq.${data.facility_id}`,
      select: "id,name",
      limit: 1
    });
    const facility = facilities[0];
    if (!facility) return { status: "invalid_facility" };

    const base44 = context.getBase44();
    const email = data.email.trim().toLowerCase();
    const users = await base44.asServiceRole.entities.User.filter({ email });
    const user = users[0];
    if (!user) return { status: "user_not_found" };

    const payload = {
      user_id: user.id,
      email: user.email || email,
      full_name: user.full_name || "",
      facility_id: facility.id,
      facility_name: facility.name,
      assigned_by: context.user.email || ""
    };

    const existing = await base44.asServiceRole.entities.FacilityAdmin.filter({ user_id: user.id });
    const record = existing[0]
      ? await base44.asServiceRole.entities.FacilityAdmin.update(existing[0].id, payload)
      : await base44.asServiceRole.entities.FacilityAdmin.create(payload);

    return { status: "ok", assignment: mapAssignment(record) };
  });

export const removeFacilityAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    if (!isNationalAdmin(context.user)) return { status: "forbidden" };
    await context.getBase44().asServiceRole.entities.FacilityAdmin.delete(data.id);
    return { status: "ok" };
  });

/* --------------------------------------------------------------- staff search */

const EMPTY_COUNTS = {
  total: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
  credentialPending: 0,
  credentialVerified: 0
};

// The professional credential lives with the app account, the facility
// membership with the health database, so the two are matched on the email the
// person applied with. A verified credential wins over a later resubmission.
function credentialMap(records) {
  const map = new Map();
  for (const record of records) {
    const key = String(record.email ?? "").trim().toLowerCase();
    if (!key) continue;
    const status = record.status ?? "pending";
    if (!map.has(key) || status === "verified") map.set(key, status);
  }
  return map;
}

async function allCredentials(base44) {
  try {
    const page = await base44.asServiceRole.entities.ProfessionalCredential.list({
      sort: "-created_date",
      limit: 500
    });
    return Array.isArray(page) ? page : page?.items ?? [];
  } catch {
    return [];
  }
}

// One query for the staff list, the counts and the search. A hospital
// administrator is pinned to their own facility here, not only in the UI, so a
// forged facility id cannot widen their scope. The national administrator may
// search one facility or all of them.
export const searchStaff = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      query: z.string().max(80).optional().default(""),
      status: z.enum(["all", "pending", "approved", "rejected"]).optional().default("all"),
      facility_id: z.string().uuid().optional()
    })
  )
  .handler(async ({ data, context }) => {
    const mine = await myFacility(context);
    const national = isNationalAdmin(context.user);

    if (!mine && !national) {
      return {
        status: "not_authorized",
        staff: [],
        counts: EMPTY_COUNTS,
        facilities: [],
        facility: null,
        scope: "none"
      };
    }

    const facilities = await db.select("facilities", {
      select: "id,name,type,district",
      order: "name.asc",
      limit: 200
    });

    const chosen = mine?.facility ?? facilities.find((item) => item.id === data.facility_id) ?? null;
    const scope = national ? "national" : "facility";
    const allowed = national
      ? chosen
        ? [chosen.id]
        : facilities.map((item) => item.id)
      : [chosen.id];

    if (allowed.length === 0) {
      return { status: "ok", staff: [], counts: EMPTY_COUNTS, facilities, facility: chosen, scope };
    }

    const rows = await db.select("clinician_access", {
      facility_id: `in.(${allowed.join(",")})`,
      order: "created_at.desc",
      limit: 500
    });

    const names = Object.fromEntries(facilities.map((item) => [item.id, item.name]));
    const credentials = credentialMap(await allCredentials(context.getBase44()));

    const staff = rows.map((row) => ({
      ...mapStaff(row),
      facilityId: row.facility_id ?? "",
      facilityName: names[row.facility_id] ?? "",
      credentialStatus: credentials.get(String(row.email ?? "").toLowerCase()) ?? "none"
    }));

    const counts = {
      total: staff.length,
      pending: staff.filter((item) => item.status === "pending").length,
      approved: staff.filter((item) => item.status === "approved").length,
      rejected: staff.filter((item) => item.status === "rejected").length,
      credentialPending: staff.filter((item) => item.credentialStatus === "pending").length,
      credentialVerified: staff.filter((item) => item.credentialStatus === "verified").length
    };

    const needle = data.query.trim().toLowerCase();
    const matches = staff.filter((item) => {
      if (data.status !== "all" && item.status !== data.status) return false;
      if (!needle) return true;
      return [item.fullName, item.email, item.roleTitle, item.facilityName]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });

    return {
      status: "ok",
      scope,
      facility: chosen,
      facilities: national ? facilities : [],
      counts,
      staff: matches,
      query: data.query,
      filter: data.status
    };
  });