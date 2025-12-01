import React, { useEffect, useMemo, useState } from "react";
import { ticketService } from "../services/ticketService";
import Toast from "../components/Toast.jsx";
import { useNavigate, useLocation } from "react-router-dom";

export default function AccessPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [query, setQuery] = useState("");
  const [processingIds, setProcessingIds] = useState({});

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        // use the paid tickets endpoint
        const data = await ticketService.listPaid();
        if (!mounted) return;
        setTickets(data || []);
      } catch (err) {
        setToast({
          type: "error",
          title: "Error",
          message: "No se pudieron cargar las entradas pagas",
        });
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => (mounted = false);
  }, []);

  const getStudentDisplay = (t) => {
    if (t.studentName || t.studentLastName) {
      return `Alumn@ - ${t.studentName || ""} ${
        t.studentLastName || ""
      }`.trim();
    }
    if (t.student && typeof t.student === "object") {
      const first =
        t.student.name || t.student.firstName || t.student.first_name || "";
      const last =
        t.student.lastName || t.student.last_name || t.student.last || "";
      const combined = `${first} ${last}`.trim();
      if (combined) return combined;
    }
    if (t.firstName || t.lastName) {
      return `${t.firstName || ""} ${t.lastName || ""}`.trim();
    }
    return "—";
  };

  const filtered = useMemo(() => {
    if (!query) return tickets;
    const q = query.trim().toLowerCase();
    return tickets.filter((t) => {
      const owner = `${t.firstName || ""} ${t.lastName || ""}`.toLowerCase();
      const buyer = `${t.buyerName || ""} ${
        t.buyerLastName || ""
      }`.toLowerCase();
      const buyerEmail = (t.buyerEmail || "").toLowerCase();
      const student = (
        (t.studentName || "") +
        " " +
        (t.studentLastName || "")
      ).toLowerCase();
      return (
        owner.includes(q) ||
        buyer.includes(q) ||
        buyerEmail.includes(q) ||
        student.includes(q) ||
        (t.firstName || "").toLowerCase().includes(q) ||
        (t.lastName || "").toLowerCase().includes(q)
      );
    });
  }, [tickets, query]);

  const entriesCount = filtered.length;
  const outsideCount = filtered.filter((t) => !t.isInside).length;
  const insideCount = filtered.filter((t) => t.isInside).length;

  const handleToggleEntry = async (ticket) => {
    if (!ticket) return;
    const id = ticket.id;

    // mark this ticket as processing
    setProcessingIds((s) => ({ ...s, [id]: true }));

    // optimistic update: toggle locally so UI reflects immediately
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isInside: !t.isInside } : t))
    );

    try {
      const res = await ticketService.toggleEntryByQr(ticket.codeQr);
      if (res.success && res.ticket) {
        // replace with server-provided ticket (authoritative)
        setTickets((prev) =>
          prev.map((t) => (t.id === res.ticket.id ? res.ticket : t))
        );
        const nowInside = res.ticket.isInside;
        setToast({
          type: "success",
          title: nowInside ? "→ Ingreso registrado" : "← Salida registrada",
          message: "Estado actualizado",
        });
      } else {
        // revert optimistic change
        setTickets((prev) =>
          prev.map((t) =>
            t.id === id ? { ...t, isInside: ticket.isInside } : t
          )
        );
        setToast({
          type: "error",
          title: "Error",
          message: res.message || "No se pudo actualizar",
        });
      }
    } catch (err) {
      // revert optimistic change on error
      setTickets((prev) =>
        prev.map((t) => (t.id === id ? { ...t, isInside: ticket.isInside } : t))
      );
      setToast({
        type: "error",
        title: "Error",
        message: err?.message || "No se pudo actualizar",
      });
    } finally {
      // clear processing flag for this ticket
      setProcessingIds((s) => {
        const copy = { ...s };
        delete copy[id];
        return copy;
      });
    }
  };

  function HeaderTabs() {
    const isAccess =
      location.pathname === "/access" || location.pathname === "/access/";
    return (
      <div
        className="payments-tabs"
        data-active={isAccess ? "access" : ""}
        style={{ marginLeft: 4 }}
      >
        <button
          className={`payments-tab ${isAccess ? "active" : ""}`}
          onClick={() => navigate("/access")}
        >
          Acceso
        </button>
        <div className="tabs-bg" aria-hidden="true"></div>
      </div>
    );
  }

  return (
    <div className="container payments-page">
      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          loading={toast.loading}
          onClose={() => setToast(null)}
        />
      )}

      <div style={{ overflowX: "hidden" }}>
        <div className="payments-header">
          <HeaderTabs />
          <button
            className="pill-btn"
            onClick={() => navigate("/scanner")}
            title="Ir al scanner"
            style={{
              position: "absolute",
              top: 8,
              right: 12,
              zIndex: 20,
            }}
          >
            Scanner
          </button>
          <div
            className="payments-controls"
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              padding: 8,
              background: "transparent",
            }}
          >
            <input
              className="input"
              placeholder="Buscar por nombre, apellido, mail o alumno..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ flex: 1 }}
            />
            <div
              className="payments-count"
              style={{ minWidth: 220, textAlign: "right", color: "#7a6f86" }}
            >
              {loading ? (
                "Cargando..."
              ) : (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    minWidth: 220,
                  }}
                >
                  <div
                    style={{ display: "flex", gap: 8, alignItems: "center" }}
                  >
                    <span style={{ color: "#7a6f86" }}>Afuera</span>
                    <strong style={{ color: "#222" }}>{outsideCount}</strong>
                  </div>
                  <div
                    style={{ display: "flex", gap: 8, alignItems: "center" }}
                  >
                    <span style={{ color: "#7a6f86" }}>Ingresados</span>
                    <strong style={{ color: "#222" }}>{insideCount}</strong>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="cards-scroll">
          <div className="payments-cards">
            {filtered.map((t) => (
              <div
                key={t.id}
                className="card payments-card"
                style={{ padding: 12 }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700 }}>
                      {t.firstName} {t.lastName}
                    </div>
                    <div style={{ color: "var(--muted)", fontSize: 13 }}>
                      {getStudentDisplay(t)}
                    </div>
                    <div style={{ color: "var(--muted)", fontSize: 13 }}>
                      {t.buyerName} {t.buyerLastName} • {t.buyerEmail}
                    </div>
                  </div>
                  <div style={{ minWidth: 120, textAlign: "right" }}>
                    <div style={{ fontWeight: 700 }}>
                      {t.isPaid ? "Pagado" : "Sin pagar"}
                    </div>
                  </div>
                </div>

                <div className="ticket-actions" style={{ marginTop: 10 }}>
                  <div
                    className={`badge ${
                      t.isInside ? "badge-info" : "badge-warning"
                    }`}
                  >
                    {t.isInside ? "→ Adentro" : "← Afuera"}
                  </div>
                  <button
                    className={`toggle-btn ${
                      t.isInside ? "btn-exit" : "btn-enter"
                    }`}
                    onClick={() => handleToggleEntry(t)}
                    disabled={!!processingIds[t.id]}
                  >
                    {processingIds[t.id]
                      ? "Procesando..."
                      : t.isInside
                      ? "← Registrar Salida"
                      : "→ Registrar Ingreso"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
