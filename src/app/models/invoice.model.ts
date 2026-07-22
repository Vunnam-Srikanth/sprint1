export interface Invoice {
  id: string;
  billId: string;
  number: string;
  userId: string;
  clientName: string;
  clientEmail: string;
  amount: number;
  currency: string;
  status: 'DRAFT' | 'SENT' | 'VIEWED' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  dueDate: string;
  issuedAt: string;
  paidAt?: string;
  items: InvoiceItem[];
  notes?: string;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export type InvoicePayload = Omit<Invoice, 'id' | 'issuedAt' | 'paidAt'>;

export const INVOICE_STATUS_LABELS: Record<Invoice['status'], string> = {
  DRAFT: 'Draft',
  SENT: 'Sent',
  VIEWED: 'Viewed',
  PAID: 'Paid',
  OVERDUE: 'Overdue',
  CANCELLED: 'Cancelled',
};

export const INVOICE_STATUS_OPTIONS: Array<{ value: Invoice['status']; label: string }> =
  (Object.keys(INVOICE_STATUS_LABELS) as Invoice['status'][]).map((value) => ({
    value,
    label: INVOICE_STATUS_LABELS[value],
  }));
