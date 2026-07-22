import {
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { Router } from '@angular/router';
import { Observable, Subject, combineLatest, of } from 'rxjs';
import { catchError, finalize, map, shareReplay, takeUntil } from 'rxjs/operators';

import { BillService } from '../../services/bill.service';
import { AuthService } from '../../services/auth.service';
import {
  Bill,
  BillCategory,
  BillStatus,
  BillSummary,
  BILL_CATEGORY_LABELS,
  BILL_STATUS_LABELS,
} from '../../models/bill.model';

interface ChartBar {
  category: BillCategory;
  label: string;
  total: number;
  percent: number;
  color: string;
}

interface ActivityItem {
  id: string;
  message: string;
  time: string;
  type: 'payment' | 'bill' | 'alert';
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})
export class DashboardComponent implements OnInit, OnDestroy {
  readonly BillStatus = BillStatus;
  readonly categoryLabels = BILL_CATEGORY_LABELS;
  readonly statusLabels = BILL_STATUS_LABELS;

  bills: Bill[] = [];
  summary: BillSummary = {
    total: 0,
    pending: 0,
    paid: 0,
    overdue: 0,
    outstandingAmount: 0,
  };

  isLoading = true;
  loadError: string | null = null;
  activeFilter: 'ALL' | BillStatus = 'ALL';

  chartBars: ChartBar[] = [];
  activities: ActivityItem[] = [];
  lastUpdated = new Date();

  private readonly destroy$ = new Subject<void>();
  private readonly chartColors: Record<BillCategory, string> = {
    [BillCategory.Utilities]: '#3b82f6',
    [BillCategory.Rent]: '#8b5cf6',
    [BillCategory.Insurance]: '#f59e0b',
    [BillCategory.Subscription]: '#10b981',
    [BillCategory.CreditCard]: '#ef4444',
    [BillCategory.Loan]: '#f97316',
    [BillCategory.Telecom]: '#06b6d4',
    [BillCategory.Other]: '#94a3b8',
  };

  constructor(
    private readonly billService: BillService,
    private readonly router: Router,
    private readonly authService: AuthService,
    private readonly cdRef: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      this.isLoading = false;
      this.loadError = 'You must be signed in to view the dashboard.';
      this.cdRef.markForCheck();
      return;
    }

    combineLatest([this.billService.getBills(), this.billService.getSummary()])
      .pipe(
        takeUntil(this.destroy$),
        catchError((err) => {
          this.isLoading = false;
          this.loadError =
            err && err.message ? err.message : 'Could not load dashboard data.';
          this.cdRef.markForCheck();
          return of([[], this.summary]);
        }),
        finalize(() => {
          this.isLoading = false;
          this.cdRef.markForCheck();
        }),
        shareReplay(1),
      )
      .subscribe((data: [Bill[], BillSummary]) => {
        const [bills, summary] = data;
        this.bills = bills;
        this.summary = summary;
        this.computeCharts();
        this.computeActivities();
        this.isLoading = false;
        this.lastUpdated = new Date();
        this.cdRef.markForCheck();
       });
  }

  get filteredBills(): Bill[] {
    if (this.activeFilter === 'ALL') {
      return this.bills;
    }
    return this.bills.filter((b) => b.status === this.activeFilter);
  }

  get upcomingBills(): Bill[] {
    const now = new Date();
    const weekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return this.bills
      .filter((b) => b.status !== BillStatus.Paid && new Date(b.dueDate) >= now && new Date(b.dueDate) <= weekLater)
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
      .slice(0, 5);
  }

  get collectionRate(): number {
    if (this.summary.total === 0) return 0;
    return Math.round((this.summary.paid / this.summary.total) * 100);
  }

  get avgBillAmount(): number {
    if (this.bills.length === 0) return 0;
    return Math.round(this.bills.reduce((s, b) => s + Number(b.amount), 0) / this.bills.length);
  }

  setFilter(filter: 'ALL' | BillStatus): void {
    this.activeFilter = filter;
  }

  isFilterActive(filter: 'ALL' | BillStatus): boolean {
    return this.activeFilter === filter;
  }

  statusClass(status: BillStatus): string {
    return `pp-badge pp-badge-${status === BillStatus.Paid ? 'success' : status === BillStatus.Overdue ? 'danger' : 'warning'}`;
  }

  activityIcon(type: ActivityItem['type']): string {
    switch (type) {
      case 'payment': return '💳';
      case 'bill': return '📄';
      case 'alert': return '🔔';
      default: return '📌';
    }
  }

  view(bill: Bill): void {
    this.router.navigate(['/bills', bill.id]);
  }

  edit(bill: Bill, event: MouseEvent): void {
    event.stopPropagation();
    this.router.navigate(['/bills', bill.id, 'edit']);
  }

  addBill(): void {
    this.router.navigate(['/bills/add']);
  }

  trackById(_index: number, bill: Bill): string {
    return bill.id;
  }

  trackByCategory(_index: number, bar: ChartBar): BillCategory {
    return bar.category;
  }

  trackByActivity(_index: number, act: ActivityItem): string {
    return act.id;
  }

  isOverdue(bill: Bill): boolean {
    return bill.status === BillStatus.Overdue || new Date(bill.dueDate) < new Date();
  }

  private computeCharts(): void {
    const totals = new Map<BillCategory, number>();
    for (const bill of this.bills) {
      const amount = Number(bill.amount) || 0;
      totals.set(bill.category, (totals.get(bill.category) || 0) + amount);
    }

    const bars: ChartBar[] = Array.from(totals.entries()).map(
      ([category, total]) => ({
        category,
        label: BILL_CATEGORY_LABELS[category],
        total,
        percent: 0,
        color: this.chartColors[category] || '#94a3b8',
      })
    );

    bars.sort((a, b) => b.total - a.total);

    const max = bars.length ? bars[0].total : 1;
    this.chartBars = bars.map((bar) => ({
      ...bar,
      percent: max > 0 ? Math.max(4, Math.round((bar.total / max) * 100)) : 0,
    }));
  }

  private computeActivities(): void {
    const items: ActivityItem[] = this.bills
      .filter((bill) => bill.status === BillStatus.Paid)
      .slice(0, 10)
      .map((bill) => ({
        id: bill.id,
        message: `${bill.name} — ${bill.payee}`,
        time: new Date(bill.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: 'payment' as const,
      }));
    this.activities = items.length ? items : [
      { id: 'welcome', message: 'No paid bills yet.', time: 'Now', type: 'alert' },
    ];
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
