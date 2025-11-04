import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { login as doLogin, getAuth } from "../services/authService";
import Toast from "../components/Toast";

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [checkedAuth, setCheckedAuth] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setToast({
      type: "info",
      title: "Iniciando",
      message: "Verificando credenciales...",
      loading: true,
    });
    try {
      const auth = await doLogin(email, password);
      setToast(null);
      if (auth.role === "admin") navigate("/payments", { replace: true });
      else navigate("/scanner", { replace: true });
    } catch (err) {
      setToast({
        type: "error",
        title: "Error",
        message: "Usuario o contraseña incorrecta",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const existing = getAuth();
    if (existing) {
      if (existing.role === "admin") navigate("/payments", { replace: true });
      else navigate("/scanner", { replace: true });
      return;
    }
    setCheckedAuth(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  if (!checkedAuth) return null;

  return (
    <div className="container" style={{ paddingTop: 36 }}>
      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          loading={toast.loading}
          onClose={() => setToast(null)}
        />
      )}

      <div style={{ maxWidth: 520, margin: "0 auto" }}>
        <h1 className="brand" style={{ textAlign: "center" }}>
          Iniciar sesión
        </h1>
        <div className="card" style={{ padding: 20, marginTop: 16 }}>
          <form onSubmit={submit}>
            <div className="label">Email</div>
            <input
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <div style={{ height: 12 }} />

            <div className="label">Contraseña</div>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <div style={{ height: 18 }} />

            <div style={{ display: "flex", justifyContent: "center", gap: 8 }}>
              <button className="primary-btn" type="submit" disabled={loading}>
                {loading ? "Ingresando..." : "Ingresar"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
