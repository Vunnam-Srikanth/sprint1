import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, delay, map, tap } from 'rxjs/operators';

import { environment } from '../../environments/environment';
import { PublicUser, RegisterPayload, User } from '../models/user.model';

/** Internal record tracking an in-progress password reset. */
interface PasswordResetRecord {
  email: string;
  otp: string;
  /** Epoch millis after which the OTP is invalid. */
  expiresAt: number;
  verified: boolean;
}

/**
 * Authentication and account management.
 *
 * There is no backend available, so credentials and the active session are
 * persisted in the browser. Every method returns an Observable so this service
 * can later be re-pointed at a real API without touching consumers.
 */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly apiUrl = `${environment.apiBaseUrl}/auth`;
  private readonly usersKey = 'paypilot_users';
  private readonly sessionKey = 'paypilot_session';
  private readonly resetKey = 'paypilot_password_reset';
  private readonly resetEmailKey = 'paypilot_reset_email';
  private readonly latencyMs = 500;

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
   * Authenticates against the built-in admin account or a locally registered
   * user. On success the session is persisted and broadcast.
   */
  login(username: string, password: string, recaptchaToken?: string): Observable<PublicUser> {
    if (recaptchaToken) {
      return this.http.post<{ success: boolean; user: PublicUser }>(`${this.apiUrl}/login`, {
        username,
        password,
        recaptchaToken
      }).pipe(
        map(res => res.user),
        catchError(() => this.localLogin(username, password))
      );
    }

    return this.localLogin(username, password);
  }

  private localLogin(username: string, password: string): Observable<PublicUser> {
    if (username === 'admin' && password === 'admin123') {
      const admin: PublicUser = {
        username: 'admin',
        fullName: 'Administrator',
        email: 'admin@paypilot.local',
      };
      return of(admin).pipe(
        delay(this.latencyMs),
        tap((user) => this.setSession(user))
      );
    }

    const users = this.getStoredUsers();
    const match = users.find(
      (u) =>
        (u.username || '').toLowerCase() === (username || '').toLowerCase() &&
        u.password === password
    );

    if (!match) {
      return throwError(new Error('Invalid username or password.')).pipe(
        delay(this.latencyMs)
      );
    }

    const safeUser = this.stripPassword(match);
    return of(safeUser).pipe(
      delay(this.latencyMs),
      tap((user) => this.setSession(user))
    );
  }

  /**
   * Registers a new user locally, rejecting duplicate usernames/emails.
   */
  /**
   * Registers a new user (including KYC + banking details) via the Spring Boot
   * backend. The backend enforces uniqueness of email, username, PAN and bank
   * account number and returns a conflict (409) with a message on duplicates.
   */
  register(payload: RegisterPayload, recaptchaToken?: string): Observable<{ success: true; user: PublicUser }> {
    const body: any = { ...payload };
    if (recaptchaToken) {
      body.recaptchaToken = recaptchaToken;
    }

    return this.http
      .post<{ message?: string }>(`${environment.apiBaseUrl}/users/register`, body)
      .pipe(
        map(() => {
          const safe: PublicUser = {
            fullName: payload.fullName,
            username: payload.username,
            email: payload.email,
            mobile: payload.mobile,
            address: payload.address,
            panNumber: payload.panNumber,
            accountNumber: payload.accountNumber,
            ifscCode: payload.ifscCode,
            bankName: payload.bankName,
          };
          return { success: true as const, user: safe };
        }),
        catchError((err) => throwError(new Error(this.mapRegisterError(err))))
      );
  }

  /**
   * Translates backend registration errors into friendly, field-specific
   * messages for the UI (409 = conflict, 400 = validation failure).
   */
  private mapRegisterError(err: any): string {
    if (err && err.status === 409) {
      const msg = err.error && err.error.message ? err.error.message : '';
      if (/pan/i.test(msg)) {
        return 'This PAN number is already registered.';
      }
      if (/account/i.test(msg)) {
        return 'This bank account number is already registered.';
      }
      if (/email/i.test(msg)) {
        return 'This email is already registered.';
      }
      if (/username/i.test(msg)) {
        return 'This username is already taken.';
      }
      return msg || 'An account with these details already exists.';
    }

    if (err && err.status === 400) {
      const msg =
        err.error && typeof err.error === 'string'
          ? err.error
          : err.error && err.error.message
          ? err.error.message
          : '';
      if (/pan/i.test(msg)) {
        return 'Invalid PAN number. Use the format ABCDE1234F.';
      }
      if (/ifsc/i.test(msg)) {
        return 'Invalid IFSC code. Use the format SBIN0001234.';
      }
      if (/account/i.test(msg)) {
        return 'Invalid bank account number. It must be 9-18 digits.';
      }
      if (msg) {
        return msg;
      }
      return 'Some details are invalid. Please review the form and try again.';
    }

    if (err && err.status === 0) {
      return 'Cannot reach the PayPilot backend. Is the Spring Boot server running at http://localhost:8080?';
    }

    return this.extractHttpError(err, 'Registration failed. Please try again.');
  }

  /**
   * Updates the current user's profile fields and syncs both the stored user
   * record and the active session.
   */
  updateProfile(changes: Partial<Pick<User, 'fullName' | 'email' | 'mobile' | 'address'>>): Observable<PublicUser> {
    const current = this.currentUserSubject.value;
    if (!current) {
      return throwError(new Error('No authenticated user.')).pipe(delay(this.latencyMs));
    }

    const users = this.getStoredUsers();
    const index = users.findIndex(
      (u) => (u.username || '').toLowerCase() === (current.username || '').toLowerCase()
    );

    if (index !== -1) {
      users[index] = { ...users[index], ...changes };
      this.saveUsers(users);
    }

    const updated: PublicUser = { ...current, ...changes };
    this.setSession(updated);
    return of(updated).pipe(delay(this.latencyMs));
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
   * Seconds remaining before the current OTP expires (0 if none/expired).
   */
  getOtpSecondsRemaining(): number {
    const record = this.readResetRecord();
    if (!record) {
      return 0;
    }
    return Math.max(0, Math.ceil((record.expiresAt - Date.now()) / 1000));
  }

  /**
   * Starts a password reset by asking the Spring Boot backend to generate and
   * email a short-lived OTP. We only persist a local tracking record (email +
   * expiry) so the UI can run the countdown and gate the final password change.
   *
   * Backend: POST /api/auth/send-otp  { email }
   */
  requestPasswordReset(
    email: string
  ): Observable<{ email: string; otp: string; delivered: boolean; validitySeconds: number }> {
    const normalized = (email || '').trim().toLowerCase();
    return this.http
      .post<{ delivered: boolean; validitySeconds?: number; message?: string }>(
        `${this.apiUrl}/send-otp`,
        { email: normalized }
      )
      .pipe(
        map((res) => {
          const ttl = res.validitySeconds || environment.otpValiditySeconds || 300;
          this.storeResetRecord(normalized, '', ttl);
          return {
            email: normalized,
            otp: '',
            delivered: !!res.delivered,
            validitySeconds: ttl,
          };
        }),
        catchError((err) =>
          throwError(
            new Error(
              this.extractHttpError(err, 'Could not send the OTP. Please try again.')
            )
          )
        )
      );
  }

  /**
   * Verifies an OTP for the given email. Marks the reset request as verified
   * so a password change can proceed.
   */
  verifyOtp(email: string, otp: string): Observable<true> {
    const normalized = (email || '').trim().toLowerCase();
    return this.http
      .post(`${this.apiUrl}/verify-otp`, {
        email: normalized,
        otp: (otp || '').trim(),
      })
      .pipe(
        map(() => {
          this.markResetVerified(normalized);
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
   * Sets a new password for the email that completed OTP verification.
   */
  resetPassword(email: string, newPassword: string): Observable<true> {
    const record = this.readResetRecord();
    const normalized = (email || '').trim().toLowerCase();

    if (!record || record.email !== normalized || !record.verified) {
      return throwError(
        new Error('Your OTP has not been verified. Please start again.')
      ).pipe(delay(this.latencyMs));
    }

    return this.http
      .post(`${this.apiUrl}/reset-password`, {
        email: normalized,
        newPassword,
      })
      .pipe(
        map(() => {
          this.clearResetState();
          return true as const;
        }),
        catchError((err) =>
          throwError(
            new Error(this.extractHttpError(err, 'Could not reset the password.'))
          )
        )
      );
  }

  /** Persists local tracking state for an in-progress reset. */
  private storeResetRecord(email: string, otp: string, validitySeconds: number): void {
    const record: PasswordResetRecord = {
      email,
      otp,
      expiresAt: Date.now() + validitySeconds * 1000,
      verified: false,
    };
    localStorage.setItem(this.resetKey, JSON.stringify(record));
    localStorage.setItem(this.resetEmailKey, email);
  }

  /** Marks the local reset record as verified (used with the backend flow). */
  private markResetVerified(email: string): void {
    const existing = this.readResetRecord();
    const record: PasswordResetRecord = existing && existing.email === email
      ? { ...existing, verified: true }
      : { email, otp: '', expiresAt: Date.now() + 5 * 60 * 1000, verified: true };
    localStorage.setItem(this.resetKey, JSON.stringify(record));
    localStorage.setItem(this.resetEmailKey, email);
  }

  /** Extracts a human-readable message from an HttpErrorResponse. */
  private extractHttpError(err: any, fallback: string): string {
    if (err && err.error && typeof err.error === 'object' && err.error.message) {
      return err.error.message;
    }
    if (err && typeof err.error === 'string' && err.error) {
      return err.error;
    }
    if (err && err.status === 0) {
      return 'Cannot reach the PayPilot backend. Is the Spring Boot server running at http://localhost:8080?';
    }
    return fallback;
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

  private getStoredUsers(): User[] {
    try {
      const raw = localStorage.getItem(this.usersKey);
      const parsed = raw ? (JSON.parse(raw) as User[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private saveUsers(users: User[]): void {
    localStorage.setItem(this.usersKey, JSON.stringify(users));
  }

  private stripPassword(user: User): PublicUser {
    const { password, ...safe } = user;
    return safe;
  }
}
