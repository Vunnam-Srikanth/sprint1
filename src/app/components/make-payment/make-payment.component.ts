import {
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Observable, Subject, of } from 'rxjs';
import { catchError, finalize, map, takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { BillService } from '../../services/bill.service';
import { PaymentService } from '../../services/payment.service';
import { NotificationService } from '../../services/notification.service';
import {
  Bill,
} from '../../models/bill.model';
import {
  CardDetails,
  NetbankingDetails,
  PaymentMethod,
  PaymentRequest,
  PaymentResponse,
  PaymentStatus,
  Transaction,
  UpiDetails,
} from '../../models/payment.model';

/** Multi-step state machine for the payment flow. */
enum PaymentStep {
  SelectMethod = 'SELECT_METHOD',
  EnterDetails = 'ENTER_DETAILS',
  Processing = 'PROCESSING',
  Confirmation = 'CONFIRMATION',
}

interface ProcessingStage {
  label: string;
  done: boolean;
}

interface BankOption {
  code: string;
  name: string;
}

@Component({
  selector: 'app-make-payment',
  templateUrl: './make-payment.component.html',
  styleUrls: ['./make-payment.component.css'],
})
export class MakePaymentComponent implements OnInit, OnDestroy {
  readonly PaymentStep = PaymentStep;
  readonly PaymentMethod = PaymentMethod;
  readonly PaymentStatus = PaymentStatus;

  readonly paymentMethods: Array<{ value: PaymentMethod; label: string; icon: string; hint: string }> = [
    { value: PaymentMethod.Card, label: 'Card', icon: 'card', hint: 'Credit / Debit' },
    { value: PaymentMethod.Upi, label: 'UPI', icon: 'upi', hint: 'GPay, PhonePe…' },
    { value: PaymentMethod.Netbanking, label: 'Netbanking', icon: 'bank', hint: 'All major banks' },
    { value: PaymentMethod.Wallet, label: 'Wallet', icon: 'wallet', hint: 'Paytm, Amazon…' },
  ];

  readonly banks: BankOption[] = [
    { code: 'HDFC', name: 'HDFC Bank' },
    { code: 'SBI', name: 'State Bank of India' },
    { code: 'ICICI', name: 'ICICI Bank' },
    { code: 'AXIS', name: 'Axis Bank' },
    { code: 'KOTAK', name: 'Kotak Mahindra' },
    { code: 'PNB', name: 'Punjab National Bank' },
  ];

  step: PaymentStep = PaymentStep.SelectMethod;
  bill: Bill | null = null;
  billId: string | null = null;

  selectedMethod: PaymentMethod | null = null;
  transaction: Transaction | null = null;

  isLoadingBill = true;
  billError: string | null = null;
  formError: string | null = null;

  processingStages: ProcessingStage[] = [
    { label: 'Validating payment details', done: false },
    { label: 'Contacting your bank', done: false },
    { label: 'Confirming transaction', done: false },
  ];

  form: FormGroup = this.fb.group({
    amount: [0, [Validators.required, Validators.min(0.01)]],
    method: [null as PaymentMethod | null, [Validators.required]],
    cardNumber: [''],
    cardHolder: [''],
    expiry: [''],
    cvv: [''],
    upiId: [''],
    bankCode: [''],
  });

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly fb: FormBuilder,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly billService: BillService,
    private readonly paymentService: PaymentService,
    private readonly authService: AuthService,
    private readonly cdRef: ChangeDetectorRef,
    private readonly notificationService: NotificationService,
  ) {}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      this.isLoadingBill = false;
      this.billError = 'You must be signed in to make a payment.';
      return;
    }

    const paramId = this.route.snapshot.paramMap.get('billId');
    const queryId = this.route.snapshot.queryParamMap.get('billId');
    this.billId = paramId || queryId;

    if (!this.billId) {
      this.isLoadingBill = false;
      this.billError = 'No bill was selected for payment.';
      return;
    }

    this.billService
      .getBill(this.billId)
      .pipe(
        takeUntil(this.destroy$),
        catchError((err) => {
          this.billError = err && err.message ? err.message : 'Bill not found.';
          return of(null);
        }),
        finalize(() => {
          this.isLoadingBill = false;
          this.cdRef.markForCheck();
        }),
      )
      .subscribe((bill) => {
        if (bill) {
          this.bill = bill;
          this.form.patchValue({ amount: bill.amount });
          this.cdRef.markForCheck();
        }
      });

    this.configureValidators(PaymentMethod.Card);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ---------------------------------------------------------------------------
  // Step navigation
  // ---------------------------------------------------------------------------

  selectMethod(method: PaymentMethod): void {
    this.selectedMethod = method;
    this.form.patchValue({ method });
    this.configureValidators(method);
    this.formError = null;
    this.step = PaymentStep.EnterDetails;
    this.cdRef.markForCheck();
  }

  backToMethods(): void {
    this.selectedMethod = null;
    this.step = PaymentStep.SelectMethod;
    this.formError = null;
    this.cdRef.markForCheck();
  }

  submitPayment(): void {
    if (!this.bill || !this.selectedMethod) {
      return;
    }

    if (!this.validateAmount()) {
      return;
    }

    if (!this.isDetailsValid()) {
      this.form.markAllAsTouched();
      this.formError = 'Please correct the highlighted fields.';
      return;
    }

    this.formError = null;
    this.beginProcessing();
  }

  private beginProcessing(): void {
    if (!this.bill || !this.selectedMethod) {
      return;
    }

    this.step = PaymentStep.Processing;
    this.processingStages = this.processingStages.map((s) => ({ ...s, done: false }));
    this.cdRef.markForCheck();

    const request = this.buildRequest();
    if (!request) {
      this.fail('Could not build payment request.');
      return;
    }

    const timer = setInterval(() => {
      const pending = this.processingStages.findIndex((s) => !s.done);
      if (pending !== -1) {
        this.processingStages[pending] = { ...this.processingStages[pending], done: true };
        this.cdRef.markForCheck();
      }
      if (this.processingStages.every((s) => s.done)) {
        clearInterval(timer);
      }
    }, 700);

    this.paymentService
      .processPayment(request)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => clearInterval(timer)),
        catchError((err) => {
          this.fail(err && err.message ? err.message : 'Payment failed.');
          return of(null);
        }),
      )
      .subscribe((res) => {
        if (!res) {
          return;
        }
        this.transaction = res.transaction;
        if (res.success && this.bill) {
          this.billService.markAsPaid(this.bill.id).pipe(takeUntil(this.destroy$)).subscribe((updated) => {
            if (updated) {
              this.bill = updated;
            }
          });
          this.notificationService.success(
            `Payment completed for "${this.bill.name}" | Payee: ${this.bill.payee} | Amount: ₹${Number(this.bill.amount).toLocaleString('en-IN')} | Due: ${this.bill.dueDate}.`
          );
        }
        this.step = PaymentStep.Confirmation;
        this.cdRef.markForCheck();
      });
  }

  private fail(message: string): void {
    this.processingStages = this.processingStages.map((s) => ({ ...s, done: true }));
    this.transaction = {
      id: this.transaction ? this.transaction.id : 'TXN_LOCAL',
      billId: this.billId ? this.billId : '',
      amount: Number(this.form.value.amount) || 0,
      method: this.selectedMethod ? this.selectedMethod : PaymentMethod.Card,
      status: PaymentStatus.Failed,
      timestamp: new Date().toISOString(),
      referenceNumber: this.transaction ? this.transaction.referenceNumber : '',
      message,
    };
    const amount = Number(this.form.value.amount || 0);
    const billName = this.bill ? this.bill.name : (this.billId || '');
    this.notificationService.error(
      `Payment failed for bill "${billName}" | Amount: ₹${amount.toLocaleString('en-IN')}. Please try again.`
    );
    this.step = PaymentStep.Confirmation;
    this.cdRef.markForCheck();
  }

  retry(): void {
    this.transaction = null;
    this.step = PaymentStep.EnterDetails;
    this.cdRef.markForCheck();
  }

  goToPayments(): void {
    this.router.navigate(['/payments']);
  }

  goToBill(): void {
    if (this.billId) {
      this.router.navigate(['/bills', this.billId]);
    } else {
      this.goToPayments();
    }
  }

  // ---------------------------------------------------------------------------
  // Input helpers
  // ---------------------------------------------------------------------------

  onCardNumberInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '').slice(0, 19);
    const grouped = digits.replace(/(.{4})/g, '$1 ').trim();
    this.form.patchValue({ cardNumber: grouped });
    this.cdRef.markForCheck();
  }

  onExpiryInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let digits = input.value.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      digits = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    this.form.patchValue({ expiry: digits });
    this.cdRef.markForCheck();
  }

  onCvvInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.form.patchValue({ cvv: input.value.replace(/\D/g, '').slice(0, 4) });
    this.cdRef.markForCheck();
  }

  // ---------------------------------------------------------------------------
  // Validation
  // ---------------------------------------------------------------------------

  validateAmount(): boolean {
    const amount = Number(this.form.value.amount);
    if (!this.bill) {
      return false;
    }
    if (!(amount > 0)) {
      this.formError = 'Amount must be greater than zero.';
      return false;
    }
    if (amount > Number(this.bill.amount)) {
      this.formError = `Amount cannot exceed the bill total of ${this.formatAmount(this.bill.amount)}.`;
      return false;
    }
    return true;
  }

  isExpiryInvalid(): boolean {
    const value = (this.form.value.expiry as string) || '';
    const match = /^(\d{2})\/(\d{2})$/.exec(value);
    if (!match) {
      return true;
    }
    const month = Number(match[1]);
    const year = 2000 + Number(match[2]);
    if (month < 1 || month > 12) {
      return true;
    }
    const now = new Date();
    const expiry = new Date(year, month, 0, 23, 59, 59);
    return expiry.getTime() < now.getTime();
  }

  isCardNumberInvalid(): boolean {
    return !this.luhnValid((this.form.value.cardNumber as string) || '');
  }

  isUpiInvalid(): boolean {
    return !/^[a-zA-Z0-9.\-_]+@[a-zA-Z0-9.\-_]+$/.test((this.form.value.upiId as string) || '');
  }

  isCvvInvalid(): boolean {
    const value = (this.form.value.cvv as string) || '';
    return !/^\d{3,4}$/.test(value);
  }

  hasError(control: string): boolean {
    const c = this.form.get(control);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  private isDetailsValid(): boolean {
    switch (this.selectedMethod) {
      case PaymentMethod.Card:
        return (
          !this.isCardNumberInvalid() &&
          !!this.form.value.cardHolder &&
          !this.isExpiryInvalid() &&
          !this.isCvvInvalid()
        );
      case PaymentMethod.Upi:
        return !this.isUpiInvalid();
      case PaymentMethod.Netbanking:
        return !!this.form.value.bankCode;
      case PaymentMethod.Wallet:
        return true;
      default:
        return false;
    }
  }

  private luhnValid(value: string): boolean {
    const digits = value.replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) {
      return false;
    }
    let sum = 0;
    let double = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let d = Number(digits[i]);
      if (double) {
        d *= 2;
        if (d > 9) {
          d -= 9;
        }
      }
      sum += d;
      double = !double;
    }
    return sum % 10 === 0;
  }

  // ---------------------------------------------------------------------------
  // Request building
  // ---------------------------------------------------------------------------

  private buildRequest(): PaymentRequest | null {
    if (!this.bill || !this.selectedMethod) {
      return null;
    }
    const amount = Number(this.form.value.amount);
    const base: PaymentRequest = {
      billId: this.bill.id,
      amount,
      method: this.selectedMethod,
    };

    switch (this.selectedMethod) {
      case PaymentMethod.Card: {
        const card: CardDetails = {
          cardNumber: (this.form.value.cardNumber as string).replace(/\D/g, ''),
          cardHolder: (this.form.value.cardHolder as string).trim(),
          expiry: this.form.value.expiry as string,
          cvv: this.form.value.cvv as string,
        };
        return { ...base, card };
      }
      case PaymentMethod.Upi: {
        const upi: UpiDetails = { upiId: this.form.value.upiId as string };
        return { ...base, upi };
      }
      case PaymentMethod.Netbanking: {
        const bank = this.banks.find((b) => b.code === this.form.value.bankCode);
        const netbanking: NetbankingDetails = {
          bankCode: this.form.value.bankCode as string,
          bankName: bank ? bank.name : '',
        };
        return { ...base, netbanking };
      }
      case PaymentMethod.Wallet:
      default:
        return base;
    }
  }

  private configureValidators(method: PaymentMethod): void {
    const cardNumber = this.form.get('cardNumber');
    const cardHolder = this.form.get('cardHolder');
    const expiry = this.form.get('expiry');
    const cvv = this.form.get('cvv');
    const upiId = this.form.get('upiId');
    const bankCode = this.form.get('bankCode');

    const clear = (c: AbstractControl | null) => {
      if (c) {
        c.clearValidators();
        c.setValue('');
      }
    };

    clear(cardNumber);
    clear(cardHolder);
    clear(expiry);
    clear(cvv);
    clear(upiId);
    clear(bankCode);

    switch (method) {
      case PaymentMethod.Card:
        if (cardNumber) { cardNumber.setValidators([Validators.required]); }
        if (cardHolder) { cardHolder.setValidators([Validators.required, Validators.minLength(2)]); }
        if (expiry) { expiry.setValidators([Validators.required]); }
        if (cvv) { cvv.setValidators([Validators.required]); }
        break;
      case PaymentMethod.Upi:
        if (upiId) { upiId.setValidators([Validators.required]); }
        break;
      case PaymentMethod.Netbanking:
        if (bankCode) { bankCode.setValidators([Validators.required]); }
        break;
      default:
        break;
    }

    if (cardNumber) { cardNumber.updateValueAndValidity({ emitEvent: false }); }
    if (cardHolder) { cardHolder.updateValueAndValidity({ emitEvent: false }); }
    if (expiry) { expiry.updateValueAndValidity({ emitEvent: false }); }
    if (cvv) { cvv.updateValueAndValidity({ emitEvent: false }); }
    if (upiId) { upiId.updateValueAndValidity({ emitEvent: false }); }
    if (bankCode) { bankCode.updateValueAndValidity({ emitEvent: false }); }
  }

  // ---------------------------------------------------------------------------
  // Display helpers
  // ---------------------------------------------------------------------------

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(Number(amount) || 0);
  }

  get statusLabel(): string {
    if (!this.transaction) {
      return '';
    }
    return this.transaction.status === PaymentStatus.Success ? 'Payment Successful' : 'Payment Failed';
  }

  get isSuccess(): boolean {
    return !!this.transaction && this.transaction.status === PaymentStatus.Success;
  }
}
