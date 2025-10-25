// Raw value from env (may include trailing slash)
const RAW_API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

// Normalized base without trailing slashes (safe to concat)
export const API_BASE = String(RAW_API_URL).replace(/\/+$|\/+/g, (m) =>
  m.replace(/\/+$/g, "")
);

export const config = {
  // keep original raw value for compatibility, but prefer API_BASE for building URLs
  apiUrl: RAW_API_URL,
  timeout: 10000,
  environment: import.meta.env.MODE || "development",
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const;

/**
 * Build a full API URL ensuring exactly one slash between base and path.
 * Usage: api('/health') or api('tickets')
 */
export const api = (path: string) => {
  const p = String(path || "").replace(/^\/+/, "");
  return `${API_BASE}/${p}`;
};
