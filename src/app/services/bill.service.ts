import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { delay } from 'rxjs/operators';

import { AuthService } from './auth.service';
import {
  Bill,
  BillPayload,
  BillStatus,
  BillSummary,
} from '../models/bill.model';

/**
 * Handles persistence and retrieval of {@link Bill} records.
 *
 * The application currently has no backend, so records are stored in the
 * browser's localStorage. All public methods return Observables and simulate
 * network latency so the API can be swapped for a real HttpClient
 * implementation without changing any component code.
 */
@Injectable({
  providedIn: 'root',
})
export class BillService {
  private readonly storageKey = 'paypilot_bills';
  private readonly latencyMs = 350;

  /** Reactive stream of the current bill collection. */
  private readonly billsSubject = new BehaviorSubject<Bill[]>([]);

  /** Observable consumers can subscribe to for live updates. */
  readonly bills$ = this.billsSubject.asObservable();

  constructor(private authService: AuthService) {}

  /**
   * Returns bills belonging to the currently authenticated user,
   * sorted by due date ascending.
   */
  getBills(): Observable<Bill[]> {
    const userId = this.currentUserId();
    const bills = userId ? this.read().filter((b) => b.userId === userId) : [];
    return of(this.sortByDueDate(bills)).pipe(delay(this.latencyMs));
  }

  /**
   * Returns a single bill by id, or errors if it does not exist or does not
   * belong to the current user.
   */
  getBill(id: string): Observable<Bill> {
    const userId = this.currentUserId();
    const bill = this.read().find((b) => b.id === id && b.userId === userId);
    if (!bill) {
      return throwError(new Error(`Bill with id "${id}" was not found.`)).pipe(
        delay(this.latencyMs)
      );
    }
    return of(bill).pipe(delay(this.latencyMs));
  }

  /**
   * Creates a new bill owned by the current user and returns the persisted record.
   */
  createBill(payload: BillPayload): Observable<Bill> {
    const userId = this.currentUserId();
    if (!userId) {
      return throwError(new Error('No authenticated user.')).pipe(delay(this.latencyMs));
    }

    const now = new Date().toISOString();
    const bill: Bill = {
      ...payload,
      userId,
      id: this.generateId(),
      createdAt: now,
      updatedAt: now,
    };

    const bills = [...this.read(), bill];
    this.write(bills);
    return of(bill).pipe(delay(this.latencyMs));
  }

  /**
   * Updates an existing bill owned by the current user and returns the updated record.
   */
  updateBill(id: string, payload: BillPayload): Observable<Bill> {
    const userId = this.currentUserId();
    const bills = this.read();
    const index = bills.findIndex((b) => b.id === id && b.userId === userId);
    if (index === -1) {
      return throwError(new Error(`Bill with id "${id}" was not found.`)).pipe(
        delay(this.latencyMs)
      );
    }

    const updated: Bill = {
      ...bills[index],
      ...payload,
      userId,
      id,
      updatedAt: new Date().toISOString(),
    };
    bills[index] = updated;
    this.write(bills);
    return of(updated).pipe(delay(this.latencyMs));
  }

  /**
   * Marks a bill as paid. Convenience wrapper around {@link updateBill}.
   */
  markAsPaid(id: string): Observable<Bill> {
    const userId = this.currentUserId();
    const bill = this.read().find((b) => b.id === id && b.userId === userId);
    if (!bill) {
      return throwError(new Error(`Bill with id "${id}" was not found.`)).pipe(
        delay(this.latencyMs)
      );
    }
    const { id: _id, createdAt: _c, updatedAt: _u, ...payload } = bill;
    return this.updateBill(id, { ...payload, status: BillStatus.Paid });
  }

  /**
   * Deletes a bill by id owned by the current user.
   */
  deleteBill(id: string): Observable<void> {
    const userId = this.currentUserId();
    const bills = this.read().filter((b) => !(b.id === id && b.userId === userId));
    this.write(bills);
    return of(void 0).pipe(delay(this.latencyMs));
  }

  /**
   * Computes aggregated metrics for dashboard summary cards for the current user.
   */
  getSummary(): Observable<BillSummary> {
    const userId = this.currentUserId();
    const bills = userId ? this.read().filter((b) => b.userId === userId) : [];
    const summary: BillSummary = {
      total: bills.length,
      pending: bills.filter((b) => b.status === BillStatus.Pending).length,
      paid: bills.filter((b) => b.status === BillStatus.Paid).length,
      overdue: bills.filter((b) => b.status === BillStatus.Overdue).length,
      outstandingAmount: bills
        .filter((b) => b.status !== BillStatus.Paid)
        .reduce((sum, b) => sum + (Number(b.amount) || 0), 0),
    };
    return of(summary).pipe(delay(this.latencyMs));
  }

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  private sortByDueDate(bills: Bill[]): Bill[] {
    return [...bills].sort(
      (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    );
  }

  private read(): Bill[] {
    try {
      const raw = localStorage.getItem(this.storageKey);
      const parsed = raw ? (JSON.parse(raw) as Bill[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private write(bills: Bill[]): void {
    localStorage.setItem(this.storageKey, JSON.stringify(bills));
    this.billsSubject.next(this.sortByDueDate(bills));
  }

  private generateId(): string {
    return `bill_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 8)}`;
  }

  private currentUserId(): string | null {
    const user = this.authService.currentUser;
    return user ? user.username : null;
  }
}
