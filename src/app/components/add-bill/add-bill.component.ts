import {
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, Subject, throwError } from 'rxjs';
import { catchError, finalize, takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { BillService } from '../../services/bill.service';
import { NotificationService } from '../../services/notification.service';
import {
  Bill,
  BillCategory,
  BillPayload,
  BillStatus,
  BILL_CATEGORY_OPTIONS,
  BILL_STATUS_OPTIONS,
} from '../../models/bill.model';

@Component({
  selector: 'app-add-bill',
  templateUrl: './add-bill.component.html',
  styleUrls: ['./add-bill.component.css'],
})
export class AddBillComponent implements OnInit, OnDestroy {
  billForm: FormGroup;
  readonly categoryOptions = BILL_CATEGORY_OPTIONS;
  readonly statusOptions = BILL_STATUS_OPTIONS;

  isSubmitting = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly fb: FormBuilder,
    private readonly billService: BillService,
    private readonly router: Router,
    private readonly authService: AuthService,
    private readonly notificationService: NotificationService,
  ) {
    this.billForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
      payee: ['', [Validators.required, Validators.maxLength(120)]],
      category: [BillCategory.Utilities, [Validators.required]],
      amount: [
        null,
        [Validators.required, Validators.min(0.01), Validators.max(1_000_000_000)],
      ],
      dueDate: [this.today(), [Validators.required]],
      status: [BillStatus.Pending, [Validators.required]],
      accountNumber: ['', [Validators.maxLength(30)]],
      notes: ['', [Validators.maxLength(500)]],
    });
  }

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      this.errorMessage = 'You must be signed in to create a bill.';
    }
  }

  get f() {
    return this.billForm.controls;
  }

  get isFormInvalid(): boolean {
    return this.billForm.invalid;
  }

  submit(): void {
    if (this.billForm.invalid) {
      this.billForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = null;
    this.successMessage = null;

    const payload: BillPayload = this.billForm.value;

    this.billService
      .createBill(payload)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => (this.isSubmitting = false)),
        catchError((err) => {
          this.errorMessage =
            err && err.message ? err.message : 'Could not create the bill. Please try again.';
          return throwError(err);
        }),
      )
      .subscribe((bill) => {
        this.notificationService.success(
          `Bill "${bill.name}" | Payee: ${bill.payee} | Amount: ₹${Number(bill.amount).toLocaleString('en-IN')} | Due: ${bill.dueDate} | Status: ${bill.status}`
        );
        this.successMessage = 'Bill created successfully.';
        setTimeout(() => this.router.navigate(['/bills', bill.id]), 600);
      });
  }

  cancel(): void {
    this.router.navigate(['/dashboard']);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  trackByOptionValue(_index: number, opt: { value: string | BillCategory; label: string }): string {
    return opt.value;
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }
}
