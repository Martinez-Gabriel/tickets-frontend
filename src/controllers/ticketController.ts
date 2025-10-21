import { TicketModel } from "../models/ticketModel.ts";
import { ticketService } from "../services/ticketService.ts";

export class TicketController {
  async createMultipleTickets(
    studentId: string,
    buyerName: string,
    buyerLastName: string,
    buyerEmail: string,
    participants: Array<{ firstName: string; lastName: string }>
  ): Promise<{
    success: boolean;
    message: string;
    data?: TicketModel[];
    errors?: string[];
  }> {
    try {
      // Validaciones básicas
      if (!studentId?.trim()) {
        return {
          success: false,
          message: "El ID del estudiante es requerido",
          errors: ["studentId es requerido"],
        };
      }

      if (!buyerName?.trim() || !buyerLastName?.trim()) {
        return {
          success: false,
          message: "Nombre y apellido del comprador son requeridos",
          errors: ["buyerName y buyerLastName son requeridos"],
        };
      }

      if (
        !buyerEmail?.trim() ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)
      ) {
        return {
          success: false,
          message: "Email del comprador inválido",
          errors: ["buyerEmail inválido"],
        };
      }

      if (!participants?.length) {
        return {
          success: false,
          message: "Debe haber al menos un participante",
          errors: ["participants vacío"],
        };
      }

      for (const p of participants) {
        if (!p.firstName?.trim() || !p.lastName?.trim()) {
          return {
            success: false,
            message: "Cada participante debe tener nombre y apellido",
            errors: ["Participante incompleto"],
          };
        }
      }

      const savedTickets = await ticketService.createMultiple(
        studentId,
        buyerName,
        buyerLastName,
        buyerEmail,
        participants
      );

      return {
        success: true,
        message: `${savedTickets.length} ticket(s) creado(s) con éxito`,
        data: savedTickets,
      };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || "Error creando los tickets",
      };
    }
  }
}
