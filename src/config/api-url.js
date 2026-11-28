export function isLocalApiUrl(value) {
  if (!value) return false;
  try {
    return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(value).hostname);
  } catch {
    return false;
  }
}

export function getApiBaseUrl(value) {
  const configured = value?.trim();
  if (!configured) return "/api";
  // Vite forwards this to the host machine's API, including for LAN visitors.
  return isLocalApiUrl(configured) ? "/api" : configured.replace(/\/$/, "");
}
