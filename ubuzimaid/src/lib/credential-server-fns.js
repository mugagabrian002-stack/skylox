import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { isNationalAdmin } from "@/lib/super-admin";

// Professional verification. A facility can ask for a licence check, but only a
// national administrator closes it, and the outcome is stored with the verifier,
// the date and the evidence reference.

function pageItems(page) {
  if (!page) return [];
  return Array.isArray(page) ? page : page?.items ?? [];
}

function mapCredential(row) {
  return {
    id: row.id,
    userId: row.user_id ?? "",
    fullName: row.full_name ?? "",
    email: row.email ?? "",
    facilityId: row.facility_id ?? "",
    facilityName: row.facility_name ?? "",
    roleTitle: row.role_title ?? "other",
    registrationNumber: row.registration_number ?? "",
    issuingAuthority: row.issuing_authority ?? "",
    evidenceRef: row.evidence_ref ?? "",
    status: row.status ?? "pending",
    verifiedBy: row.verified_by ?? "",
    verifiedAt: row.verified_at ?? "",
    createdAt: row.created_date ?? ""
  };
}

export const listCredentials = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (!isNationalAdmin(context.user)) return { status: "forbidden", rows: [] };
    const rows = pageItems(
      await context.getBase44().asServiceRole.entities.ProfessionalCredential.list({
        sort: "-created_date",
        limit: 200
      })
    );
    return { status: "ok", rows: rows.map(mapCredential) };
  });

export const reviewCredential = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1),
      status: z.enum(["verified", "rejected", "suspended"]),
      registration_number: z.string().max(120).optional().default(""),
      issuing_authority: z.string().max(160).optional().default(""),
      evidence_ref: z.string().max(300).optional().default(""),
      note: z.string().max(400).optional().default("")
    })
  )
  .handler(async ({ data, context }) => {
    if (!isNationalAdmin(context.user)) return { status: "forbidden" };

    const base44 = context.getBase44();
    const existing = await base44.asServiceRole.entities.ProfessionalCredential.get(data.id).catch(
      () => null
    );
    if (!existing) return { status: "not_found" };

    // A licence is never verified without a registration number and the
    // regulator that issued it, so the record can be audited later.
    if (data.status === "verified") {
      const number = String(data.registration_number || existing.registration_number || "").trim();
      const authority = String(data.issuing_authority || existing.issuing_authority || "").trim();
      if (number.length < 4 || authority.length < 3) {
        return { status: "details_required" };
      }
    }

    const updated = await base44.asServiceRole.entities.ProfessionalCredential.update(data.id, {
      status: data.status,
      registration_number: data.registration_number,
      issuing_authority: data.issuing_authority,
      evidence_ref: data.evidence_ref,
      verified_by: context.user.full_name || context.user.email || "",
      verified_at: new Date().toISOString(),
      note: data.note
    });

    // The person is told the outcome of their own verification.
    try {
      await base44.asServiceRole.entities.AdminNotification.create({
        kind: "credential_submitted",
        recipient_id: existing?.user_id || "",
        recipient_email: existing?.email || "",
        full_name: existing?.full_name || "",
        email: existing?.email || "",
        facility_id: existing?.facility_id || "",
        facility_name: existing?.facility_name || "",
        role_title: existing?.role_title || "",
        verification_status: data.status,
        detail:
          data.status === "verified"
            ? "Your professional licence was verified. Clinical access is open."
            : data.status === "suspended"
              ? "Your professional credential was suspended. Clinical access is closed."
              : "Your professional credential could not be verified.",
        read: false
      });
    } catch {
      // The decision stands even if the notice cannot be written.
    }

    return { status: "ok", credential: mapCredential(existing ? { ...existing, ...data } : {}) };
  });