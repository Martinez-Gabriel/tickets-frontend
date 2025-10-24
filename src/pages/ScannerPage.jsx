import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Html5QrcodeScanner } from "html5-qrcode";
import { ticketService } from "../services/ticketService";
import Toast from "../components/Toast";

export default function ScannerPage() {
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const scannerRef = useRef(null);
  const scannerInstanceRef = useRef(null);
  const isInitializing = useRef(false);

  useEffect(() => {
    // Evitar inicialización múltiple
    if (scannerInstanceRef.current || isInitializing.current) return;

    isInitializing.current = true;

    const scanner = new Html5QrcodeScanner(
      "qr-reader",
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0,
      },
      false
    );

    scanner.render(onScanSuccess, onScanError);
    scannerInstanceRef.current = scanner;

    return () => {
      if (scannerInstanceRef.current) {
        scannerInstanceRef.current.clear().catch(console.error);
        scannerInstanceRef.current = null;
        isInitializing.current = false;
      }
    };
  }, []);

  const onScanSuccess = async (decodedText) => {
    setLoading(true);

    const result = await ticketService.verifyTicket(decodedText);

    if (result.success && result.ticket) {
      setTicket(result.ticket);
      showToast(
        "success",
        "✓ Ticket encontrado",
        `${result.ticket.firstName} ${result.ticket.lastName}`
      );
    } else {
      showToast("error", "✕ Ticket no válido", "No se encontró el ticket");
      setTicket(null);
    }

    setLoading(false);
  };

  const onScanError = (error) => {
    // Ignorar errores de escaneo continuo
    if (error.includes("NotFoundException")) return;
    console.warn("Error escaneando:", error);
  };

  const showToast = (type, title, message) => {
    setToast({ type, title, message });
  };

  const navigate = useNavigate();

  const handleToggleEntry = async () => {
    if (!ticket) return;

    setLoading(true);
    const result = await ticketService.toggleEntryByQr(ticket.codeQr);

    if (result.success) {
      // Usar el ticket actualizado del backend si viene, sino invertir localmente
      setTicket((prev) =>
        result.ticket ? result.ticket : { ...prev, isInside: !prev.isInside }
      );
      const nowInside = result.ticket
        ? result.ticket.isInside
        : !ticket.isInside;
      showToast(
        "success",
        nowInside ? "→ Ingreso registrado" : "← Salida registrada",
        "Estado actualizado"
      );
    } else {
      showToast("error", "Error", result.message || "No se pudo actualizar");
    }

    setLoading(false);
  };

  return (
    <>
      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      <div className="page">
        <header className="hero">
          <div className="container">
            <h1 className="brand">Scanner QR</h1>
            <p className="subtitle">Escanea las entradas</p>
            <div style={{ marginTop: 12 }}>
              <button
                className="pill-btn"
                onClick={() => navigate("/stats")}
                title="Ver estadísticas"
              >
                Ver estadísticas
              </button>
            </div>
          </div>
        </header>

        <main className="container">
          <div className="scanner-container">
            <div id="qr-reader" ref={scannerRef} className="qr-reader"></div>

            {loading && <div className="scanner-loading">Verificando...</div>}

            {ticket && (
              <div className="ticket-info card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "20px",
                  }}
                >
                  <h3 style={{ margin: 0 }}>Información del Ticket</h3>
                  <button
                    onClick={() => setTicket(null)}
                    className="close-ticket-btn"
                    aria-label="Cerrar información"
                    title="Cerrar"
                  >
                    ✕
                  </button>
                </div>

                <div className="ticket-detail">
                  <span className="detail-label">Propietario:</span>
                  <span className="detail-value">
                    {ticket.firstName} {ticket.lastName}
                  </span>
                </div>

                <div className="ticket-detail">
                  <span className="detail-label">Estudiante:</span>
                  <span className="detail-value">
                    {`${ticket.studentName || "-"}`}
                    {ticket.studentLastName ? ` ${ticket.studentLastName}` : ""}
                  </span>
                </div>

                <div className="ticket-detail">
                  <span className="detail-label">Reservó:</span>
                  <span className="detail-value">
                    {ticket.buyerName} {ticket.buyerLastName}
                  </span>
                </div>

                <div className="ticket-detail">
                  <span className="detail-label">Estado ingreso:</span>
                  <span
                    className={`badge ${
                      ticket.isInside ? "badge-info" : "badge-warning"
                    }`}
                  >
                    {ticket.isInside ? "→ Adentro" : "← Afuera"}
                  </span>
                </div>

                <button
                  className={`toggle-btn ${
                    ticket.isInside ? "btn-exit" : "btn-enter"
                  }`}
                  onClick={handleToggleEntry}
                  disabled={loading}
                >
                  {loading
                    ? "Procesando..."
                    : ticket.isInside
                    ? "← Registrar Salida"
                    : "→ Registrar Ingreso"}
                </button>
              </div>
            )}
          </div>
        </main>

        <footer className="footer">
          <div className="container">
            <small>
              © {new Date().getFullYear()} MartWare Technologies - Todos los
              derechos
            </small>
          </div>
        </footer>
      </div>
    </>
  );
}
