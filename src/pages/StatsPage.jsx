import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ticketService } from "../services/ticketService";

export default function StatsPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    total: 0,
    paid: 0,
    unpaid: 0,
    inside: 0,
    outside: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const s = await ticketService.getStats();
      setStats(s);
    } catch (err) {
      setError(err?.message || "Error cargando estadísticas");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="page">
      <header className="hero">
        <div
          className="container"
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <h1 className="brand">Estadísticas</h1>
          <p className="subtitle">Resumen de ventas y afluencia</p>
          <div style={{ marginTop: 12 }}>
            <button
              aria-label="Ir a Scanner"
              className="pill-btn"
              onClick={() => navigate("/martware-scanner")}
              title="Ir a Scanner QR"
            >
              Scanner QR
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        <div className="form-card card" style={{ padding: 20 }}>
          <h2 style={{ marginTop: 0 }}>Resumen</h2>

          {loading ? (
            <div>Cargando...</div>
          ) : error ? (
            <div style={{ color: "#a64b6a" }}>{error}</div>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              <div className="ticket-detail">
                <span className="detail-label">Total de tickets:</span>
                <span className="detail-value">{stats.total}</span>
              </div>

              <div className="ticket-detail">
                <span className="detail-label">
                  Tickets pagados (isPaid = true):
                </span>
                <span className="detail-value">{stats.paid}</span>
              </div>

              <div className="ticket-detail">
                <span className="detail-label">
                  Tickets no pagados (isPaid = false):
                </span>
                <span className="detail-value">{stats.unpaid}</span>
              </div>

              <div className="ticket-detail">
                <span className="detail-label">
                  Personas adentro (isInside = true):
                </span>
                <span className="detail-value">{stats.inside}</span>
              </div>

              <div className="ticket-detail">
                <span className="detail-label">
                  Personas afuera (isInside = false):
                </span>
                <span className="detail-value">{stats.outside}</span>
              </div>

              <div
                style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}
              >
                <button className="pill-btn" onClick={load} disabled={loading}>
                  Actualizar
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="footer">
        <div className="container">
          <small>© {new Date().getFullYear()} MartWare Technologies</small>
        </div>
      </footer>
    </div>
  );
}
