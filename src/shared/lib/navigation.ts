export function safeNextPath(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return undefined;
  }

  try {
    const base = "https://admin.quizlive.invalid";
    const url = new URL(value, base);
    if (url.origin !== base) return undefined;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return undefined;
  }
}

export function authSearch(search: Record<string, unknown>): { next?: string; [key: string]: unknown } {
  const next = safeNextPath(search.next);
  return next ? { next } : {};
}
