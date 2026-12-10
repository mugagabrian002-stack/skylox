// A rejected field arrives from the server as a serialized validation list.
// People should never be shown that, so it becomes one plain sentence.
export function humanizeError(error, fallback) {
  const raw = typeof error === "string" ? error : error?.message ?? "";
  const message = String(raw).trim();
  if (!message) return fallback;

  if (message.startsWith("[") || message.startsWith("{")) {
    try {
      const parsed = JSON.parse(message);
      const issues = Array.isArray(parsed) ? parsed : [parsed];
      const field = issues.find((issue) => issue?.path?.length)?.path[0];
      if (field) {
        const label = String(field).replaceAll("_", " ");
        return `Please check the ${label} field and try again.`;
      }
    } catch {
      // Not JSON after all: fall through to the fallback sentence.
    }
    return fallback;
  }

  return message;
}