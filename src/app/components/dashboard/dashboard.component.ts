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

  private readonly destroy$ = new Subject<void>();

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
        this.isLoading = false;
        this.cdRef.markForCheck();
      });
  }

  get filteredBills$(): Observable<Bill[]> {
    return of(this.applyFilter(this.bills));
  }

  get filteredBills(): Bill[] {
    return this.applyFilter(this.bills);
  }

  get chartBars(): ChartBar[] {
    return this.computeChartBars();
  }

  setFilter(filter: 'ALL' | BillStatus): void {
    this.activeFilter = filter;
  }

  isFilterActive(filter: 'ALL' | BillStatus): boolean {
    return this.activeFilter === filter;
  }

  statusClass(status: BillStatus): string {
    return `badge badge-${status.toLowerCase()}`;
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

  private applyFilter(bills: Bill[]): Bill[] {
    if (this.activeFilter === 'ALL') {
      return bills;
    }
    return bills.filter((b) => b.status === this.activeFilter);
  }

  private computeChartBars(): ChartBar[] {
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
      })
    );

    bars.sort((a, b) => b.total - a.total);

    const max = bars.length ? bars[0].total : 1;
    return bars.map((bar) => ({
      ...bar,
      percent: max > 0 ? Math.max(4, Math.round((bar.total / max) * 100)) : 0,
    }));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
