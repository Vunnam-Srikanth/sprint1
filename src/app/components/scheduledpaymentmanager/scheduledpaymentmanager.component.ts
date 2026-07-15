import {
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { BillService } from '../../services/bill.service';
import { Bill, BillPayload } from '../../models/bill.model';

export type PaymentFrequency =
  | 'WEEKLY'
  | 'MONTHLY'
  | 'QUARTERLY'
  | 'YEARLY'
  | 'ONE_TIME';

interface ScheduleMeta {
  frequency: PaymentFrequency;
  paused: boolean;
}

interface ScheduledRow {
  bill: Bill;
  meta: ScheduleMeta;
  upcoming: boolean;
}

const FREQUENCY_LABELS: Record<PaymentFrequency, string> = {
  WEEKLY: 'Weekly',
  MONTHLY: 'Monthly',
  QUARTERLY: 'Quarterly',
  YEARLY: 'Yearly',
  ONE_TIME: 'One-time',
};

const META_STORAGE_KEY = 'paypilot_schedule_meta';

/**
 * Manages recurring / scheduled payments derived from the user's bills.
 * Frequency and pause state are persisted in localStorage keyed by bill id so
 * they survive reloads without extending the server {@link Bill} contract.
 */
@Component({
  selector: 'app-scheduledpaymentmanager',
  templateUrl: './scheduledpaymentmanager.component.html',
  styleUrls: ['./scheduledpaymentmanager.component.css'],
})
export class ScheduledpaymentmanagerComponent implements OnInit, OnDestroy {
  rows: ScheduledRow[] = [];
  isLoading = true;
  isProcessing = false;
  errorMessage = '';
  successMessage = '';

  view: 'UPCOMING' | 'ALL' = 'UPCOMING';

  editing: ScheduledRow | null = null;
  editorForm: FormGroup;

  readonly frequencies: Array<{ value: PaymentFrequency; label: string }> =
    (Object.keys(FREQUENCY_LABELS) as PaymentFrequency[]).map((value) => ({
      value,
      label: FREQUENCY_LABELS[value],
    }));

  readonly currentUser = this.authService.currentUser;

  private readonly destroy$ = new Subject<void>();
  private readonly metaStore = new Map<string, ScheduleMeta>();

  constructor(
    private billService: BillService,
    private authService: AuthService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {
    this.editorForm = this.fb.group({
      amount: [null, [Validators.required, Validators.min(0.01)]],
      dueDate: ['', [Validators.required]],
      frequency: ['MONTHLY' as PaymentFrequency, [Validators.required]],
    });
  }

  ngOnInit(): void {
    this.loadMeta();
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
        const today = new Date().toISOString().slice(0, 10);
        this.rows = bills.map((bill) => {
          const meta = this.metaStore.get(bill.id) || {
            frequency: 'MONTHLY' as PaymentFrequency,
            paused: false,
          };
          return {
            bill,
            meta,
            upcoming: bill.dueDate >= today && bill.status !== undefined,
          };
        });
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = this.extractError(err, 'Could not load scheduled payments.');
        this.cdr.markForCheck();
      },
    });
  }

  reload(): void {
    this.load();
  }

  get visibleRows(): ScheduledRow[] {
    if (this.view === 'UPCOMING') {
      return this.rows.filter((r) => r.upcoming);
    }
    return this.rows;
  }

  setView(view: 'UPCOMING' | 'ALL'): void {
    this.view = view;
    this.cdr.markForCheck();
  }

  // ---------------------------------------------------------------------------
  // Pause / resume
  // ---------------------------------------------------------------------------

  togglePause(row: ScheduledRow): void {
    row.meta.paused = !row.meta.paused;
    this.persistMeta();
    this.flashSuccess(
      `"${row.bill.name}" ${row.meta.paused ? 'paused' : 'resumed'}.`
    );
    this.cdr.markForCheck();
  }

  // ---------------------------------------------------------------------------
  // Editing
  // ---------------------------------------------------------------------------

  openEditor(row: ScheduledRow): void {
    this.editing = row;
    this.errorMessage = '';
    this.editorForm.reset({
      amount: row.bill.amount,
      dueDate: row.bill.dueDate,
      frequency: row.meta.frequency,
    });
    this.cdr.markForCheck();
  }

  cancelEditor(): void {
    this.editing = null;
    this.editorForm.reset();
    this.cdr.markForCheck();
  }

  saveEditor(): void {
    if (!this.editing || this.editorForm.invalid) {
      this.editorForm.markAllAsTouched();
      return;
    }

    this.isProcessing = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    const { amount, dueDate, frequency } = this.editorForm.value as {
      amount: number;
      dueDate: string;
      frequency: PaymentFrequency;
    };

    const row = this.editing;
    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = row.bill;
    const payload: BillPayload = {
      ...(rest as BillPayload),
      amount: Number(amount),
      dueDate,
    };

    this.billService
      .updateBill(row.bill.id, payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updated) => {
          const meta: ScheduleMeta = { ...row.meta, frequency };
          this.metaStore.set(updated.id, meta);
          this.persistMeta();
          this.rows = this.rows.map((r) =>
            r.bill.id === updated.id ? { ...r, bill: updated, meta } : r
          );
          this.isProcessing = false;
          this.editing = null;
          this.flashSuccess(`"${updated.name}" schedule updated.`);
        },
        error: (err) => {
          this.isProcessing = false;
          this.errorMessage = this.extractError(err, 'Could not update the schedule.');
          this.cdr.markForCheck();
        },
      });
  }

  // ---------------------------------------------------------------------------
  // Schedule metadata persistence
  // ---------------------------------------------------------------------------

  private loadMeta(): void {
    try {
      const raw = localStorage.getItem(META_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as Record<string, ScheduleMeta>) : {};
      if (parsed && typeof parsed === 'object') {
        Object.keys(parsed).forEach((key) =>
          this.metaStore.set(key, parsed[key])
        );
      }
    } catch {
      /* ignore corrupt metadata */
    }
  }

  private persistMeta(): void {
    try {
      const obj: Record<string, ScheduleMeta> = {};
      this.metaStore.forEach((value, key) => (obj[key] = value));
      localStorage.setItem(META_STORAGE_KEY, JSON.stringify(obj));
    } catch {
      /* storage may be unavailable; non-fatal */
    }
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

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

  frequencyLabel(frequency: PaymentFrequency): string {
    return FREQUENCY_LABELS[frequency];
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

  trackByRowId(_index: number, row: ScheduledRow): string {
    return row.bill.id;
  }
}
