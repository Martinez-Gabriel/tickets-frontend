import React, { useMemo, useState, useEffect } from "react";
import { TicketController } from "../controllers/ticketController.ts";
import { studentService } from "../services/studentService.ts";
import Toast from "./Toast.jsx";
import StudentSelect from "./StudentSelect.jsx";

export default function ReservationForm() {
  const [reservant, setReservant] = useState({
    nombre: "",
    apellido: "",
    email: "",
  });
  const [entries, setEntries] = useState([{ nombre: "", apellido: "" }]);
  const [student, setStudent] = useState("");
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const controller = useMemo(() => new TicketController(), []);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const data = await studentService.getAll();

        // Separar "Invitado" del resto
        const invitado = data.find((s) => s.name?.toLowerCase() === "invitado");
        const others = data.filter((s) => s.name?.toLowerCase() !== "invitado");

        // Ordenar alfabéticamente solo los que no son "Invitado"
        const sorted = others.sort((a, b) => {
          const an = (a.name || "").trim();
          const bn = (b.name || "").trim();
          const al = (a.lastName || "").trim();
          const bl = (b.lastName || "").trim();

          const byName = an.localeCompare(bn, "es", { sensitivity: "base" });
          return byName !== 0
            ? byName
            : al.localeCompare(bl, "es", { sensitivity: "base" });
        });

        // "Invitado" siempre primero, luego el resto ordenado
        setStudents(invitado ? [invitado, ...sorted] : sorted);
      } catch (err) {
        showToast("error", "Error", "No se pudieron cargar los alumnos");
      } finally {
        setLoadingStudents(false);
      }
    };

    fetchStudents();
  }, []);

  const updateReservant = (k, v) => setReservant((r) => ({ ...r, [k]: v }));
  const updateEntry = (idx, k, v) =>
    setEntries((arr) => arr.map((e, i) => (i === idx ? { ...e, [k]: v } : e)));
  const addEntry = () =>
    setEntries((arr) => [...arr, { nombre: "", apellido: "" }]);
  const removeEntry = (idx) =>
    setEntries((arr) => arr.filter((_, i) => i !== idx));

  const showToast = (type, title, message) => {
    setToast({ type, title, message });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus("");

    if (!reservant.nombre || !reservant.apellido || !reservant.email) {
      setStatus(
        "Por favor, completá nombre, apellido y mail de quien reserva."
      );
      return;
    }
    if (entries.some((e) => !e.nombre || !e.apellido)) {
      setStatus("Cada entrada vinculada debe tener nombre y apellido.");
      return;
    }
    if (!student) {
      setStatus("Seleccioná un alumn@ del estudio.");
      return;
    }

    const participants = entries.map((entry) => ({
      firstName: entry.nombre,
      lastName: entry.apellido,
    }));

    try {
      setLoading(true);

      const result = await controller.createMultipleTickets(
        student, // Ahora es el ID del estudiante
        reservant.nombre,
        reservant.apellido,
        reservant.email,
        participants
      );

      if (result.success) {
        showToast(
          "success",
          "¡Reserva exitosa!",
          `Se crearon ${
            result.data?.length || 0
          } entrada(s). Recibirás un email de confirmación.`
        );

        setReservant({ nombre: "", apellido: "", email: "" });
        setEntries([{ nombre: "", apellido: "" }]);
        setStudent("");
        setStatus("");
      } else {
        showToast(
          "error",
          "Error",
          result.message || "No se pudo crear la reserva"
        );
        setStatus(result.message || "Error al crear la reserva");
      }
    } catch (err) {
      showToast(
        "error",
        "Error de conexión",
        err?.message || "No se pudo conectar con el servidor"
      );
      setStatus(err?.message || "Error enviando la reserva.");
    } finally {
      setLoading(false);
    }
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

      <form className="form-card card" onSubmit={onSubmit}>
        <h2 className="form-title">Reserva de Entradas</h2>

        {/* Datos de quien reserva */}
        <div className="reservant-section grid">
          <div className="row">
            <div className="col">
              <label className="label" htmlFor="reservante-nombre">
                Nombre de quien reserva
              </label>
              <input
                id="reservante-nombre"
                className="input"
                type="text"
                placeholder="Ej: Ana"
                value={reservant.nombre}
                onChange={(e) => updateReservant("nombre", e.target.value)}
              />
            </div>
            <div className="col">
              <label className="label" htmlFor="reservante-apellido">
                Apellido de quien reserva
              </label>
              <input
                id="reservante-apellido"
                className="input"
                type="text"
                placeholder="Ej: Gómez"
                value={reservant.apellido}
                onChange={(e) => updateReservant("apellido", e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="reservante-email">
              Mail de quien reserva
            </label>
            <input
              id="reservante-email"
              className="input"
              type="email"
              placeholder="ana@example.com"
              value={reservant.email}
              onChange={(e) => updateReservant("email", e.target.value)}
            />
          </div>
        </div>

        {/* Entradas */}
        <div className="grid" style={{ gap: 16 }}>
          <div className="entry-row">
            <div>
              <label className="label">
                Nombre - (Propietari@ de la entrada)
              </label>
              <input
                className="input"
                type="text"
                placeholder="Nombre"
                value={entries[0]?.nombre || ""}
                onChange={(e) => updateEntry(0, "nombre", e.target.value)}
              />
            </div>
            <div>
              <label className="label">
                Apellido - (Propietari@ de la entrada)
              </label>
              <input
                className="input"
                type="text"
                placeholder="Apellido"
                value={entries[0]?.apellido || ""}
                onChange={(e) => updateEntry(0, "apellido", e.target.value)}
              />
            </div>
            <button
              type="button"
              className="pill-btn"
              onClick={addEntry}
              title="Agregar otra entrada"
              style={{ marginTop: "25px" }}
            >
              + Agregar entrada
            </button>
          </div>

          {entries.slice(1).map((entry, i) => (
            <div className="entry-row" key={i + 1}>
              <div>
                <label className="label" htmlFor={`entry-nombre-${i + 1}`}>
                  Nombre - (Propietari@ de la entrada)
                </label>
                <input
                  id={`entry-nombre-${i + 1}`}
                  className="input"
                  type="text"
                  placeholder="Nombre"
                  value={entry.nombre}
                  onChange={(e) => updateEntry(i + 1, "nombre", e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor={`entry-apellido-${i + 1}`}>
                  Apellido - (Propietari@ de la entrada)
                </label>
                <input
                  id={`entry-apellido-${i + 1}`}
                  className="input"
                  type="text"
                  placeholder="Apellido"
                  value={entry.apellido}
                  onChange={(e) =>
                    updateEntry(i + 1, "apellido", e.target.value)
                  }
                />
              </div>
              <button
                type="button"
                className="entry-remove"
                onClick={() => removeEntry(i + 1)}
                aria-label="Eliminar entrada"
              >
                - Eliminar entrada
              </button>
            </div>
          ))}
        </div>

        {/* Selector de alumno */}
        <div style={{ marginTop: 20 }}>
          <label className="label" htmlFor="alumnos">
            Alumn@ del estudio
          </label>
          <StudentSelect
            students={students}
            value={student}
            onChange={setStudent}
            disabled={loadingStudents}
          />
        </div>

        {/* Mensaje de estado */}
        {status && (
          <div
            role="status"
            style={{
              marginTop: 12,
              color: status.startsWith("¡") ? "#2b7a58" : "#a64b6a",
            }}
          >
            {status}
          </div>
        )}

        {/* Botón de envío */}
        <div
          style={{ marginTop: 20, display: "flex", justifyContent: "flex-end" }}
        >
          <button
            className={`primary-btn ${loading ? "loading" : ""}`}
            type="submit"
            disabled={loading}
          >
            {loading ? "Enviando..." : "Reservar entradas"}
          </button>
        </div>
      </form>
    </>
  );
}
