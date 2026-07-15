/**
 * Domain model for an application user.
 */
export interface User {
  id?: number;
  fullName: string;
  username: string;
  email: string;
  mobile?: string;
  address?: string;
  panNumber?: string;
  accountNumber?: string;
  ifscCode?: string;
  bankName?: string;
  /** Only present in local storage; never expose beyond the auth layer. */
  password?: string;
}

/** User shape that is safe to expose to the UI (no credentials). */
export type PublicUser = Omit<User, 'password'>;

/** Payload sent to the registration API (KYC + banking details). */
export interface RegisterPayload {
  fullName: string;
  username: string;
  email: string;
  mobile?: string;
  address?: string;
  panNumber?: string;
  accountNumber?: string;
  ifscCode?: string;
  bankName?: string;
  password: string;
}
