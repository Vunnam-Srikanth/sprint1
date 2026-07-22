import {
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subject, throwError } from 'rxjs';
import { catchError, finalize, takeUntil } from 'rxjs/operators';

import { BillService } from '../../services/bill.service';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import {
  Bill,
  BillStatus,
  BILL_CATEGORY_LABELS,
  BILL_STATUS_LABELS,
} from '../../models/bill.model';

@Component({
  selector: 'app-view-bill',
  templateUrl: './view-bill.component.html',
  styleUrls: ['./view-bill.component.css'],
})
export class ViewBillComponent implements OnInit, OnDestroy {
  bill: Bill | null = null;
  readonly BillStatus = BillStatus;
  readonly categoryLabels = BILL_CATEGORY_LABELS;
  readonly statusLabels = BILL_STATUS_LABELS;

  isLoading = true;
  isProcessing = false;
  isDeleting = false;
  loadError: string | null = null;
  actionError: string | null = null;

  showDeleteConfirm = false;
  deleteConfirmText = '';

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly billService: BillService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly authService: AuthService,
    private readonly notificationService: NotificationService,
  ) {}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      this.isLoading = false;
      this.loadError = 'You must be signed in to view a bill.';
      return;
    }

    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.isLoading = false;
      this.loadError = 'No bill identifier was provided.';
      return;
    }

    this.billService
      .getBill(id)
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
        this.bill = bill;
        this.isLoading = false;
      });
  }

  statusClass(status: BillStatus): string {
    return `badge badge-${status.toLowerCase()}`;
  }

  maskAccountNumber(accountNumber: string | undefined | null): string {
    if (!accountNumber) return '—';
    const visible = accountNumber.slice(-4);
    return '*'.repeat(Math.max(0, accountNumber.length - 4)) + visible;
  }

  edit(): void {
    if (this.bill) {
      this.router.navigate(['/bills', this.bill.id, 'edit']);
    }
  }

  markAsPaid(): void {
    if (!this.bill || this.bill.status === BillStatus.Paid) return;

    this.isProcessing = true;
    this.actionError = null;

    this.billService
      .markAsPaid(this.bill.id)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => (this.isProcessing = false)),
        catchError((err) => {
          this.actionError =
            err && err.message ? err.message : 'Could not mark the bill as paid.';
          return throwError(err);
        }),
      )
      .subscribe((bill) => {
        this.bill = bill;
        this.notificationService.success(
          `Payment recorded for "${bill.name}" | Payee: ${bill.payee} | Amount: ₹${Number(bill.amount).toLocaleString('en-IN')} | Due: ${bill.dueDate}. Invoice generated.`
        );
      });
  }

  openDeleteConfirm(): void {
    if (!this.bill) return;
    this.showDeleteConfirm = true;
    this.deleteConfirmText = '';
    this.actionError = null;
  }

  closeDeleteConfirm(): void {
    this.showDeleteConfirm = false;
    this.deleteConfirmText = '';
  }

  get canDelete(): boolean {
    if (!this.bill) return false;
    return this.deleteConfirmText.trim() === this.bill.name.trim();
  }

  remove(): void {
    if (!this.bill || !this.canDelete) return;

    this.isDeleting = true;
    this.actionError = null;

    this.billService
      .deleteBill(this.bill.id)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => (this.isDeleting = false)),
        catchError((err) => {
          this.actionError =
            err && err.message ? err.message : 'Could not delete the bill.';
          return throwError(err);
        }),
      )
      .subscribe(() => {
        this.closeDeleteConfirm();
        this.router.navigate(['/dashboard']);
      });
  }

  back(): void {
    this.router.navigate(['/dashboard']);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
