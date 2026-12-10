import { secrets } from "base44:runtime";

// The app's Supabase project. Private tables are only ever read or written by
// this server module with the service role key; the browser never receives it.
// The app's Supabase project. Private tables are only ever read or written by
// this server module with the service role key; the browser never receives it.
export const PROJECT_REF = "uqblawsvyxobhikbgaer";

// The project URL comes from the SUPABASE_URL secret, so the address the app
// calls is always the project that issued the service role key. The constant
// above is only a fallback for when that secret is missing.
function baseUrl() {
  const configured = String(secrets.get("SUPABASE_URL") ?? "").trim().replace(/\/+$/, "");
  if (configured.startsWith("https://")) return configured;
  return `https://${PROJECT_REF}.supabase.co`;
}

function serviceKey() {
  const key = secrets.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!key) throw new Error("The Supabase server key is not configured.");
  return key;
}

async function request(path, init = {}) {
  const key = serviceKey();
  const response = await fetch(`${baseUrl()}/rest/v1${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(init.headers ?? {})
    }
  });
  const text = await response.text();
  if (!response.ok) {
    const error = new Error(readableError(response.status, text));
    error.status = response.status;
    throw error;
  }
  return text ? JSON.parse(text) : null;
}

function readableError(status, text) {
  if (status === 401) return "The database rejected the server key. Check the Supabase service role key.";
  if (status === 404 && !text.includes('"message"'))
    return "The health database is missing a table this page needs (404). Check that the app points at the right Supabase project.";
  try {
    const body = JSON.parse(text);
    return body.message || body.hint || `Database error ${status}`;
  } catch {
    return `Database error ${status}`;
  }
}

function queryString(params = {}) {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(name, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

// Filters use PostgREST syntax, e.g. { owner_id: "eq.<id>", order: "created_at.desc", limit: 1 }
export const db = {
  select: (table, params = {}) => request(`/${table}${queryString(params)}`),
  insert: (table, rows) =>
    request(`/${table}`, { method: "POST", body: JSON.stringify(rows) }),
  update: (table, params, patch) =>
    request(`/${table}${queryString(params)}`, { method: "PATCH", body: JSON.stringify(patch) }),
  remove: (table, params) => request(`/${table}${queryString(params)}`, { method: "DELETE" }),
  rpc: (name, args) => request(`/rpc/${name}`, { method: "POST", body: JSON.stringify(args) })
};