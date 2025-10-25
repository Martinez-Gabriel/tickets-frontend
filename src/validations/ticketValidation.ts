import { TicketModel } from "../models/ticketModel.ts";

export class TicketValidator {
    static validate(ticket: TicketModel): { isValid: boolean; errors: string[] } {
        const errors: string[] = [];

        if (!ticket.firstName?.trim()) {
            errors.push('El nombre propietario de la entrada es requerido');
        }

        if (!ticket.lastName?.trim()) {
            errors.push('El apellido del propietario de la entrada es requerido');
        }

        if (!ticket.buyerEmail?.trim()) {
            errors.push('El email del comprador es requerido');
        } else if (!this.isValidEmail(ticket.buyerEmail)) {
            errors.push('El email del comprador no es válido');
        }

        if (!ticket.buyerName?.trim()) {
            errors.push('El nombre del comprador es requerido');
        }

        if (!ticket.buyerLastName?.trim()) {
            errors.push('El apellido del comprador es requerido');
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    private static isValidEmail(email: string): boolean {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }
}