import { TicketModel } from "../models/ticketModel";
import { api, config } from "../config/env";
import { getAuth, logout } from "./authService";
const TIMEOUT_MS = config.timeout;

// Header de login para los pedidos del panel y de la puerta
function authHeaders(): Record<string, string> {
  const token = getAuth()?.token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Si el login venció (o no es válido), cerrar la sesión local y volver al login
function handleUnauthorized(res: Response) {
  if (res.status === 401) {
    logout();
    window.location.assign("/login");
  }
}

export type CreateMultipleTicketsDTO = {
  studentId: string;
  buyerName: string;
  buyerLastName: string;
  buyerEmail: string;
  participants: Array<{
    firstName: string;
    lastName: string;
  }>;
};

export type TicketDTO = {
  id: string;
  codeQr: string;
  studentId: string;
  firstName: string;
  lastName: string;
  buyerEmail: string;
  buyerName: string;
  buyerLastName: string;
  isPaid: boolean;
  transactionId: string;
  isInside: boolean;
  student?: { name: string; lastName: string } | null;
};

class TicketApi {
  async createMultiple(dto: CreateMultipleTicketsDTO): Promise<TicketDTO[]> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const res = await fetch(api("tickets"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(dto),
        signal: controller.signal,
      });

      if (!res.ok) throw new Error(await this.extractError(res));

      const data = await res.json();

      // Normalizar envoltorios comunes: { data: [...] } o { data: { items: [...] } }
      const unwrapped = data?.data ?? data;
      return Array.isArray(unwrapped) ? unwrapped : unwrapped?.data || [];
    } finally {
      clearTimeout(timeout);
    }
  }

  async verifyByQr(codeQr: string): Promise<TicketDTO> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const res = await fetch(api(`tickets/qr/${codeQr}`), {
        method: "GET",
        headers: {
          Accept: "application/json",
          ...authHeaders(),
        },
        signal: controller.signal,
      });

      if (!res.ok) {
        handleUnauthorized(res);
        throw new Error(await this.extractError(res));
      }

      const data = await res.json();
      // Puede venir envuelto en formas como { data: {...} } o { ticket: {...} }
      return data?.data?.ticket ?? data?.ticket ?? data?.data ?? data;
    } finally {
      clearTimeout(timeout);
    }
  }

  async listAll(): Promise<TicketDTO[]> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const res = await fetch(api("tickets"), {
        method: "GET",
        headers: { Accept: "application/json", ...authHeaders() },
        signal: controller.signal,
      });

      if (!res.ok) {
        handleUnauthorized(res);
        throw new Error(await this.extractError(res));
      }

      const data = await res.json();
      const unwrapped = data?.data ?? data;
      return Array.isArray(unwrapped) ? unwrapped : unwrapped?.data || [];
    } finally {
      clearTimeout(timeout);
    }
  }

  // Fetch only paid tickets
  async listPaid(): Promise<TicketDTO[]> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const res = await fetch(api("tickets/paid"), {
        method: "GET",
        headers: { Accept: "application/json", ...authHeaders() },
        signal: controller.signal,
      });

      if (!res.ok) {
        handleUnauthorized(res);
        throw new Error(await this.extractError(res));
      }

      const data = await res.json();
      const unwrapped = data?.data ?? data;
      return Array.isArray(unwrapped) ? unwrapped : unwrapped?.data || [];
    } finally {
      clearTimeout(timeout);
    }
  }

  async updateIsInsideByQr(
    codeQr: string
  ): Promise<{ message?: string; data: TicketDTO }> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const res = await fetch(api(`tickets/qr/${codeQr}`), {
        method: "PATCH",
        headers: {
          Accept: "application/json",
          ...authHeaders(),
        },
        signal: controller.signal,
      });

      if (!res.ok) {
        handleUnauthorized(res);
        throw new Error(await this.extractError(res));
      }

      const json = await res.json();
      // Backend responde { status, message, data } o { data: { ticket: {...} } }
      const data = json?.data?.ticket ?? json?.data ?? json;
      return { message: json?.message, data };
    } finally {
      clearTimeout(timeout);
    }
  }

  private async extractError(res: Response): Promise<string> {
    try {
      const data = await res.json();
      return data?.message || `HTTP ${res.status}`;
    } catch {
      return `HTTP ${res.status}`;
    }
  }
}

