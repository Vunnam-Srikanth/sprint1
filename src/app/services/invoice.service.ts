import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { delay } from 'rxjs/operators';

import { AuthService } from './auth.service';
import { Invoice, InvoicePayload, INVOICE_STATUS_LABELS } from '../models/invoice.model';

@Injectable({
  providedIn: 'root',
})
export class InvoiceService {
  private readonly storageKey = 'paypilot_invoices';
  private readonly latencyMs = 250;
  private readonly invoicesSubject = new BehaviorSubject<Invoice[]>([]);
  readonly invoices$ = this.invoicesSubject.asObservable();

  constructor(private authService: AuthService) {}

  getInvoices(): Observable<Invoice[]> {
    const userId = this.currentUserId();
    const invoices = userId ? this.read().filter((inv) => inv.userId === userId) : [];
    return of(this.sortByDate(invoices)).pipe(delay(this.latencyMs));
  }

  getInvoice(id: string): Observable<Invoice> {
    const userId = this.currentUserId();
    const invoice = this.read().find((inv) => inv.id === id && inv.userId === userId);
    if (!invoice) {
      return throwError(new Error(`Invoice with id "${id}" was not found.`)).pipe(delay(this.latencyMs));
    }
    return of(invoice).pipe(delay(this.latencyMs));
  }

  createInvoice(payload: InvoicePayload): Observable<Invoice> {
    const userId = this.currentUserId();
    if (!userId) {
      return throwError(new Error('No authenticated user.')).pipe(delay(this.latencyMs));
    }

    const now = new Date().toISOString();
    const invoice: Invoice = {
      ...payload,
      userId,
      id: this.generateId(),
      number: this.generateNumber(),
      issuedAt: now,
    };

    const invoices = [...this.read(), invoice];
    this.write(invoices);
    return of(invoice).pipe(delay(this.latencyMs));
  }

  updateInvoice(id: string, payload: Partial<InvoicePayload>): Observable<Invoice> {
    const userId = this.currentUserId();
    const invoices = this.read();
    const index = invoices.findIndex((inv) => inv.id === id && inv.userId === userId);
    if (index === -1) {
      return throwError(new Error(`Invoice with id "${id}" was not found.`)).pipe(delay(this.latencyMs));
    }

    const updated: Invoice = {
      ...invoices[index],
      ...payload,
      userId,
      id,
      paidAt: payload.status === 'PAID' && invoices[index].status !== 'PAID' ? new Date().toISOString() : invoices[index].paidAt,
    };
    invoices[index] = updated;
    this.write(invoices);
    return of(updated).pipe(delay(this.latencyMs));
  }

  deleteInvoice(id: string): Observable<void> {
    const userId = this.currentUserId();
    const invoices = this.read().filter((inv) => !(inv.id === id && inv.userId === userId));
    this.write(invoices);
    return of(void 0).pipe(delay(this.latencyMs));
  }

  getSummary(): Observable<{ total: number; paid: number; pending: number; overdue: number; totalAmount: number; paidAmount: number }> {
    const userId = this.currentUserId();
    const invoices = userId ? this.read().filter((inv) => inv.userId === userId) : [];
    const summary = {
      total: invoices.length,
      paid: invoices.filter((inv) => inv.status === 'PAID').length,
      pending: invoices.filter((inv) => ['DRAFT', 'SENT', 'VIEWED'].includes(inv.status)).length,
      overdue: invoices.filter((inv) => inv.status === 'OVERDUE').length,
      totalAmount: invoices.reduce((s, inv) => s + Number(inv.amount), 0),
      paidAmount: invoices.filter((inv) => inv.status === 'PAID').reduce((s, inv) => s + Number(inv.amount), 0),
    };
    return of(summary).pipe(delay(this.latencyMs));
  }

  private read(): Invoice[] {
    try {
      const raw = localStorage.getItem(this.storageKey);
      const parsed = raw ? (JSON.parse(raw) as Invoice[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private write(invoices: Invoice[]): void {
    localStorage.setItem(this.storageKey, JSON.stringify(invoices));
    this.invoicesSubject.next(this.sortByDate(invoices));
  }

  private sortByDate(invoices: Invoice[]): Invoice[] {
    return [...invoices].sort(
      (a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime()
    );
  }

  private generateId(): string {
    return `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  private generateNumber(): string {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `INV-${num}`;
  }

  private currentUserId(): string | null {
    const user = this.authService.currentUser;
    return user ? user.email : null;
  }
}
