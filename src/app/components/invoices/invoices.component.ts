import {
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { combineLatest, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { InvoiceService } from '../../services/invoice.service';
import {
  Invoice,
  InvoiceItem,
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_OPTIONS,
} from '../../models/invoice.model';

@Component({
  selector: 'app-invoices',
  templateUrl: './invoices.component.html',
  styleUrls: ['./invoices.component.css'],
})
export class InvoicesComponent implements OnInit, OnDestroy {
  invoices: Invoice[] = [];
  filtered: Invoice[] = [];
  summary: { total: number; paid: number; pending: number; overdue: number; totalAmount: number; paidAmount: number } = {
    total: 0, paid: 0, pending: 0, overdue: 0, totalAmount: 0, paidAmount: 0,
  };
  isLoading = true;
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';
  showCreateForm = false;
  selectedInvoice: Invoice | null = null;

  filterForm: FormGroup;
  createForm: FormGroup;
  private readonly destroy$ = new Subject<void>();
  readonly statusLabels = INVOICE_STATUS_LABELS;
  readonly statusOptions = INVOICE_STATUS_OPTIONS;

  constructor(
    private invoiceService: InvoiceService,
    private authService: AuthService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
  ) {
    this.filterForm = this.fb.group({
      status: ['ALL'],
      search: [''],
    });
    this.createForm = this.fb.group({
      clientName: ['', [Validators.required]],
      clientEmail: ['', [Validators.required, Validators.email]],
      amount: [null, [Validators.required, Validators.min(1)]],
      dueDate: ['', [Validators.required]],
      status: ['SENT'],
      notes: [''],
      items: this.fb.array([this.createItem()]),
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

    combineLatest([this.invoiceService.getInvoices(), this.invoiceService.getSummary()])
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ([invoices, summary]) => {
          this.invoices = invoices;
          this.summary = summary;
          this.applyFilters();
          this.isLoading = false;
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.isLoading = false;
          this.errorMessage = this.extractError(err, 'Could not load invoices.');
          this.cdr.markForCheck();
        },
      });
  }

  applyFilters(): void {
    const { status, search } = this.filterForm.value as { status: string; search: string };
    const term = (search || '').trim().toLowerCase();
    this.filtered = this.invoices.filter((inv) => {
      if (status !== 'ALL' && inv.status !== status) return false;
      if (term) {
        const haystack = `${inv.number} ${inv.clientName} ${inv.clientEmail}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }

  clearFilters(): void {
    this.filterForm.reset({ status: 'ALL', search: '' });
    this.applyFilters();
    this.cdr.markForCheck();
  }

  openCreate(): void {
    this.showCreateForm = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.cdr.markForCheck();
  }

  closeCreate(): void {
    this.showCreateForm = false;
    this.createForm.reset({
      clientName: '',
      clientEmail: '',
      amount: null,
      dueDate: '',
      status: 'SENT',
      notes: '',
      items: [this.createItem()],
    });
    this.cdr.markForCheck();
  }

  submitCreate(): void {
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    const form = this.createForm.value;
    const payload: any = {
      billId: '',
      number: '',
      userId: '',
      clientName: form.clientName,
      clientEmail: form.clientEmail,
      amount: Number(form.amount) || 0,
      currency: 'INR',
      status: form.status,
      dueDate: form.dueDate,
      items: form.items || [this.createItem()],
      notes: form.notes || '',
    };

    this.invoiceService.createInvoice(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.successMessage = 'Invoice created successfully.';
          this.closeCreate();
          this.load();
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.isSubmitting = false;
          this.errorMessage = this.extractError(err, 'Could not create invoice.');
          this.cdr.markForCheck();
        },
      });
  }

  viewDetail(invoice: Invoice): void {
    this.selectedInvoice = invoice;
    this.cdr.markForCheck();
  }

  closeDetail(): void {
    this.selectedInvoice = null;
    this.cdr.markForCheck();
  }

  markPaid(invoice: Invoice): void {
    this.invoiceService.updateInvoice(invoice.id, { status: 'PAID' })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.successMessage = `Invoice ${invoice.number} marked as paid.`;
          this.load();
          this.closeDetail();
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.errorMessage = this.extractError(err, 'Could not update invoice.');
          this.cdr.markForCheck();
        },
      });
  }

  deleteInvoice(invoice: Invoice): void {
    if (!confirm(`Delete invoice ${invoice.number}?`)) return;
    this.invoiceService.deleteInvoice(invoice.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.successMessage = `Invoice ${invoice.number} deleted.`;
          this.load();
          this.closeDetail();
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.errorMessage = this.extractError(err, 'Could not delete invoice.');
          this.cdr.markForCheck();
        },
      });
  }

  downloadInvoice(invoice: Invoice): void {
    const rows: string[] = [];
    rows.push(`Invoice Number,${invoice.number}`);
    rows.push(`Client,${invoice.clientName}`);
    rows.push(`Email,${invoice.clientEmail}`);
    rows.push(`Amount,${invoice.currency} ${this.formatCurrency(invoice.amount)}`);
    rows.push(`Status,${this.statusLabels[invoice.status]}`);
    rows.push(`Issued,${this.formatDate(invoice.issuedAt)}`);
    rows.push(`Due Date,${this.formatDate(invoice.dueDate)}`);
    if (invoice.paidAt) {
      rows.push(`Paid On,${this.formatDate(invoice.paidAt)}`);
    }
    if (invoice.notes) {
      rows.push(`Notes,${invoice.notes}`);
    }

    rows.push('');
    rows.push('Item Description,Quantity,Unit Price,Total');
    (invoice.items || []).forEach((item) => {
      rows.push(
        `${item.description},${item.quantity},${this.formatCurrency(item.unitPrice)},${this.formatCurrency(item.quantity * item.unitPrice)}`
      );
    });

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `invoice-${invoice.number || invoice.id}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  get items(): FormGroup[] {
    const arr = this.createForm.get('items') as any;
    return arr ? arr.controls : [];
  }

  addItem(): void {
    const arr = this.createForm.get('items') as any;
    arr.push(this.createItem());
    this.cdr.markForCheck();
  }

  removeItem(index: number): void {
    const arr = this.createForm.get('items') as any;
    if (arr.length > 1) {
      arr.removeAt(index);
      this.cdr.markForCheck();
    }
  }

  createItem(): FormGroup {
    return this.fb.group({
      description: ['', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
      unitPrice: [0, [Validators.required, Validators.min(0)]],
    });
  }

  get totalAmount(): number {
    return (this.items || []).reduce((sum: number, item: FormGroup) => {
      const qty = Number(item.get('quantity') ? item.get('quantity').value : 0) || 0;
      const price = Number(item.get('unitPrice') ? item.get('unitPrice').value : 0) || 0;
      return sum + qty * price;
    }, 0);
  }

  statusBadgeClass(status: string): string {
    const map: Record<string, string> = {
      PAID: 'pp-badge-success',
      OVERDUE: 'pp-badge-danger',
      SENT: 'pp-badge-info',
      VIEWED: 'pp-badge-warning',
      DRAFT: 'pp-badge-muted',
      CANCELLED: 'pp-badge-muted',
    };
    return `pp-badge ${map[status] || 'pp-badge-muted'}`;
  }

  trackById(_index: number, inv: Invoice): string {
    return inv.id;
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(amount) || 0);
  }

  formatDate(iso: string): string {
    const d = new Date(iso);
    return isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof Error && err.message) return err.message;
    return fallback;
  }
}
