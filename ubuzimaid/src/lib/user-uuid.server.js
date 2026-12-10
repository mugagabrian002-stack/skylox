// Base44 user ids are 24-character hex; the health tables key people by UUID.
// A deterministic pseudonymous UUID keeps every row linked to one person
// without storing the Base44 id itself in the health database.
const uuidCache = new Map();

export async function userUuid(userId) {
  if (uuidCache.has(userId)) return uuidCache.get(userId);
  const data = new TextEncoder().encode(`ubuzima-id:${userId}`);
  const digest = await crypto.subtle.digest("SHA-1", data);
  const bytes = new Uint8Array(digest).slice(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const uuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  uuidCache.set(userId, uuid);
  return uuid;
}