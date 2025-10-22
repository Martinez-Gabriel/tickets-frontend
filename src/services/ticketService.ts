import { TicketModel } from "../models/ticketModel";
import { config } from "../config/env";

const API_BASE_URL = config.apiUrl;
const TIMEOUT_MS = config.timeout;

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
      const res = await fetch(`${API_BASE_URL}/tickets`, {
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

      // El backend puede devolver { data: [...] } o directamente [...]
      return Array.isArray(data) ? data : data.data || [];
    } finally {
      clearTimeout(timeout);
    }
  }

  async verifyByQr(codeQr: string): Promise<TicketDTO> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const res = await fetch(`${API_BASE_URL}/tickets/qr/${codeQr}`, {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
        signal: controller.signal,
      });

      if (!res.ok) throw new Error(await this.extractError(res));

      const data = await res.json();
      // Puede venir envuelto en { data }
      return data?.data ?? data;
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
      const res = await fetch(`${API_BASE_URL}/tickets/qr/${codeQr}`, {
        method: "PATCH",
        headers: {
          Accept: "application/json",
        },
        signal: controller.signal,
      });

      if (!res.ok) throw new Error(await this.extractError(res));

      const json = await res.json();
      // Backend responde { status, message, data }
      return { message: json?.message, data: json?.data ?? json };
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
    const studentName = dto?.student?.name || undefined;
    const studentLastName = dto?.student?.lastName || undefined;

    return new TicketModel(
      dto.id || "",
      dto.codeQr || "",
      dto.studentId || "",
      dto.firstName || "",
      dto.lastName || "",
      dto.buyerEmail || "",
      dto.buyerName || "",
      dto.buyerLastName || "",
      dto.isPaid ?? false,
      dto.transactionId || "",
      dto.isInside ?? false,
      studentName,
      studentLastName
    );
  }
}

export const ticketService = new TicketService();
