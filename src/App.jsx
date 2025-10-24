import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import HomePage from "./pages/HomePage";
import ScannerPage from "./pages/ScannerPage";
import OfflinePage from "./pages/OfflinePage";
import StatsPage from "./pages/StatsPage";
import { subscribeServerStatus } from "./utils/serverStatus";

export default function App() {
  const [serverDown, setServerDown] = useState(false);

  useEffect(() => {
    // subscribe to the global server status (updated by fetch-monitor)
    const unsubscribe = subscribeServerStatus((v) => setServerDown(!!v));
    return unsubscribe;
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
