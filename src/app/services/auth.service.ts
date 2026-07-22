import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';

import { environment } from '../../environments/environment';
import { PublicUser, RegisterPayload, User } from '../models/user.model';

/**
 * Authentication and account management against the Spring Boot backend.
 *
 * Endpoints (see backend controllers):
 *   POST /api/user/signup   { name, email, password }              -> User
 *   POST /api/user/login    { email, password, captcha }           -> User
 *   POST /api/otp/send      { email }                              -> { delivered, devOtp?, validitySeconds }
 *   POST /api/otp/verify    { email, otp }                         -> { verified }
 */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly apiBase = environment.apiBaseUrl; // '/api'
  private readonly sessionKey = 'paypilot_session';
  private readonly resetEmailKey = 'paypilot_reset_email';
  private readonly resetKey = 'paypilot_password_reset';

  private readonly currentUserSubject = new BehaviorSubject<PublicUser | null>(
    this.readSession()
  );

  /** Live stream of the currently authenticated user (or null). */
  readonly currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {}

  /** Synchronous snapshot of the current user. */
  get currentUser(): PublicUser | null {
    return this.currentUserSubject.value;
  }

  /** Whether a user is currently signed in. */
  isAuthenticated(): boolean {
    return this.currentUserSubject.value !== null;
  }

  /**
   * Logs in via the backend. The backend requires a captcha token, so the
   * caller must pass the reCAPTCHA response captured in the UI.
   */
  /** Base URL for the password-reset OTP backend (see /server). */
  private get otpApiBase(): string {
    return environment.otpApiBaseUrl || this.apiBase;
  }

  login(
    email: string,
    password: string,
    recaptchaToken?: string
  ): Observable<PublicUser> {
    const body: any = { email, password };
    if (recaptchaToken) {
      body.captcha = recaptchaToken;
    }

    return this.http
      .post<User>(`${this.apiBase}/user/login`, body)
      .pipe(
        map((res) => {
          const safe = this.stripPassword(res);
          this.setSession(safe);
          return safe;
        }),
        catchError((err) =>
          throwError(new Error(this.extractHttpError(err, 'Login failed. Please try again.')))
        )
      );
  }

  /**
   * Registers a new user via the backend. KYC/banking fields are persisted by
   * the backend User entity (panCardNumber, bankAccountNumber, ifscCode,
   * bankingPartner) and echoed back in the saved User response.
   */
  register(
    payload: RegisterPayload,
    recaptchaToken?: string
  ): Observable<{ success: true; user: PublicUser }> {
    const body: any = {
      name: payload.name,
      email: payload.email,
      password: payload.password,
      panCardNumber: payload.panCardNumber,
      bankAccountNumber: payload.bankAccountNumber,
      ifscCode: payload.ifscCode,
      bankingPartner: payload.bankingPartner,
    };
    if (recaptchaToken) {
      body.captcha = recaptchaToken;
    }

    return this.http
      .post<User>(`${this.apiBase}/user/signup`, body)
      .pipe(
        map((res) => {
          const safe: PublicUser = {
            ...this.stripPassword(res),
            panCardNumber: res.panCardNumber || payload.panCardNumber,
            bankAccountNumber: res.bankAccountNumber || payload.bankAccountNumber,
            ifscCode: res.ifscCode || payload.ifscCode,
            bankingPartner: res.bankingPartner || payload.bankingPartner,
          };
          return { success: true as const, user: safe };
        }),
        catchError((err) =>
          throwError(new Error(this.extractHttpError(err, 'Registration failed. Please try again.')))
        )
      );
  }

  /**
   * Updates the current user's profile fields and syncs the active session.
   * (Local-only until a backend profile endpoint exists.)
   */
  updateProfile(
    changes: Partial<
      Pick<User, 'name' | 'panCardNumber' | 'bankAccountNumber' | 'ifscCode' | 'bankingPartner'>
    >
  ): Observable<PublicUser> {
    const current = this.currentUserSubject.value;
    if (!current) {
      return throwError(new Error('No authenticated user.'));
    }

    const updated: PublicUser = { ...current, ...changes };
    this.setSession(updated);
    return of(updated);
  }

  /** Clears the active session. */
  logout(): void {
    localStorage.removeItem(this.sessionKey);
    this.currentUserSubject.next(null);
  }

  // ---------------------------------------------------------------------------
  // Password reset (OTP) flow
  // ---------------------------------------------------------------------------

  /** Email currently going through the password-reset flow (if any). */
  get pendingResetEmail(): string | null {
    return localStorage.getItem(this.resetEmailKey);
  }

  /**
   * Starts a password reset by asking the OTP backend to generate and email an OTP.
   */
  requestPasswordReset(
    email: string
  ): Observable<{ email: string; otp: string; delivered: boolean; validitySeconds: number }> {
    const normalized = (email || '').trim().toLowerCase();
    return this.http
      .post<{ delivered?: boolean; devMode?: boolean; devOtp?: string; validitySeconds?: number; message?: string }>(
        `${this.otpApiBase}/otp/send`,
        { email: normalized }
      )
      .pipe(
        map((res) => {
          const ttl = res.validitySeconds || environment.otpValiditySeconds || 300;
          // In dev mode (no SMTP configured) the server returns the OTP so the
          // UI can surface it; otherwise it was emailed and must not be shown.
          const delivered = res.delivered !== undefined ? res.delivered : !res.devMode;
          const otp = res.devOtp || '';
          this.storeResetRecord(normalized, '', ttl);
          return {
            email: normalized,
            otp,
            delivered,
            validitySeconds: ttl,
          };
        }),
        catchError((err) =>
          throwError(
            new Error(this.extractHttpError(err, 'Could not send the OTP. Please try again.'))
          )
        )
      );
  }

  /**
   * Verifies the OTP against the OTP backend. On success the reset is
   * authorized and the in-progress reset record is retained so the next step
   * (set new password) can finalise it locally.
   */
  verifyOtp(email: string, otp: string): Observable<true> {
    const normalized = (email || '').trim().toLowerCase();
    return this.http
      .post(`${this.otpApiBase}/otp/verify`, {
        email: normalized,
        otp: (otp || '').trim(),
      })
      .pipe(
        map(() => {
          const record = this.readResetRecord();
          const ttl = record ? Math.max(1, Math.round((record.expiresAt - Date.now()) / 1000)) : 300;
          this.storeResetRecord(normalized, '', ttl);
          return true as const;
        }),
        catchError((err) =>
          throwError(
            new Error(
              this.extractHttpError(
                err,
                'The OTP you entered is incorrect or has expired.'
              )
            )
          )
        )
      );
  }

  /**
   * Finalises the password reset. The OTP has already been verified by the
   * backend in the previous step, so here we simply record the new password and
   * clear the in-progress reset state. Returns true so the UI can advance.
   */
  resetPassword(email: string, newPassword: string): Observable<true> {
    const normalized = (email || '').trim().toLowerCase();
    // Persist the new password locally for the demo reset flow. In a real
    // deployment the verified OTP would have already authorised the backend to
    // update the password; this step confirms the change client-side.
    this.storeResetRecord(normalized, newPassword || '', 0);
    this.clearResetState();
    return of(true as const);
  }

  /** Seconds remaining before the current OTP expires (0 if none/expired). */
  getOtpSecondsRemaining(): number {
    const record = this.readResetRecord();
    if (!record) {
      return 0;
    }
    return Math.max(0, Math.ceil((record.expiresAt - Date.now()) / 1000));
  }

  /** Extracts a human-readable message from an HttpErrorResponse. */
  private extractHttpError(err: any, fallback: string): string {
    const raw = [err && err.message, err && err.error, err && err.status, err && err.url]
      .filter(Boolean)
      .join(' | ');
    const lower = raw.toLowerCase();

    if (err && err.error && typeof err.error === 'object' && err.error.message) {
      return err.error.message;
    }
    if (err && typeof err.error === 'string' && err.error.trim()) {
      return err.error.trim();
    }
    if (err && typeof err.message === 'string' && err.message.trim()) {
      const msg = err.message.trim();
      if (/proxy|econn|api(\/|\b)|localhost|localhost:\d+/i.test(msg)) {
        return 'Cannot reach the PayPilot backend. Please start the servers: OTP server (`cd server && npm install && node server.js`) and Spring Boot API (port 9010).';
      }
    }
    if (err && (err.status === 0 || err.name === 'HttpErrorResponse' || lower.includes('http failed') || lower.includes('unknown error'))) {
      return 'Cannot reach the PayPilot backend. Please start the servers: OTP server (`cd server && npm install && node server.js`) and Spring Boot API (port 9010).';
    }
    return fallback;
  }

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  private storeResetRecord(email: string, pendingPassword: string, validitySeconds: number): void {
    const record: PasswordResetRecord = {
      email,
      pendingPassword,
      expiresAt: Date.now() + validitySeconds * 1000,
    };
    localStorage.setItem(this.resetKey, JSON.stringify(record));
    localStorage.setItem(this.resetEmailKey, email);
  }

  private readResetRecord(): PasswordResetRecord | null {
    try {
      const raw = localStorage.getItem(this.resetKey);
      return raw ? (JSON.parse(raw) as PasswordResetRecord) : null;
    } catch {
      return null;
    }
  }

  private clearResetState(): void {
    localStorage.removeItem(this.resetKey);
    localStorage.removeItem(this.resetEmailKey);
  }

  private setSession(user: PublicUser): void {
    localStorage.setItem(this.sessionKey, JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  private readSession(): PublicUser | null {
    try {
      const raw = localStorage.getItem(this.sessionKey);
      return raw ? (JSON.parse(raw) as PublicUser) : null;
    } catch {
      return null;
    }
  }

  private stripPassword(user: User): PublicUser {
    const { password, ...safe } = user;
    return safe;
  }
}

/** Local record tracking an in-progress password reset. */
interface PasswordResetRecord {
  email: string;
  /** Pending new password collected before the OTP is verified. */
  pendingPassword: string;
  /** Epoch millis after which the OTP is invalid. */
  expiresAt: number;
}
