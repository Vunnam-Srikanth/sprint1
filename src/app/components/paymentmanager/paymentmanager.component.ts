import {
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { BillService } from '../../services/bill.service';
import {
  Bill,
  BillCategory,
  BillPayload,
  BillStatus,
  BILL_CATEGORY_OPTIONS,
  BILL_STATUS_OPTIONS,
} from '../../models/bill.model';

type StatusFilter = 'ALL' | BillStatus;
type CategoryFilter = 'ALL' | BillCategory;

interface PaymentRow {
  bill: Bill;
  selected: boolean;
}

/**
 * Page that lists every payment owned by the signed-in user, supports
 * client-side filtering, per-row status transitions (completed / failed) and
 * bulk operations across the selection. Designed for OnPush change detection
 * with RxJS teardown via a destroy subject.
 */
@Component({
  selector: 'app-paymentmanager',
  templateUrl: './paymentmanager.component.html',
  styleUrls: ['./paymentmanager.component.css'],
})
export class PaymentmanagerComponent implements OnInit, OnDestroy {
  rows: PaymentRow[] = [];
  filteredRows: PaymentRow[] = [];
  isLoading = true;
  isProcessing = false;
  errorMessage = '';
  successMessage = '';

  filterForm: FormGroup;

  private readonly destroy$ = new Subject<void>();

  readonly categoryOptions = BILL_CATEGORY_OPTIONS;
  readonly statusOptions = BILL_STATUS_OPTIONS;
  readonly BillStatus = BillStatus;
  readonly currentUser = this.authService.currentUser;

  constructor(
    private billService: BillService,
    private authService: AuthService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {
    this.filterForm = this.fb.group({
      status: ['ALL' as StatusFilter],
      category: ['ALL' as CategoryFilter],
      search: [''],
    });
  }

  ngOnInit(): void {
    this.filterForm.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.applyFilters();
      this.cdr.markForCheck();
    });

    this.load();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ---------------------------------------------------------------------------
  // Data loading
  // ---------------------------------------------------------------------------

  private load(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    this.billService.getBills().pipe(takeUntil(this.destroy$)).subscribe({
      next: (bills) => {
        this.rows = bills.map((bill) => ({ bill, selected: false }));
        this.applyFilters();
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = this.extractError(err, 'Could not load payments.');
        this.cdr.markForCheck();
      },
    });
  }

  reload(): void {
    this.load();
  }

  // ---------------------------------------------------------------------------
  // Filtering
  // ---------------------------------------------------------------------------

  applyFilters(): void {
    const { status, category, search } = this.filterForm.value as {
      status: StatusFilter;
      category: CategoryFilter;
      search: string;
    };

    const term = (search || '').trim().toLowerCase();

    this.filteredRows = this.rows.filter((row) => {
      const bill = row.bill;
      if (status !== 'ALL' && bill.status !== status) {
        return false;
      }
      if (category !== 'ALL' && bill.category !== category) {
        return false;
      }
      if (term) {
        const haystack = `${bill.name} ${bill.payee}`.toLowerCase();
        if (!haystack.includes(term)) {
          return false;
        }
      }
      return true;
    });
  }

  clearFilters(): void {
    this.filterForm.reset({ status: 'ALL', category: 'ALL', search: '' });
    this.applyFilters();
    this.cdr.markForCheck();
  }

  // ---------------------------------------------------------------------------
  // Selection / bulk
  // ---------------------------------------------------------------------------

  get selectedRows(): PaymentRow[] {
    return this.rows.filter((row) => row.selected);
  }

  get selectedCount(): number {
    return this.selectedRows.length;
  }

  get allVisibleSelected(): boolean {
    return this.filteredRows.length > 0 && this.filteredRows.every((r) => r.selected);
  }

  toggleRow(row: PaymentRow): void {
    row.selected = !row.selected;
    this.cdr.markForCheck();
  }

  toggleAll(): void {
    const next = !this.allVisibleSelected;
    this.filteredRows.forEach((row) => (row.selected = next));
    this.cdr.markForCheck();
  }

  markCompleted(bill: Bill, event: MouseEvent): void {
    event.stopPropagation();
    this.setStatus(bill, BillStatus.Paid, 'marked as completed');
  }

  markFailed(bill: Bill, event: MouseEvent): void {
    event.stopPropagation();
    this.setStatus(bill, BillStatus.Overdue, 'marked as failed');
  }

  private setStatus(bill: Bill, status: BillStatus, verb: string): void {
    if (bill.status === status) {
      return;
    }
    this.isProcessing = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    this.billService
      .updateBill(bill.id, this.toPayload(bill, { status }))
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updated) => {
          this.replaceBill(updated);
          this.isProcessing = false;
          this.flashSuccess(`"${updated.name}" ${verb}.`);
        },
        error: (err) => {
          this.isProcessing = false;
          this.errorMessage = this.extractError(err, 'Could not update the payment.');
          this.cdr.markForCheck();
        },
      });
  }

  bulkMarkCompleted(): void {
    this.bulkAction((bill) => this.billService.markAsPaid(bill.id), 'completed');
  }

  bulkMarkFailed(): void {
    this.bulkAction(
      (bill) => this.billService.updateBill(bill.id, this.toPayload(bill, { status: BillStatus.Overdue })),
      'failed'
    );
  }

  bulkDelete(): void {
    const targets = this.selectedRows.map((r) => r.bill);
    if (!targets.length) {
      return;
    }
    this.isProcessing = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    let completed = 0;
    let failed = 0;
    targets.forEach((bill) => {
      this.billService
        .deleteBill(bill.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.rows = this.rows.filter((r) => r.bill.id !== bill.id);
            completed++;
            this.finishBulk(completed + failed, targets.length, 'deleted');
          },
          error: () => {
            failed++;
            this.finishBulk(completed + failed, targets.length, 'deleted');
          },
        });
    });
  }

  private bulkAction(fn: (bill: Bill) => import('rxjs').Observable<Bill>, verb: string): void {
    const targets = this.selectedRows.map((r) => r.bill);
    if (!targets.length) {
      return;
    }
    this.isProcessing = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    let completed = 0;
    const total = targets.length;
    targets.forEach((bill) => {
      fn(bill).pipe(takeUntil(this.destroy$)).subscribe({
        next: (updated) => {
          this.replaceBill(updated);
          completed++;
          this.finishBulk(completed, total, verb);
        },
        error: () => {
          completed++;
          this.finishBulk(completed, total, verb);
        },
      });
    });
  }

  private finishBulk(done: number, total: number, verb: string): void {
    if (done < total) {
      return;
    }
    this.isProcessing = false;
    this.filteredRows.forEach((row) => (row.selected = false));
    this.applyFilters();
    this.flashSuccess(`${total} payment(s) ${verb}.`);
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  private replaceBill(updated: Bill): void {
    this.rows = this.rows.map((row) =>
      row.bill.id === updated.id ? { ...row, bill: updated } : row
    );
    this.applyFilters();
  }

  private toPayload(bill: Bill, patch: Partial<Bill>): BillPayload {
    const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = bill;
    return { ...(rest as BillPayload), ...patch };
  }

  private flashSuccess(message: string): void {
    this.successMessage = message;
    this.cdr.markForCheck();
    setTimeout(() => {
      this.successMessage = '';
      this.cdr.markForCheck();
    }, 4000);
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof Error && err.message) {
      return err.message;
    }
    return fallback;
  }

  statusClass(status: BillStatus): string {
    return `badge badge-${status.toLowerCase()}`;
  }

  formatAmount(amount: number): string {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: 'USD',
    }).format(Number(amount) || 0);
  }

  formatDate(iso: string): string {
    const d = new Date(iso);
    return isNaN(d.getTime()) ? iso : d.toLocaleDateString();
  }

  trackByRowId(_index: number, row: PaymentRow): string {
    return row.bill.id;
  }
}
