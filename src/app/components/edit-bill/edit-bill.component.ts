import {
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subject, throwError } from 'rxjs';
import { catchError, finalize, takeUntil } from 'rxjs/operators';

import { BillService } from '../../services/bill.service';
import { AuthService } from '../../services/auth.service';
import {
  Bill,
  BillCategory,
  BillPayload,
  BillStatus,
  BILL_CATEGORY_OPTIONS,
  BILL_STATUS_OPTIONS,
} from '../../models/bill.model';

@Component({
  selector: 'app-edit-bill',
  templateUrl: './edit-bill.component.html',
  styleUrls: ['./edit-bill.component.css'],
})
export class EditBillComponent implements OnInit, OnDestroy {
  billForm: FormGroup;
  billId: string | null = null;

  readonly categoryOptions = BILL_CATEGORY_OPTIONS;
  readonly statusOptions = BILL_STATUS_OPTIONS;

  isLoading = true;
  isSubmitting = false;
  loadError: string | null = null;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  isPaid = false;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly fb: FormBuilder,
    private readonly billService: BillService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly authService: AuthService,
  ) {
    this.billForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
      payee: ['', [Validators.required, Validators.maxLength(120)]],
      category: [BillCategory.Utilities, [Validators.required]],
      amount: [
        null,
        [Validators.required, Validators.min(0.01), Validators.max(1_000_000_000)],
      ],
      dueDate: ['', [Validators.required]],
      status: [BillStatus.Pending, [Validators.required]],
      accountNumber: ['', [Validators.maxLength(30)]],
      notes: ['', [Validators.maxLength(500)]],
    });
  }

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      this.isLoading = false;
      this.loadError = 'You must be signed in to edit a bill.';
      return;
    }

    this.billId = this.route.snapshot.paramMap.get('id');
    if (!this.billId) {
      this.isLoading = false;
      this.loadError = 'No bill identifier was provided.';
      return;
    }

    this.loadBill();
  }

  get f() {
    return this.billForm.controls;
  }

  private loadBill(): void {
    if (!this.billId) return;

    this.billService
      .getBill(this.billId)
      .pipe(
        takeUntil(this.destroy$),
        catchError((err) => {
          this.isLoading = false;
          this.loadError =
            err && err.message ? err.message : 'Bill not found.';
          return throwError(err);
        }),
      )
      .subscribe((bill) => {
        this.isPaid = bill.status === BillStatus.Paid;
        if (this.isPaid) {
          this.isLoading = false;
          this.router.navigate(['/bills', bill.id]);
          return;
        }
        this.billForm.patchValue({
          name: bill.name,
          payee: bill.payee,
          category: bill.category,
          amount: bill.amount,
          dueDate: bill.dueDate,
          status: bill.status,
          accountNumber: bill.accountNumber || '',
          notes: bill.notes || '',
        });
        this.isLoading = false;
      });
  }

  submit(): void {
    if (this.billForm.invalid) {
      this.billForm.markAllAsTouched();
      return;
    }

    if (!this.billId) return;

    this.isSubmitting = true;
    this.errorMessage = null;
    this.successMessage = null;

    const payload: BillPayload = this.billForm.value;

    this.billService
      .updateBill(this.billId, payload)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => (this.isSubmitting = false)),
        catchError((err) => {
          this.errorMessage =
            err && err.message ? err.message : 'Could not update the bill. Please try again.';
          return throwError(err);
        }),
      )
      .subscribe((bill) => {
        this.successMessage = 'Bill updated successfully.';
        setTimeout(() => this.router.navigate(['/bills', bill.id]), 600);
      });
  }

  cancel(): void {
    if (this.billId) {
      this.router.navigate(['/bills', this.billId]);
    } else {
      this.router.navigate(['/dashboard']);
    }
  }

  trackByOptionValue(_index: number, option: { value: string; label: string }): string {
    return option.value;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
