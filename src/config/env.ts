const RAW_API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export const API_BASE = String(RAW_API_URL).replace(/\/+$/g, "");

export const config = {
  apiUrl: RAW_API_URL,
  timeout: 10000,
  environment: import.meta.env.MODE || "development",
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const;

export const api = (path: string) => {
  const p = String(path || "").replace(/^\/+/, "");
  return `${API_BASE}/${p}`;
};
