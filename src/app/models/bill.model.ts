/**
 * Lifecycle status of a bill.
 */
export enum BillStatus {
  Pending = 'PENDING',
  Paid = 'PAID',
  Overdue = 'OVERDUE',
}

/**
 * Business category a bill belongs to.
 */
export enum BillCategory {
  Utilities = 'UTILITIES',
  Rent = 'RENT',
  Insurance = 'INSURANCE',
  Subscription = 'SUBSCRIPTION',
  CreditCard = 'CREDIT_CARD',
  Loan = 'LOAN',
  Telecom = 'TELECOM',
  Other = 'OTHER',
}

/**
 * A single bill/payment obligation tracked in PayPilot.
 */
export interface Bill {
  id: string;
  userId: string;
  name: string;
  payee: string;
  category: BillCategory;
  amount: number;
  /** ISO date string (yyyy-MM-dd). */
  dueDate: string;
  status: BillStatus;
  accountNumber?: string;
  notes?: string;
  /** ISO timestamp. */
  createdAt: string;
  /** ISO timestamp. */
  updatedAt: string;
}

/**
 * The data required to create or update a bill. Server-managed fields
 * (id, createdAt, updatedAt) are intentionally excluded.
 */
export type BillPayload = Omit<Bill, 'id' | 'createdAt' | 'updatedAt'>;

/**
 * Aggregated metrics for the dashboard summary cards.
 */
export interface BillSummary {
  total: number;
  pending: number;
  paid: number;
  overdue: number;
  outstandingAmount: number;
}

/** Human-readable labels for {@link BillStatus}. */
export const BILL_STATUS_LABELS: Record<BillStatus, string> = {
  [BillStatus.Pending]: 'Pending',
  [BillStatus.Paid]: 'Paid',
  [BillStatus.Overdue]: 'Overdue',
};

/** Human-readable labels for {@link BillCategory}. */
export const BILL_CATEGORY_LABELS: Record<BillCategory, string> = {
  [BillCategory.Utilities]: 'Utilities',
  [BillCategory.Rent]: 'Rent',
  [BillCategory.Insurance]: 'Insurance',
  [BillCategory.Subscription]: 'Subscription',
  [BillCategory.CreditCard]: 'Credit Card',
  [BillCategory.Loan]: 'Loan',
  [BillCategory.Telecom]: 'Telecom',
  [BillCategory.Other]: 'Other',
};

/** Convenience list for building dropdowns. */
export const BILL_CATEGORY_OPTIONS: Array<{ value: BillCategory; label: string }> =
  (Object.keys(BILL_CATEGORY_LABELS) as BillCategory[]).map((value) => ({
    value,
    label: BILL_CATEGORY_LABELS[value],
  }));

/** Convenience list for building dropdowns. */
export const BILL_STATUS_OPTIONS: Array<{ value: BillStatus; label: string }> =
  (Object.keys(BILL_STATUS_LABELS) as BillStatus[]).map((value) => ({
    value,
    label: BILL_STATUS_LABELS[value],
  }));
