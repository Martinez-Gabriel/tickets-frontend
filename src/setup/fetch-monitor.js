import { setServerDown } from "../utils/serverStatus";
import { config } from "../config/env";

// Monitor configuration
const FAILURE_THRESHOLD = 3; // consecutive failures to mark offline
const RESET_ON_SUCCESS = true; // reset failure counter on successful response

let failCount = 0;

// Keep original fetch
const originalFetch = typeof window !== "undefined" && window.fetch ? window.fetch.bind(window) : null;

function isServerErrorResponse(res) {
  return res && typeof res.status === "number" && res.status >= 500 && res.status < 600;
}

function shouldMonitor(url) {
  try {
    const apiBase = (config.apiUrl || "").replace(/\/$/, "");
    if (!apiBase) return true; // if no api base configured, monitor everything
    const reqUrl = new URL(url, window.location.href).href.replace(/\/$/, "");
    // normalize both and check startsWith
    return reqUrl.startsWith(apiBase);
  } catch (e) {
    // if URL parsing fails, play safe and monitor it
    return true;
  }
}

if (originalFetch) {
  window.fetch = async function monitoredFetch(input, init) {
    // determine href
    let href;
    try {
      if (typeof input === "string") href = input;
      else if (input && input.url) href = input.url;
      else href = String(input);
    } catch (e) {
      href = "";
    }

    const monitorThis = shouldMonitor(href);

    if (!monitorThis) {
      // passthrough for 3rd-party resources
      return originalFetch(input, init);
    }

    try {
      const res = await originalFetch(input, init);

      if (isServerErrorResponse(res)) {
        failCount++;
      } else {
        if (RESET_ON_SUCCESS) failCount = 0;
        // if we get a successful response, ensure serverDown is false
        setServerDown(false);
      }

      if (failCount >= FAILURE_THRESHOLD) {
        setServerDown(true);
      }

      return res;
    } catch (err) {
      // network error / CORS / DNS / aborted requests
      failCount++;
      if (failCount >= FAILURE_THRESHOLD) setServerDown(true);
      throw err;
    }
  };
}
