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
import { NotificationService } from '../../services/notification.service';
import {
  Bill,
  BillCategory,
  BillStatus,
  BillPayload,
  BILL_CATEGORY_LABELS,
  BILL_STATUS_LABELS,
  BILL_CATEGORY_OPTIONS,
  BILL_STATUS_OPTIONS,
} from '../../models/bill.model';

type StatusFilter = 'ALL' | BillStatus;
type CategoryFilter = 'ALL' | BillCategory;

interface PaymentRow {
  bill: Bill;
  selected: boolean;
}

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
    private cdr: ChangeDetectorRef,
    private notificationService: NotificationService,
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

    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = bill;
    const payload: BillPayload = { ...(rest as BillPayload), status };

    this.billService
      .updateBill(bill.id, payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updated) => {
          this.replaceBill(updated);
          this.isProcessing = false;
          if (status === BillStatus.Paid) {
            this.notificationService.success(
              `"${updated.name}" | Payee: ${updated.payee} | Amount: ₹${Number(updated.amount).toLocaleString('en-IN')} | Due: ${updated.dueDate} marked as paid.`
            );
          } else if (status === BillStatus.Overdue) {
            this.notificationService.warning(
              `"${updated.name}" | Payee: ${updated.payee} | Amount: ₹${Number(updated.amount).toLocaleString('en-IN')} | Due: ${updated.dueDate} is now overdue.`
            );
          }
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
    this.bulkAction((bill) => {
      const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = bill;
      return this.billService.updateBill(bill.id, { ...(rest as BillPayload), status: BillStatus.Overdue });
    }, 'failed');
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

  private replaceBill(updated: Bill): void {
    this.rows = this.rows.map((row) =>
      row.bill.id === updated.id ? { ...row, bill: updated } : row
    );
    this.applyFilters();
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
    if (status === BillStatus.Paid) return 'pp-badge pp-badge-success';
    if (status === BillStatus.Overdue) return 'pp-badge pp-badge-danger';
    return 'pp-badge pp-badge-warning';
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

  trackByRowId(_index: number, row: PaymentRow): string {
    return row.bill.id;
  }

  categoryLabel(category: BillCategory): string {
    return BILL_CATEGORY_LABELS[category] || category;
  }

  statusLabel(status: BillStatus): string {
    return BILL_STATUS_LABELS[status] || status;
  }
}