export const ticketApi = new TicketApi();

class TicketService {
  async createMultiple(
    studentId: string,
    buyerName: string,
    buyerLastName: string,
    buyerEmail: string,
    participants: Array<{ firstName: string; lastName: string }>
  ): Promise<TicketModel[]> {
    const dto: CreateMultipleTicketsDTO = {
      studentId,
      buyerName,
      buyerLastName,
      buyerEmail,
      participants,
    };

    const savedTickets = await ticketApi.createMultiple(dto);

    // Validar que sea un array antes de mapear
    if (!Array.isArray(savedTickets)) {
      console.error("Respuesta inesperada del backend:", savedTickets);
      throw new Error("La respuesta del servidor no es válida");
    }

    return savedTickets.map((dto) => this.fromDTO(dto));
  }

  // Fetch all tickets and map to models
  async listAll(): Promise<TicketModel[]> {
    const dtos = await ticketApi.listAll();
    if (!Array.isArray(dtos)) return [];
    return dtos.map((d) => this.fromDTO(d));
  }

  // Return models for only paid tickets
  async listPaid(): Promise<TicketModel[]> {
    const dtos = await ticketApi.listPaid();
    if (!Array.isArray(dtos)) return [];
    return dtos.map((d) => this.fromDTO(d));
  }

  // Compute simple stats needed by the UI
  async getStats(): Promise<{
    total: number;
    paid: number;
    unpaid: number;
    inside: number;
    outside: number;
  }> {
    const tickets = await this.listAll();
    const total = tickets.length;
    const paid = tickets.filter((t) => t.isPaid).length;
    const unpaid = tickets.filter((t) => !t.isPaid).length;
    const inside = tickets.filter((t) => t.isPaid && t.isInside).length;
    const outside = tickets.filter((t) => t.isPaid && !t.isInside).length;
    return { total, paid, unpaid, inside, outside };
  }

  async verifyTicket(codeQr: string): Promise<{
    success: boolean;
    ticket?: TicketModel;
    message?: string;
  }> {
    try {
      const data = await ticketApi.verifyByQr(codeQr);
      const ticket = this.fromDTO(data);
      return { success: true, ticket };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || "Error verificando el ticket",
      };
    }
  }

  async toggleEntryByQr(codeQr: string): Promise<{
    success: boolean;
    message?: string;
    ticket?: TicketModel;
  }> {
    try {
      const result = await ticketApi.updateIsInsideByQr(codeQr);
      const ticket = this.fromDTO(result.data);
      return { success: true, message: result.message, ticket };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || "Error actualizando el ticket",
      };
    }
  }

  private fromDTO(dto: TicketDTO): TicketModel {
    const studentName = dto?.student?.name
      ? String(dto.student.name).trim()
      : undefined;
    const studentLastName = dto?.student?.lastName
      ? String(dto.student.lastName).trim()
      : undefined;

    const safe = (v: any) =>
      v === null || v === undefined ? "" : String(v).trim();

    return new TicketModel(
      safe(dto.id),
      safe(dto.codeQr),
      safe(dto.studentId),
      safe(dto.firstName),
      safe(dto.lastName),
      safe(dto.buyerEmail),
      safe(dto.buyerName),
      safe(dto.buyerLastName),
      dto.isPaid ?? false,
      safe(dto.transactionId),
      dto.isInside ?? false,
      studentName,
      studentLastName
    );
  }
}

export const ticketService = new TicketService();
