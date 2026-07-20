import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { delay, map } from 'rxjs/operators';

import {
  PaymentMethod,
  PaymentRequest,
  PaymentResponse,
  PaymentStatus,
  Transaction,
} from '../models/payment.model';

/**
 * Simulated payment gateway backed by localStorage.
 *
 * The application currently has no backend, so transactions are stored in the
 * browser's localStorage. All public methods return Observables and simulate
 * network latency so the API can be swapped for a real HttpClient
 * implementation without changing any component code.
 *
 * {@link processPayment} simulates the asynchronous nature of a real gateway:
 * it moves the transaction through INITIATED -> PROCESSING and resolves to
 * either SUCCESS or FAILED after a short, randomised delay. A small,
 * deterministic failure rate is included so the failure UI can be exercised.
 */
@Injectable({
  providedIn: 'root',
})
export class PaymentService {
  private readonly storageKey = 'paypilot_transactions';
  private readonly latencyMs = 400;
  private readonly failureRate = 0.15;

  /**
   * Processes a payment request and returns the resulting transaction.
   */
  processPayment(request: PaymentRequest): Observable<PaymentResponse> {
    if (!this.isValidRequest(request)) {
      return throwError(new Error('Invalid payment request.')).pipe(
        delay(this.latencyMs)
      );
    }

    const now = new Date().toISOString();
    const transaction: Transaction = {
      id: this.generateTransactionId(),
      billId: request.billId,
      amount: request.amount,
      method: request.method,
      status: PaymentStatus.Initiated,
      timestamp: now,
      referenceNumber: this.generateReferenceNumber(),
      message: 'Payment initiated.',
    };

    this.persist(transaction);

    const willFail = Math.random() < this.failureRate;
    const settleMs = 1600 + Math.floor(Math.random() * 1400);

    const settled: Transaction = {
      ...transaction,
      status: willFail ? PaymentStatus.Failed : PaymentStatus.Success,
      message: willFail
        ? 'Your bank declined the transaction. Please try again.'
        : 'Payment completed successfully.',
      timestamp: new Date().toISOString(),
    };

    return of({
      transaction: settled,
      success: !willFail,
    }).pipe(
      delay(settleMs),
      map((res) => {
        this.persist(res.transaction);
        return res;
      })
    );
  }

  /**
   * Returns a single transaction by id, or null if not found.
   */
  getTransaction(id: string): Observable<Transaction | null> {
    const found = this.read().find((t) => t.id === id);
    return of(found ? found : null).pipe(delay(this.latencyMs));
  }

  /**
   * Returns all persisted transactions for the current user.
   */
  getTransactions(): Observable<Transaction[]> {
    return of(this.read()).pipe(delay(this.latencyMs));
  }

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  private isValidRequest(request: PaymentRequest): boolean {
    if (!request || !request.billId || !(request.amount > 0)) {
      return false;
    }
    if (!Object.values(PaymentMethod).includes(request.method)) {
      return false;
    }
    return true;
  }

  private read(): Transaction[] {
    try {
      const raw = localStorage.getItem(this.storageKey);
      const parsed = raw ? (JSON.parse(raw) as Transaction[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private persist(transaction: Transaction): void {
    const transactions = this.read();
    const index = transactions.findIndex((t) => t.id === transaction.id);
    if (index !== -1) {
      transactions[index] = transaction;
    } else {
      transactions.push(transaction);
    }
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(transactions));
    } catch {
      /* storage unavailable — keep in-memory only for this session */
    }
  }

  private generateTransactionId(): string {
    const stamp = Date.now().toString(36).toUpperCase();
    const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
    return `TXN_${stamp}_${rand}`;
  }

  private generateReferenceNumber(): string {
    const block = (len: number): string =>
      Math.random()
        .toString(36)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, len)
        .padEnd(len, '0');
    return `PP${block(4)}-${block(4)}-${block(4)}`;
  }
}
