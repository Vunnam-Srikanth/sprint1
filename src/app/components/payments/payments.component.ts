import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Observable, Subject, combineLatest, of } from 'rxjs';
import { catchError, finalize, map, shareReplay, takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { BillService } from '../../services/bill.service';
import {
  Bill,
  BillCategory,
  BillStatus,
  BILL_CATEGORY_LABELS,
  BILL_STATUS_LABELS,
} from '../../models/bill.model';

interface PaymentMethod {
  id: string;
  type: 'CARD' | 'UPI' | 'NETBANKING' | 'WALLET';
  label: string;
  last4: string;
  icon: string;
  isDefault: boolean;
}

interface QuickStat {
  label: string;
  value: string | number;
  trend?: string;
  trendUp?: boolean;
  icon: string;
  color: string;
}

interface RecentPayment {
  id: string;
  name: string;
  payee: string;
  amount: number;
  date: string;
  status: BillStatus;
  category: BillCategory;
}

@Component({
  selector: 'app-payments',
  templateUrl: './payments.component.html',
  styleUrls: ['./payments.component.css'],
})
export class PaymentsComponent implements OnInit, OnDestroy {
  readonly BillStatus = BillStatus;
  readonly categoryLabels = BILL_CATEGORY_LABELS;
  readonly statusLabels = BILL_STATUS_LABELS;

  bills: Bill[] = [];
  recentPayments: RecentPayment[] = [];
  paymentMethods: PaymentMethod[] = [
    { id: 'pm_1', type: 'CARD', label: 'HDFC Credit Card', last4: '4521', icon: 'card', isDefault: true },
    { id: 'pm_2', type: 'UPI', label: 'Google Pay', last4: 'user@okhdfc', icon: 'upi', isDefault: false },
    { id: 'pm_3', type: 'NETBANKING', label: 'SBI Netbanking', last4: '****8823', icon: 'bank', isDefault: false },
  ];

  stats: QuickStat[] = [];
  isLoading = true;
  errorMessage = '';
  lastUpdated = new Date();

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly billService: BillService,
    private readonly authService: AuthService,
    private readonly cdRef: ChangeDetectorRef,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      this.isLoading = false;
      this.errorMessage = 'You must be signed in to view payments.';
      this.cdRef.markForCheck();
      return;
    }

    this.loadPayments();

    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe((e: any) => {
        if (e.urlAfterRedirects === '/payments' || e.urlAfterRedirects.startsWith('/payments?')) {
          this.reload();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  reload(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.cdRef.markForCheck();
    this.loadPayments();
  }

  private loadPayments(): void {
    combineLatest([this.billService.getBills(), this.billService.getSummary()])
      .pipe(
        takeUntil(this.destroy$),
        catchError((err) => {
          this.isLoading = false;
          this.errorMessage = err && err.message ? err.message : 'Could not load payments.';
          this.cdRef.markForCheck();
          return of([[], this.getEmptySummary()]);
        }),
        finalize(() => {
          this.isLoading = false;
          this.cdRef.markForCheck();
        }),
        shareReplay(1),
      )
      .subscribe(([bills, summary]) => {
        this.bills = bills;
        this.recentPayments = this.buildRecentPayments(bills);
        this.stats = this.buildStats(summary, bills);
        this.lastUpdated = new Date();
        this.cdRef.markForCheck();
      });
  }

  get totalPaid(): number {
    return this.bills
      .filter((b) => b.status === BillStatus.Paid)
      .reduce((s, b) => s + Number(b.amount), 0);
  }

  get totalPending(): number {
    return this.bills
      .filter((b) => b.status === BillStatus.Pending)
      .reduce((s, b) => s + Number(b.amount), 0);
  }

  get totalOverdue(): number {
    return this.bills
      .filter((b) => b.status === BillStatus.Overdue)
      .reduce((s, b) => s + Number(b.amount), 0);
  }

  get quickPayBills(): Bill[] {
    return this.bills.filter((b) => b.status !== BillStatus.Paid);
  }

  payNow(bill: Bill): void {
    this.router.navigate(['/payments/make'], { queryParams: { billId: bill.id } });
  }

  viewBill(bill: Bill): void {
    window.open(`/bills/${bill.id}`, '_blank');
  }

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(Number(amount) || 0);
  }

  formatDate(iso: string): string {
    const d = new Date(iso);
    return isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  trackByBillId(_index: number, bill: Bill): string {
    return bill.id;
  }

  trackByMethodId(_index: number, method: PaymentMethod): string {
    return method.id;
  }

  private buildRecentPayments(bills: Bill[]): RecentPayment[] {
    return [...bills]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 8)
      .map((bill) => ({
        id: bill.id,
        name: bill.name,
        payee: bill.payee,
        amount: Number(bill.amount),
        date: bill.updatedAt,
        status: bill.status,
        category: bill.category,
      }));
  }

  private buildStats(summary: any, bills: Bill[]): QuickStat[] {
    const paid = bills
      .filter((b) => b.status === BillStatus.Paid)
      .reduce((s, b) => s + Number(b.amount), 0);
    const pending = bills
      .filter((b) => b.status === BillStatus.Pending)
      .reduce((s, b) => s + Number(b.amount), 0);
    const overdue = bills
      .filter((b) => b.status === BillStatus.Overdue)
      .reduce((s, b) => s + Number(b.amount), 0);

    return [
      {
        label: 'Total Paid',
        value: this.formatAmount(paid),
        trend: '+12%',
        trendUp: true,
        icon: 'check',
        color: '#10b981',
      },
      {
        label: 'Pending',
        value: this.formatAmount(pending),
        trend: '3 due this week',
        icon: 'clock',
        color: '#f59e0b',
      },
      {
        label: 'Overdue',
        value: this.formatAmount(overdue),
        trend: 'Needs attention',
        trendUp: false,
        icon: 'alert',
        color: '#ef4444',
      },
      {
        label: 'This Month',
        value: bills.length,
        trend: 'Bills',
        icon: 'bill',
        color: '#3b82f6',
      },
    ];
  }

  private getEmptySummary(): any {
    return { total: 0, pending: 0, paid: 0, overdue: 0, outstandingAmount: 0 };
  }
}
