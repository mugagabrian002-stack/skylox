// The super admin is identified by the account email, so the authority never
// depends on the app role or on a hospital assignment. Account recovery stays
// reserved for these accounts; the checks run on the server for every action.
export const SUPER_ADMIN_EMAILS = ["mugagabrian002@gmail.com"];

export function isSuperAdminEmail(email) {
  return SUPER_ADMIN_EMAILS.includes(String(email ?? "").trim().toLowerCase());
}

export function isSuperAdmin(user) {
  return isSuperAdminEmail(user?.email);
}

// National administration: the built-in admin role, or the super admin account
// even when its role was never set.
export function isNationalAdmin(user) {
  return Boolean(user) && (user.role === "admin" || isSuperAdminEmail(user.email));
}