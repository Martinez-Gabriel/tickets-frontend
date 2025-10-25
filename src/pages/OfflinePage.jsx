import React from "react";

export default function OfflinePage() {
  return (
    <div className="offline-page">
      <div className="offline-card">
        <div className="ballerina-scene">
          {/* Spinner accesible y atractivo para la página offline */}
          <div className="offline-spinner" role="status" aria-label="Cargando">
            <svg className="spinner-svg" viewBox="0 0 50 50" aria-hidden="true">
              <defs>
                <linearGradient id="g1" x1="0%" x2="100%">
                  <stop offset="0%" stopColor="#a68cf0" />
                  <stop offset="100%" stopColor="#64b5f6" />
                </linearGradient>
              </defs>
              <circle
                className="spinner-track"
                cx="25"
                cy="25"
                r="20"
                fill="none"
                stroke="#f3efff"
                strokeWidth="6"
              />
              <circle
                className="spinner-head"
                cx="25"
                cy="25"
                r="20"
                fill="none"
                stroke="url(#g1)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray="95"
                strokeDashoffset="70"
              />
            </svg>
            <span className="sr-only">
              Cargando — servidor en mantenimiento
            </span>
          </div>
        </div>

        <h2 className="offline-title">El servidor está en mantenimiento</h2>
        <p className="offline-message">
          Estamos intentando restablecer el servicio cuanto antes.
        </p>
        <div style={{ marginTop: 16 }}>
          <button
            className="pill-btn"
            onClick={() => window.location.reload()}
            aria-label="Recargar página"
            title="Recargar"
          >
            Recargar
          </button>
        </div>
      </div>
    </div>
  );
}
