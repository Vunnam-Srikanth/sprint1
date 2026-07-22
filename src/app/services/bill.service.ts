import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { delay } from 'rxjs/operators';

import { AuthService } from './auth.service';
import { InvoiceService } from './invoice.service';
import { NotificationService } from './notification.service';
import {
  Bill,
  BillCategory,
  BillPayload,
  BillStatus,
  BillSummary,
} from '../models/bill.model';
import { InvoicePayload } from '../models/invoice.model';
import { ImportBillPayload } from './transaction-import.service';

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

  constructor(
    private authService: AuthService,
    private invoiceService: InvoiceService,
    private notificationService: NotificationService,
  ) {
    this.seedIfEmpty();
  }

  private seedIfEmpty(): void {
    if (this.read().length > 0) {
      return;
    }
    const user = this.authService.currentUser;
    const userId = user ? user.email : 'demo@paypilot.local';
    const today = new Date();
    const addDays = (days: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() + days);
      return d.toISOString().slice(0, 10);
    };

    const seed: Bill[] = [
      {
        id: 'bill_seed_1',
        name: 'Electricity Bill',
        payee: 'Tata Power',
        category: BillCategory.Utilities,
        amount: 3200,
        dueDate: addDays(2),
        status: BillStatus.Pending,
        accountNumber: 'ACC-001',
        notes: 'Monthly electricity bill',
        userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'bill_seed_2',
        name: 'Rent Payment',
        payee: 'Prestige Ozone',
        category: BillCategory.Rent,
        amount: 25000,
        dueDate: addDays(5),
        status: BillStatus.Pending,
        accountNumber: 'ACC-002',
        notes: 'Monthly rent for office space',
        userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'bill_seed_3',
        name: 'Internet Broadband',
        payee: 'Airtel Fiber',
        category: BillCategory.Telecom,
        amount: 1499,
        dueDate: addDays(1),
        status: BillStatus.Pending,
        accountNumber: 'ACC-003',
        notes: 'High-speed fiber connection',
        userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'bill_seed_4',
        name: 'Health Insurance',
        payee: 'Star Health',
        category: BillCategory.Insurance,
        amount: 8500,
        dueDate: addDays(12),
        status: BillStatus.Pending,
        accountNumber: 'ACC-004',
        notes: 'Annual health insurance premium',
        userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'bill_seed_5',
        name: 'Netflix Subscription',
        payee: 'Netflix',
        category: BillCategory.Subscription,
        amount: 649,
        dueDate: addDays(-3),
        status: BillStatus.Overdue,
        accountNumber: 'ACC-005',
        notes: 'Premium monthly subscription',
        userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'bill_seed_6',
        name: 'Office Supplies',
        payee: 'Amazon Business',
        category: BillCategory.Other,
        amount: 4200,
        dueDate: addDays(20),
        status: BillStatus.Pending,
        accountNumber: 'ACC-006',
        notes: 'Quarterly office supplies',
        userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'bill_seed_7',
        name: 'Cloud Services',
        payee: 'AWS',
        category: BillCategory.Subscription,
        amount: 12500,
        dueDate: addDays(8),
        status: BillStatus.Pending,
        accountNumber: 'ACC-007',
        notes: 'Monthly cloud hosting charges',
        userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'bill_seed_8',
        name: 'Vehicle Loan',
        payee: 'HDFC Bank',
        category: BillCategory.Loan,
        amount: 18500,
        dueDate: addDays(15),
        status: BillStatus.Pending,
        accountNumber: 'ACC-008',
        notes: 'Monthly car loan EMI',
        userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    this.write(seed);
  }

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
   * Bulk import of bills for the current user.
   *
   * Each payload may carry an `importId` (the original CSV identifier). Bills
   * with an `importId` that already exists for the user are treated as updates
   * (upsert); new ones are created. Returns a summary of created vs. updated
   * records plus any failures.
   */
  importBills(
    payloads: ImportBillPayload[],
  ): Observable<{ created: number; updated: number; failed: number }> {
    const userId = this.currentUserId();
    if (!userId) {
      return throwError(new Error('No authenticated user.')).pipe(delay(this.latencyMs));
    }

    const bills = this.read();
    let created = 0;
    let updated = 0;
    let failed = 0;
    const now = new Date().toISOString();

    for (const incoming of payloads) {
      const { importId, id: _omit, createdAt: _c, updatedAt: _u, ...data } = incoming as any;
      const existingIndex = importId
        ? bills.findIndex((b) => b.userId === userId && b.id === importId)
        : -1;

      try {
        if (existingIndex >= 0) {
          bills[existingIndex] = {
            ...bills[existingIndex],
            ...(data as BillPayload),
            userId,
            id: importId as string,
            updatedAt: now,
          };
          updated++;
        } else {
          const bill: Bill = {
            ...(data as BillPayload),
            userId,
            id: importId || this.generateId(),
            createdAt: now,
            updatedAt: now,
          };
          bills.push(bill);
          created++;
        }
      } catch {
        failed++;
      }
    }

    this.write(bills);
    const result = { created, updated, failed };
    return of(result).pipe(delay(this.latencyMs));
  }

  /**
   * Returns the set of bill IDs already owned by the current user. Used by the
   * transaction importer for duplicate detection.
   */
  getExistingIds(): Set<string> {
    const userId = this.currentUserId();
    const bills = userId ? this.read().filter((b) => b.userId === userId) : [];
    return new Set(bills.map((b) => b.id));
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
    this.notificationService.success(
      `Bill "${bill.name}" | Payee: ${bill.payee} | Amount: ₹${Number(bill.amount).toLocaleString('en-IN')} | Due: ${bill.dueDate} | Status: ${bill.status} created successfully.`
    );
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
   * Also generates an invoice for the paid bill.
   */
  markAsPaid(id: string): Observable<Bill> {
    const userId = this.currentUserId();
    const bill = this.read().find((b) => b.id === id && b.userId === userId);
    if (!bill) {
      return throwError(new Error(`Bill with id "${id}" was not found.`)).pipe(
        delay(this.latencyMs)
      );
    }
    if (bill.status === BillStatus.Paid) {
      return of(bill).pipe(delay(this.latencyMs));
    }
    const { id: _id, createdAt: _c, updatedAt: _u, ...payload } = bill;
    const updated$ = this.updateBill(id, { ...payload, status: BillStatus.Paid });
    let updatedRef: Bill | undefined;
    updated$.pipe(delay(this.latencyMs)).subscribe((updated) => {
      updatedRef = updated;
      this.notificationService.success(
        `Payment recorded for "${updated.name}" | Payee: ${updated.payee} | Amount: ₹${Number(updated.amount).toLocaleString('en-IN')} | Due: ${updated.dueDate}. Invoice generated.`
      );
      const user = this.authService.currentUser;
      const invoicePayload: InvoicePayload = {
        billId: updated.id,
        number: '',
        userId: updated.userId,
        clientName: updated.payee,
        clientEmail: user ? user.email : '',
        amount: updated.amount,
        currency: 'INR',
        status: 'PAID',
        dueDate: updated.dueDate,
        items: [{ description: updated.name, quantity: 1, unitPrice: updated.amount }],
        notes: updated.notes || '',
      };
      this.invoiceService.createInvoice(invoicePayload).subscribe();
    });
    return updated$;
  }

  /**
   * Deletes a bill by id owned by the current user.
   */
  deleteBill(id: string): Observable<void> {
    const userId = this.currentUserId();
    const target = this.read().find((b) => b.id === id && b.userId === userId);
    const bills = this.read().filter((b) => !(b.id === id && b.userId === userId));
    this.write(bills);
    if (target) {
      this.notificationService.warning(
        `Bill "${target.name}" | Payee: ${target.payee} | Amount: ₹${Number(target.amount).toLocaleString('en-IN')} deleted.`
      );
    }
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
    return user ? user.email : null;
  }
}
