export function landingPublicURL() {
  const raw = import.meta.env.VITE_LANDING_PUBLIC_URL as string | undefined;
  return raw?.replace(/\/$/, "") || "http://localhost:3000";
}
