import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import HomePage from "./pages/HomePage";
import ScannerPage from "./pages/ScannerPage";
import OfflinePage from "./pages/OfflinePage";
import StatsPage from "./pages/StatsPage";
import { api } from "./config/env";

export default function App() {
  const [serverDown, setServerDown] = useState(false);

  useEffect(() => {
    let mounted = true;
    let failCount = 0;
    const FAILURE_THRESHOLD = 2;
    const POLL_INTERVAL_MS = 5000;
    const rawBase =
      (typeof window !== "undefined" &&
        window.__ENV &&
        window.__ENV.VITE_API_URL) ||
      import.meta.env.VITE_API_URL ||
      "http://localhost:3000";
    const API_BASE_SAFE = String(rawBase).replace(/\/\/+$/, "");
    const HEALTH_URL = `${API_BASE_SAFE}/health`;

    const checkHealth = async () => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3000);
        const res = await fetch(HEALTH_URL, {
          signal: controller.signal,
          cache: "no-store",
        });
        clearTimeout(timeout);

        if (!mounted) return;

        if (res.ok) {
          failCount = 0;
          setServerDown(false);
        } else {
          failCount++;
          if (failCount >= FAILURE_THRESHOLD) setServerDown(true);
        }
      } catch (err) {
        // network error, timeout, CORS, etc.
        failCount++;
        if (failCount >= FAILURE_THRESHOLD) setServerDown(true);
      }
    };

    // initial check and interval
    checkHealth();
    const id = setInterval(checkHealth, POLL_INTERVAL_MS);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  // If server is down, show offline page regardless of route so users don't interact with failing API
  if (serverDown) return <OfflinePage />;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/martware-scanner" element={<ScannerPage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="/offline" element={<OfflinePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
