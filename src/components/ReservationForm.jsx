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

  const updateReservant = (k, v) =>
    setReservant((r) => ({
      ...r,
      [k]:
        k === "nombre" || k === "apellido"
          ? sanitizeNameInput(v)
          : k === "email"
          ? sanitizeEmailInput(v)
          : v,
    }));
  // helper to create stable ids for entries
  const makeId = () =>
    Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // validation/sanitization for names and email
  const NAME_REGEX = /^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const sanitizeNameInput = (v) => {
    if (!v && v !== "") return v;
    // allow letters, spaces and accented letters (including Ñ/ñ)
    return String(v).replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñ\s]/g, "");
  };

  const sanitizeEmailInput = (v) => {
    if (!v && v !== "") return v;
    // remove just spaces (type=email already prevents many invalid cases)
    return String(v).replace(/\s/g, "");
  };

  // entries now have { id, nombre, apellido, anim }
  const [entries, setEntries] = useState([
    { id: makeId(), nombre: "", apellido: "", anim: "" },
  ]);

  const updateEntry = (id, k, v) =>
    setEntries((arr) => arr.map((e) => (e.id === id ? { ...e, [k]: v } : e)));

  const addEntry = () => {
    const newEntry = { id: makeId(), nombre: "", apellido: "", anim: "enter" };
    setEntries((arr) => [...arr, newEntry]);
    // clear the enter flag after animation (match CSS duration ~260ms)
    setTimeout(() => {
      setEntries((arr) =>
        arr.map((e) => (e.id === newEntry.id ? { ...e, anim: "" } : e))
      );
    }, 300);
  };

  const removeEntry = (id) => {
    // mark as exiting so CSS can animate, then remove after duration
    setEntries((arr) =>
      arr.map((e) => (e.id === id ? { ...e, anim: "exit" } : e))
    );
    setTimeout(() => {
      setEntries((arr) => arr.filter((e) => e.id !== id));
    }, 300);
  };

  // Follow the CSS breakpoint: use the same media query as styles.css
  const MOBILE_MEDIA_QUERY = "(max-width: 640px)";
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined"
      ? window.matchMedia(MOBILE_MEDIA_QUERY).matches
      : false
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia(MOBILE_MEDIA_QUERY);
    const onChange = (e) => setIsMobile(e.matches);

    // addEventListener preferred, fallback to addListener for older browsers
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else mq.addListener(onChange);

    // ensure initial state is correct
    setIsMobile(mq.matches);

    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else mq.removeListener(onChange);
    };
  }, []);

  const showToast = (type, title, message) => {
    setToast({ type, title, message });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus("");

    if (!reservant.nombre || !reservant.apellido || !reservant.email) {
      setStatus(
        "Por favor, completá nombre, apellido y mail de quién reserva."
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

    // Format validation: names only letters/spaces (tildes allowed), email format
    if (
      !NAME_REGEX.test(reservant.nombre.trim()) ||
      !NAME_REGEX.test(reservant.apellido.trim())
    ) {
      setStatus(
        "Nombre y apellido de quien reserva sólo pueden contener letras y espacios (se permiten tildes)."
      );
      return;
    }

    if (!EMAIL_REGEX.test(reservant.email.trim())) {
      setStatus("Ingresá un email válido.");
      return;
    }

    const invalidEntry = entries.find(
      (e) =>
        !NAME_REGEX.test((e.nombre || "").trim()) ||
        !NAME_REGEX.test((e.apellido || "").trim())
    );
    if (invalidEntry) {
      setStatus(
        "Los nombres y apellidos de las entradas sólo pueden contener letras y espacios (se permiten tildes)."
      );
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
        setEntries([{ id: makeId(), nombre: "", apellido: "", anim: "" }]);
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

        <h5>Recordá que los menores de 5 años no abonan entrada.</h5>

        {/* Datos de quien reserva */}
        <div className="reservant-section grid">
          <div className="row">
            <div className="col">
              <label className="label" htmlFor="reservante-nombre">
                Nombre de quién reserva
              </label>
              <input
                id="reservante-nombre"
                className={`input ${reservant.nombre ? "filled" : ""}`}
                type="text"
                placeholder="Ej: Ana"
                value={reservant.nombre}
                onChange={(e) => updateReservant("nombre", e.target.value)}
              />
            </div>
            <div className="col">
              <label className="label" htmlFor="reservante-apellido">
                Apellido de quién reserva
              </label>
              <input
                id="reservante-apellido"
                className={`input ${reservant.apellido ? "filled" : ""}`}
                type="text"
                placeholder="Ej: Gómez"
                value={reservant.apellido}
                onChange={(e) => updateReservant("apellido", e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="reservante-email">
              Mail de quién reserva
            </label>
            <input
              id="reservante-email"
              className={`input ${reservant.email ? "filled" : ""}`}
              type="email"
              placeholder="ana@example.com"
              value={reservant.email}
              onChange={(e) => updateReservant("email", e.target.value)}
            />
          </div>
        </div>

        {/* Selector de alumno */}
        <div style={{ marginTop: 20 }}>
          <label className="label" htmlFor="alumnos">
            Alumn@ del Estudio
          </label>
          <StudentSelect
            students={students}
            value={student}
            onChange={setStudent}
            disabled={loadingStudents}
          />
        </div>

        {/* Entradas */}
        <div className="grid" style={{ gap: 16 }}>
          <div className={`entry-row fixed-entry ${entries[0]?.anim || ""}`}>
            <div>
              <label className="label">
                Nombre - (Propietari@ de la entrada)
              </label>
              <input
                type="text"
                placeholder="Nombre"
                value={entries[0]?.nombre || ""}
                className={`input ${entries[0]?.nombre ? "filled" : ""}`}
                onChange={(e) => {
                  if (!entries[0]) return;
                  const sanitized = sanitizeNameInput(e.target.value);
                  updateEntry(entries[0].id, "nombre", sanitized);
                }}
              />
            </div>
            <div>
              <label className="label">
                Apellido - (Propietari@ de la entrada)
              </label>
              <input
                className={`input ${entries[0]?.apellido ? "filled" : ""}`}
                type="text"
                placeholder="Apellido"
                value={entries[0]?.apellido || ""}
                onChange={(e) => {
                  if (!entries[0]) return;
                  const sanitized = sanitizeNameInput(e.target.value);
                  updateEntry(entries[0].id, "apellido", sanitized);
                }}
              />
            </div>
            {!isMobile && (
              <button
                type="button"
                className="pill-btn"
                onClick={addEntry}
                title="Agregar otra entrada"
                style={{ marginTop: "25px" }}
              >
                + Agregar entrada
              </button>
            )}
          </div>

          {entries.slice(1).map((entry, i) => (
            <div className={`entry-row ${entry.anim || ""}`} key={entry.id}>
              <div>
                <label className="label" htmlFor={`entry-nombre-${i + 1}`}>
                  Nombre - (Propietari@ de la entrada)
                </label>
                <input
                  id={`entry-nombre-${i + 1}`}
                  className={`input ${entry.nombre ? "filled" : ""}`}
                  type="text"
                  placeholder="Nombre"
                  value={entry.nombre}
                  onChange={(e) => {
                    const sanitized = sanitizeNameInput(e.target.value);
                    updateEntry(entry.id, "nombre", sanitized);
                  }}
                />
              </div>
              <div>
                <label className="label" htmlFor={`entry-apellido-${i + 1}`}>
                  Apellido - (Propietari@ de la entrada)
                </label>
                <input
                  id={`entry-apellido-${i + 1}`}
                  className={`input ${entry.apellido ? "filled" : ""}`}
                  type="text"
                  placeholder="Apellido"
                  value={entry.apellido}
                  onChange={(e) => {
                    const sanitized = sanitizeNameInput(e.target.value);
                    updateEntry(entry.id, "apellido", sanitized);
                  }}
                />
              </div>
              <button
                type="button"
                className="entry-remove"
                onClick={() => removeEntry(entry.id)}
                aria-label="Eliminar entrada"
              >
                - Eliminar entrada
              </button>
            </div>
          ))}

          {isMobile && (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <button
                type="button"
                className="pill-btn"
                onClick={addEntry}
                title="Agregar otra entrada"
                style={{ marginTop: "8px" }}
              >
                + Agregar entrada
              </button>
            </div>
          )}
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
