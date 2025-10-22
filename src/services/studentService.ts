import { config } from "../config/env";

const API_BASE_URL = config.apiUrl;

export type Student = {
  id: string;
  name: string;
  lastName: string;
};

export const studentService = {
  async getAll(): Promise<Student[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/students`, {
        headers: { Accept: "application/json" },
      });

      if (!res.ok) {
        throw new Error(`Error al obtener estudiantes: ${res.status}`);
      }

      const response = await res.json();

      if (response.data && Array.isArray(response.data)) {
        return response.data;
      }

      return Array.isArray(response) ? response : [];
    } catch (error) {
      console.error("Error cargando estudiantes:", error);
      throw error;
    }
  },
};
