import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { db } from "@/lib/supabase.server";
import { isSuperAdmin } from "@/lib/super-admin";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const RECOVERY_PREFIX = "RECOVERY:";
const RECOVERY_HOURS = 24;

function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  const raw = Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join("");
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8)}`;
}

function normalizeCode(value) {
  return String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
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

async function logEvent(entry) {
  try {
    await db.insert("access_logs", entry);
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------ super admin */

export const searchRecoveryProfiles = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ query: z.string().trim().min(2).max(80) }))
  .handler(async ({ data, context }) => {
    if (!isSuperAdmin(context.user)) return { status: "forbidden", results: [] };

    const term = data.query.replace(/[^A-Za-z0-9 '\-]/g, "").trim();
    if (!term) return { status: "ok", results: [] };

    const [byId, byName, cards] = await Promise.all([
      db.select("health_profiles", { health_id: `eq.${term.toUpperCase()}`, limit: 5 }),
      db.select("health_profiles", { full_name: `ilike.*${term}*`, order: "created_at.desc", limit: 10 }),
      db.select("patient_cards", { select: "profile_id,status", limit: 1000 })
    ]);

    const seen = new Set();
    const profiles = [...byId, ...byName].filter((profile) => {
      if (seen.has(profile.id)) return false;
      seen.add(profile.id);
      return true;
    });

    const activeCards = cards.reduce((acc, card) => {
      if (card.status === "active") acc[card.profile_id] = (acc[card.profile_id] ?? 0) + 1;
      return acc;
    }, {});

    return {
      status: "ok",
      results: profiles.slice(0, 8).map((profile) => ({
        id: profile.id,
        fullName: profile.full_name ?? "",
        healthId: profile.health_id ?? "",
        verified: Boolean(profile.verified),
        emergencySharing: Boolean(profile.public_emergency_enabled),
        activeCards: activeCards[profile.id] ?? 0
      }))
    };
  });

// A lost account is frozen: every card and scan code stops working and the
// emergency summary is no longer shared until the person turns it back on.
export const freezeProfileAccess = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      profile_id: z.string().uuid(),
      reason: z.string().max(300).optional().default("")
    })
  )
  .handler(async ({ data, context }) => {
    if (!isSuperAdmin(context.user)) return { status: "forbidden" };

    const rows = await db.select("health_profiles", { id: `eq.${data.profile_id}`, limit: 1 });
    const profile = rows[0];
    if (!profile) return { status: "not_found" };

    const now = new Date().toISOString();
    await db.update(
      "patient_cards",
      { profile_id: `eq.${profile.id}`, status: "eq.active" },
      { status: "revoked", revoked_at: now }
    );
    await db.update(
      "patient_qr_tokens",
      { profile_id: `eq.${profile.id}`, revoked_at: "is.null" },
      { revoked_at: now }
    );
    await db.update(
      "health_profiles",
      { id: `eq.${profile.id}` },
      { public_emergency_enabled: false, updated_at: now }
    );
    await logEvent({
      profile_id: profile.id,
      action: "revoke",
      purpose: "other",
      reason: `Account frozen by the super admin${data.reason ? `: ${data.reason}` : ""}`
    });

    return { status: "ok" };
  });

// A one-time code, handed over in person, moves the record to a new account.
// Only its hash is stored, inside the audit entry, and it expires in a day.
export const issueRecoveryCode = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ profile_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    if (!isSuperAdmin(context.user)) return { status: "forbidden" };

    const rows = await db.select("health_profiles", { id: `eq.${data.profile_id}`, limit: 1 });
    const profile = rows[0];
    if (!profile) return { status: "not_found" };

    const code = randomCode();
    const expiresAt = new Date(Date.now() + RECOVERY_HOURS * 3600 * 1000).toISOString();
    const logged = await logEvent({
      profile_id: profile.id,
      action: "update",
      purpose: "other",
      reason: `${RECOVERY_PREFIX}${JSON.stringify({
        hash: await sha256Hex(normalizeCode(code)),
        expires_at: expiresAt,
        used: false
      })}`
    });
    if (!logged) return { status: "failed" };

    return {
      status: "ok",
      code,
      expiresAt,
      fullName: profile.full_name ?? "",
      healthId: profile.health_id ?? ""
    };
  });

/* --------------------------------------------------------------- patient */

// The person opens a fresh account, then enters their Ubuzima ID and the code
// the super admin gave them: the record is linked to the new account and the
// code can never be used again.
export const redeemRecoveryCode = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      health_id: z.string().trim().min(4).max(60),
      code: z.string().trim().min(6).max(40)
    })
  )
  .handler(async ({ data, context }) => {
    const rows = await db.select("health_profiles", {
      health_id: `eq.${data.health_id.toUpperCase()}`,
      limit: 1
    });
    const profile = rows[0];
    if (!profile) return { status: "invalid" };

    const logs = await db.select("access_logs", {
      profile_id: `eq.${profile.id}`,
      action: "eq.update",
      order: "created_at.desc",
      limit: 50
    });

    const hash = await sha256Hex(normalizeCode(data.code));
    let match = null;
    for (const entry of logs) {
      const reason = String(entry.reason ?? "");
      if (!reason.startsWith(RECOVERY_PREFIX)) continue;
      try {
        const meta = JSON.parse(reason.slice(RECOVERY_PREFIX.length));
        if (meta.hash === hash) {
          match = { entry, meta };
          break;
        }
      } catch {
        // Not a recovery entry.
      }
    }

    if (!match) return { status: "invalid" };
    if (match.meta.used) return { status: "used" };
    if (new Date(match.meta.expires_at) < new Date()) return { status: "expired" };

    const ownerId = await userUuid(context.user.id);
    const mine = await db.select("health_profiles", {
      owner_id: `eq.${ownerId}`,
      select: "id",
      limit: 1
    });
    if (mine.length > 0) return { status: "has_profile" };

    await db.update(
      "health_profiles",
      { id: `eq.${profile.id}` },
      { owner_id: ownerId, updated_at: new Date().toISOString() }
    );
    await db.update(
      "access_logs",
      { id: `eq.${match.entry.id}` },
      { reason: `${RECOVERY_PREFIX}${JSON.stringify({ ...match.meta, used: true })}` }
    );
    await logEvent({
      profile_id: profile.id,
      actor_user_id: ownerId,
      action: "update",
      purpose: "other",
      reason: "Record moved to a new account with a recovery code"
    });

    return { status: "ok", healthId: profile.health_id };
  });