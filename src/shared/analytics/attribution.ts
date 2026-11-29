const STORAGE_KEY = "quizelive.attribution";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

function cookieValue(name: string) {
  const prefix = `${name}=`;
  const cookie = document.cookie.split("; ").find((item) => item.startsWith(prefix));
  return cookie?.slice(prefix.length);
}

function storedVisitId() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const stored = raw ? (JSON.parse(raw) as { visitId?: unknown }) : null;
    if (isUuid(stored?.visitId)) return stored.visitId;
  } catch {
    // Fall through to the shared-domain cookie.
  }
  const fromCookie = cookieValue("quizelive_visit_id");
  return isUuid(fromCookie) ? fromCookie : undefined;
}

export function registrationVisitId() {
  const fromQuery = new URLSearchParams(window.location.search).get("visit_id");
  const visitId = isUuid(fromQuery) ? fromQuery : storedVisitId();
  if (!visitId) return undefined;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ visitId }));
  } catch {
    // The current registration request still has the identifier.
  }
  return visitId;
}
