export class TicketModel {
  constructor(
    public id: string,
    public codeQr: string,
    public studentId: string,
    public firstName: string,
    public lastName: string,
    public buyerEmail: string,
    public buyerName: string,
    public buyerLastName: string,
    public isPaid: boolean,
    public transactionId: string,
    public isInside: boolean,
    public studentName?: string,
    public studentLastName?: string
  ) {}
}
