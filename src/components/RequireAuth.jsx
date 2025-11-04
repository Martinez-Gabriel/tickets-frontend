import React from "react";
import { Navigate } from "react-router-dom";
import { getAuth } from "../services/authService";

export default function RequireAuth({ children, allowedRoles = [] }) {
  const auth = getAuth();
  if (!auth) return <Navigate to="/login" replace />;
  if (
    allowedRoles &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(auth.role)
  ) {
    if (auth.role === "admin") return <Navigate to="/payments" replace />;
    return <Navigate to="/scanner" replace />;
  }
  return children;
}
