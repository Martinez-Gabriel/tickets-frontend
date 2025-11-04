export const AUTH_KEY = "app_auth";

export async function login(email, password) {
  // ensure the base url ends with no slash and we add the route with leading slash
  const base = import.meta.env.VITE_API_URL || "http://localhost:3000";
  const res = await fetch(`${base.replace(/\/+$/g, "")}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email, password }),
    // allow servers that set a session cookie on login
    credentials: "include",
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => null);
    throw new Error(txt || `HTTP ${res.status}`);
  }

  const json = await res.json();
  // accept multiple token names coming from different backends (camelCase or snake_case)
  let token = json.token || json.accessToken || json.access_token || json.jwt || null;
  // also try to read Authorization header if backend returns it there
  try {
    const authHeader = res.headers.get("authorization") || res.headers.get("Authorization");
    if (!token && authHeader && typeof authHeader === "string") {
      const m = authHeader.match(/Bearer\s+(.+)/i);
      if (m) token = m[1];
    }
  } catch (e) {
    /* ignore header parsing errors */
  }

  // expected either { role } or nested in user
  let role = json.role || (json.user && json.user.role) || null;
  let user = json.user || null;

  // helper: try to decode JWT payload safely (browser environment)
  const tryDecodeJwt = (t) => {
    try {
      const part = String(t).split('.')[1];
      if (!part) return null;
      const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
      // atob might throw for invalid input
      const jsonStr = decodeURIComponent(
        atob(b64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonStr);
    } catch (e) {
      return null;
    }
  };

  // If token present and role missing, try to decode role from JWT before calling /auth/me
  if (!role && token) {
    const payloadFromToken = tryDecodeJwt(token);
    if (payloadFromToken) {
      role = payloadFromToken.role || payloadFromToken.roles || role;
      // some backends put user info in the token
      if (!user && payloadFromToken.user) user = payloadFromToken.user;
      if (!user && payloadFromToken.name) user = { name: payloadFromToken.name };
    }
  }

  // If the login response still didn't include role, try to fetch /auth/me.
  // This covers token-in-cookie or server-side sessions. We send Authorization if we have a token,
  // and include credentials to allow cookie-based sessions.
  if (!role) {
    try {
      const meRes = await fetch(`${base.replace(/\/+$/g, "")}/auth/me`, {
        method: "GET",
        headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        credentials: "include",
      });
      if (meRes.ok) {
        const meJson = await meRes.json();
        role = meJson.role || (meJson.user && meJson.user.role) || role;
        user = user || meJson.user || null;
      }
    } catch (e) {
      // ignore errors and fall back to default
      // console.warn('authService: /auth/me failed', e);
    }
  }

  const payload = {
    token: token || null,
    role: role || "user",
    user,
  };
  // Debugging aid: if we still have no token and role is defaulted, log server responses
  if (!token && (!role || role === "user")) {
    // eslint-disable-next-line no-console
    console.warn("authService.login: no token obtained and role defaulted; login response:", json);
  }
  localStorage.setItem(AUTH_KEY, JSON.stringify(payload));
  return payload;
}

export function logout() {
  localStorage.removeItem(AUTH_KEY);
}

export async function logoutRequest() {
  try {
    const auth = getAuth();
    const token = auth?.token;
    const res = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:3000"}/auth/logout`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({}),
      // include credentials in case server uses cookie-based sessions
      credentials: token ? "omit" : "include",
    });
    // ignore server response; do not throw to ensure client is cleaned
    try {
      await res.json();
    } catch (e) {
      // ignore parse errors
    }
  } catch (e) {
    // network errors ignored - still remove local session
  } finally {
    logout();
  }
}

export function getAuth() {
  try {
    const v = localStorage.getItem(AUTH_KEY);
    return v ? JSON.parse(v) : null;
  } catch (e) {
    return null;
  }
}

export function isAdmin() {
  const a = getAuth();
  return a && a.role === "admin";
}
