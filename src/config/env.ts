export const config = {
  apiUrl: import.meta.env.VITE_API_URL || "http://localhost:3000",
  timeout: 10000,
  environment: import.meta.env.MODE || "development",
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const;

export const api = (path: string) =>
  `${config.apiUrl}${path.startsWith("/") ? path : `/${path}`}`;
