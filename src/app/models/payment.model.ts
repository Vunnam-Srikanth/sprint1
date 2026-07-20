/**
 * Payment method supported by the PayPilot payment gateway.
 */
export enum PaymentMethod {
  Card = 'CARD',
  Upi = 'UPI',
  Netbanking = 'NETBANKING',
  Wallet = 'WALLET',
}

/**
 * Lifecycle status of a payment transaction.
 */
export enum PaymentStatus {
  Initiated = 'INITIATED',
  Processing = 'PROCESSING',
  Success = 'SUCCESS',
  Failed = 'FAILED',
  Refunded = 'REFUNDED',
}

/**
 * A single payment transaction persisted in PayPilot.
 */
export interface Transaction {
  id: string;
  billId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  /** ISO timestamp of when the transaction was recorded. */
  timestamp: string;
  referenceNumber: string;
  message: string;
}

/**
 * Card-specific details captured for a CARD payment.
 */
export interface CardDetails {
  cardNumber: string;
  cardHolder: string;
  /** Stored as MM/YY. */
  expiry: string;
  cvv: string;
}

/**
 * UPI-specific details captured for a UPI payment.
 */
export interface UpiDetails {
  upiId: string;
}

/**
 * Netbanking-specific details captured for a NETBANKING payment.
 */
export interface NetbankingDetails {
  bankCode: string;
  bankName: string;
}

/**
 * Payload required to initiate a payment.
 */
export interface PaymentRequest {
  billId: string;
  amount: number;
  method: PaymentMethod;
  card?: CardDetails;
  upi?: UpiDetails;
  netbanking?: NetbankingDetails;
}

/**
 * Result returned by the payment gateway after processing a request.
 */
export interface PaymentResponse {
  transaction: Transaction;
  success: boolean;
}

/** Human-readable labels for {@link PaymentMethod}. */
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.Card]: 'Credit / Debit Card',
  [PaymentMethod.Upi]: 'UPI',
  [PaymentMethod.Netbanking]: 'Netbanking',
  [PaymentMethod.Wallet]: 'Wallet',
};

/** Human-readable labels for {@link PaymentStatus}. */
export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  [PaymentStatus.Initiated]: 'Initiated',
  [PaymentStatus.Processing]: 'Processing',
  [PaymentStatus.Success]: 'Success',
  [PaymentStatus.Failed]: 'Failed',
  [PaymentStatus.Refunded]: 'Refunded',
};
