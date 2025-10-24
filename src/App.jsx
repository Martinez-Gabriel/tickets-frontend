import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import HomePage from "./pages/HomePage";
import ScannerPage from "./pages/ScannerPage";
import OfflinePage from "./pages/OfflinePage";
import { api } from "./config/env";

export default function App() {
  const [serverDown, setServerDown] = useState(false);

  useEffect(() => {
    let mounted = true;

    const checkHealth = async () => {
      const controller = new AbortController();
      try {
        const timeout = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(api("/health"), { signal: controller.signal });
        clearTimeout(timeout);
        if (!mounted) return;
        if (!res.ok) setServerDown(true);
        else setServerDown(false);
      } catch (err) {
        if (!mounted) return;
        setServerDown(true);
      }
    };

    // initial check
    checkHealth();

    // periodic re-check every 12s so the app can recover when the backend is back
    const iv = setInterval(checkHealth, 12000);

    return () => {
      mounted = false;
      clearInterval(iv);
    };
  }, []);

  // If server is down, show offline page regardless of route so users don't interact with failing API
  if (serverDown) return <OfflinePage />;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/martware-scanner" element={<ScannerPage />} />
        <Route path="/offline" element={<OfflinePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
