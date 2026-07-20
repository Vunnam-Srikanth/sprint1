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
  BillStatus,
  BILL_CATEGORY_LABELS,
  BILL_STATUS_LABELS,
  BILL_CATEGORY_OPTIONS,
  BILL_STATUS_OPTIONS,
} from '../../models/bill.model';

type StatusFilter = 'ALL' | BillStatus;
type CategoryFilter = 'ALL' | BillCategory;

@Component({
  selector: 'app-payment-history',
  templateUrl: './payment-history.component.html',
  styleUrls: ['./payment-history.component.css'],
})
export class PaymentHistoryComponent implements OnInit, OnDestroy {
  transactions: Bill[] = [];
  filtered: Bill[] = [];
  isLoading = true;
  isExporting = false;
  errorMessage = '';
  successMessage = '';

  selected: Bill | null = null;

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
      fromDate: [''],
      toDate: [''],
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
        this.transactions = bills;
        this.applyFilters();
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = this.extractError(err, 'Could not load transactions.');
        this.cdr.markForCheck();
      },
    });
  }

  reload(): void {
    this.load();
  }

  applyFilters(): void {
    const { fromDate, toDate, status, category, search } = this.filterForm.value as {
      fromDate: string;
      toDate: string;
      status: StatusFilter;
      category: CategoryFilter;
      search: string;
    };

    const from = fromDate ? new Date(fromDate).getTime() : -Infinity;
    const to = toDate ? new Date(toDate).getTime() : Infinity;
    const term = (search || '').trim().toLowerCase();

    this.filtered = this.transactions.filter((bill) => {
      const ts = new Date(bill.dueDate).getTime();
      if (ts < from || ts > to) {
        return false;
      }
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
    this.filterForm.reset({
      fromDate: '',
      toDate: '',
      status: 'ALL',
      category: 'ALL',
      search: '',
    });
    this.applyFilters();
    this.cdr.markForCheck();
  }

  viewDetail(bill: Bill): void {
    this.selected = bill;
    this.cdr.markForCheck();
  }

  closeDetail(): void {
    this.selected = null;
    this.cdr.markForCheck();
  }

  exportCsv(): void {
    if (!this.filtered.length) {
      this.errorMessage = 'There are no transactions to export.';
      this.cdr.markForCheck();
      return;
    }

    this.isExporting = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    const csv = this.buildCsv(this.filtered);
    try {
      this.downloadFile(csv, 'paypilot-transactions.csv', 'text/csv;charset=utf-8;');
      this.flashSuccess(`${this.filtered.length} transaction(s) exported.`);
    } catch {
      this.errorMessage = 'Export failed. Please try again.';
    } finally {
      this.isExporting = false;
      this.cdr.markForCheck();
    }
  }

  private buildCsv(bills: Bill[]): string {
    const header = ['ID', 'Name', 'Payee', 'Category', 'Amount', 'Due Date', 'Status'];
    const escape = (value: string): string => {
      const needsQuotes = /[",\n]/.test(value);
      return needsQuotes ? `"${value.replace(/"/g, '""')}"` : value;
    };
    const lines = bills.map((b) =>
      [
        b.id,
        b.name,
        b.payee,
        b.category,
        String(Number(b.amount) || 0),
        b.dueDate,
        b.status,
      ]
        .map((cell) => escape(String(cell)))
        .join(',')
    );
    return [header.join(','), ...lines].join('\n');
  }

  private downloadFile(content: string, fileName: string, mime: string): void {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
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

  statusLabel(status: BillStatus): string {
    return BILL_STATUS_LABELS[status] || status;
  }

  categoryLabel(category: BillCategory): string {
    return BILL_CATEGORY_LABELS[category] || category;
  }

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(Number(amount) || 0);
  }

  formatDateTime(iso: string): string {
    const d = new Date(iso);
    return isNaN(d.getTime()) ? iso : d.toLocaleString('en-IN');
  }

  formatDate(iso: string): string {
    const d = new Date(iso);
    return isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  maskAccountNumber(accountNumber: string | undefined | null): string {
    if (!accountNumber) return '—';
    const visible = accountNumber.slice(-4);
    return '*'.repeat(Math.max(0, accountNumber.length - 4)) + visible;
  }

  trackById(_index: number, bill: Bill): string {
    return bill.id;
  }
}
