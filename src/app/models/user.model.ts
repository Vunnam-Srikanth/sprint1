/**
 * Domain model for an application user, aligned with the backend User.java entity.
 */
export interface User {
  id?: number;
  name: string;
  email: string;
  password?: string;
  panCardNumber?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  bankingPartner?: string;
}

/** User shape that is safe to expose to the UI (no credentials). */
export type PublicUser = Omit<User, 'password'>;

/** Payload sent to the registration API (KYC + banking details). */
export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  panCardNumber?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  bankingPartner?: string;
}

/** Selectable banking partners for the KYC dropdown. */
export const BANKING_PARTNERS = [
  'State Bank of India',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank',
  'Canara Bank',
  'Union Bank of India',
  'Bank of Baroda',
];
