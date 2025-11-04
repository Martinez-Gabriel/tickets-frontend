import React, { useEffect, useMemo, useState } from "react";
import { ticketService } from "../services/ticketService";
import { api } from "../config/env";
import { getAuth } from "../services/authService";
import Toast from "../components/Toast.jsx";
import { logoutRequest } from "../services/authService";
import { useNavigate, useLocation } from "react-router-dom";

function groupTickets(tickets) {
  // Group by transactionId when available, otherwise by buyer email+name
  const groups = {};
  tickets.forEach((t) => {
    const key = t.transactionId
      ? `tx:${t.transactionId}`
      : `buyer:${t.buyerEmail}|${t.buyerName}|${t.buyerLastName}`;
    if (!groups[key])
      groups[key] = { tickets: [], transactionId: t.transactionId || null };
    groups[key].tickets.push(t);
  });
  return Object.keys(groups).map((k) => ({
    key: k,
    transactionId: groups[k].transactionId,
    tickets: groups[k].tickets,
  }));
}

export default function PaymentsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const handleLogout = async () => {
    await logoutRequest();
    navigate("/login", { replace: true });
  };
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState({});
  const [expandedState, setExpandedState] = useState({});

  const [pendingTx, setPendingTx] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const data = await ticketService.listAll();
        if (!mounted) return;
        setTickets(data);
      } catch (err) {
        setToast({
          type: "error",
          title: "Error",
          message: "No se pudieron cargar las reservas",
        });
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => (mounted = false);
  }, []);

  // Only consider unpaid tickets for listing
  const unpaidTickets = useMemo(
    () => tickets.filter((t) => !t.isPaid),
    [tickets]
  );
  const groups = useMemo(() => groupTickets(unpaidTickets), [unpaidTickets]);

  const getStudentDisplay = (t) => {
    // Priority: explicit studentName fields on the ticket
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
    if (!query) return groups;
    const q = query.trim().toLowerCase();
    return groups.filter((g) => {
      const anyTicket = g.tickets[0];
      const buyerName =
        `${anyTicket.buyerName} ${anyTicket.buyerLastName}`.toLowerCase();
      const buyerEmail = (anyTicket.buyerEmail || "").toLowerCase();
      const student = (
        (anyTicket.studentName || "") +
        " " +
        (anyTicket.studentLastName || "")
      ).toLowerCase();
      return (
        buyerName.includes(q) ||
        buyerEmail.includes(q) ||
        student.includes(q) ||
        anyTicket.buyerName.toLowerCase().includes(q) ||
        anyTicket.buyerLastName.toLowerCase().includes(q)
      );
    });
  }, [groups, query]);

  const reservationsCount = filtered.length;
  const entriesCount = filtered.reduce((sum, g) => sum + g.tickets.length, 0);

  const confirmPayment = async (transactionId) => {
    if (!transactionId) return;
    try {
      setToast({
        loading: true,
        title: "Procesando",
        message: "Confirmando pago...",
      });
      const auth = getAuth();
      const token = auth?.token;

      const headers = {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const res = await fetch(api(`tickets/transactions/${transactionId}`), {
        method: "GET",
        headers,
        // include credentials if backend expects cookie-sessions (token should be preferred)
        credentials: token ? "omit" : "include",
      });

      if (!res.ok) {
        // try to include response body for better errors
        let body = null;
        try {
          body = await res.json();
        } catch (e) {
          body = await res.text().catch(() => null);
        }
        throw new Error(`HTTP ${res.status} ${JSON.stringify(body)}`);
      }
      const json = await res.json();
      setToast({
        type: "success",
        title: "Pago confirmado",
        message: json?.message || "Pago marcado como confirmado",
      });
      // refresh list
      const data = await ticketService.listAll();
      setTickets(data);
    } catch (err) {
      setToast({
        type: "error",
        title: "Error",
        message: err?.message || "No se pudo confirmar el pago",
      });
    }
  };

  function HeaderTabs() {
    const isReservations =
      location.pathname === "/payments" || location.pathname === "/payments/";
    const active = isReservations ? "reservas" : "pagos";
    return (
      <div
        className="payments-tabs"
        data-active={active}
        style={{ marginLeft: 4 }}
      >
        <button
          className={`payments-tab ${isReservations ? "active" : ""}`}
          onClick={() => navigate("/payments")}
        >
          Reservas
        </button>
        <button
          className={`payments-tab ${!isReservations ? "active" : ""}`}
          onClick={() => navigate("/payments/paid")}
        >
          Pagos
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
          <button
            onClick={handleLogout}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            style={{
              position: "absolute",
              top: 8,
              right: 12,
              width: 40,
              height: 40,
              borderRadius: 999,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              border: "none",
              background: "#fff",
              boxShadow: "0 6px 16px rgba(0,0,0,0.08)",
              cursor: "pointer",
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              focusable="false"
              style={{ display: "block", color: "#333" }}
            >
              <path d="M16 13v-2H7V8l-5 4 5 4v-3h9z" fill="currentColor" />
              <path
                d="M20 3h-8v2h8v14h-8v2h8a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z"
                fill="currentColor"
              />
            </svg>
          </button>
          {/* Tabs: Reservas (this page) and Pagos (paid) */}
          <HeaderTabs />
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
              style={{ minWidth: 180, textAlign: "right", color: "#7a6f86" }}
            >
              {loading
                ? "Cargando..."
                : `${reservationsCount} reservas • ${entriesCount} entradas`}
            </div>
          </div>
        </div>

        <div className="cards-scroll">
          <div className="payments-cards">
            {filtered.map((g) => {
              const any = g.tickets[0];
              const qty = g.tickets.length;
              const pricePer = 15000;
              const totalPrice = pricePer * qty;
              const formattedPrice = `$${new Intl.NumberFormat("es-AR").format(
                totalPrice
              )}`;
              const studentDisplay = getStudentDisplay(any);

              return (
                <div
                  key={g.key}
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
                        {any.buyerName} {any.buyerLastName}
                      </div>
                      <div style={{ color: "var(--muted)", fontSize: 13 }}>
                        {studentDisplay}
                      </div>
                      <div style={{ color: "var(--muted)", fontSize: 13 }}>
                        {any.buyerEmail}
                      </div>
                    </div>
                    <div style={{ minWidth: 120, textAlign: "right" }}>
                      <div style={{ fontWeight: 700 }}>{formattedPrice}</div>
                      <div style={{ color: "var(--muted)", fontSize: 13 }}>
                        {qty} entradas
                      </div>
                    </div>
                  </div>

                  <div
                    className="payments-card-actions"
                    style={{ marginTop: 10, display: "flex", gap: 8 }}
                  >
                    <button
                      className="primary-btn"
                      style={{ marginTop: 0 }}
                      onClick={() => {
                        if (!g.transactionId) {
                          setToast({
                            type: "error",
                            title: "Sin transacción",
                            message: "No hay id de transacción para confirmar",
                          });
                          return;
                        }
                        // open confirmation modal; the actual request attaches the Bearer token
                        setPendingTx(g.transactionId);
                      }}
                    >
                      Confirmar pago
                    </button>
                    <button
                      className="pill-btn"
                      onClick={() =>
                        setExpanded((s) => ({ ...s, [g.key]: !s[g.key] }))
                      }
                    >
                      {expanded[g.key] ? "Ocultar entradas" : "Ver entradas"}
                    </button>
                  </div>

                  {expanded[g.key] && (
                    <div style={{ marginTop: 10 }}>
                      {g.tickets.map((t) => (
                        <div
                          key={t.id}
                          style={{
                            fontSize: 13,
                            padding: 6,
                            borderBottom: "1px solid #f1edff",
                          }}
                        >{`${t.firstName} ${t.lastName}`}</div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        {/* Confirmation modal for confirming a transaction */}
        {pendingTx && (
          <div className="confirm-modal-overlay">
            <div className="confirm-modal" role="dialog" aria-modal="true">
              <h3 style={{ marginTop: 0 }}>¿Desea confirmar el pago?</h3>
              <p style={{ color: "var(--muted)", marginTop: 6 }}>
                Esta acción enviara las entradas al email del comprador.
              </p>
              <div className="confirm-modal-actions">
                <button className="pill-btn" onClick={() => setPendingTx(null)}>
                  Cancelar
                </button>
                <button
                  className="primary-btn"
                  onClick={async () => {
                    const id = pendingTx;
                    setPendingTx(null);
                    await confirmPayment(id);
                  }}
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
