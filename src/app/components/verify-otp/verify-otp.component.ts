import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, Subject, interval, Subscription } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-verify-otp',
  templateUrl: './verify-otp.component.html',
  styleUrls: ['./verify-otp.component.css'],
})
export class VerifyOtpComponent implements OnInit, OnDestroy {
  otpForm: FormGroup;
  email: string | null = null;
  isSubmitting = false;
  errorMessage = '';
  infoMessage = '';
  successMessage = '';
  secondsLeft = 0;
  private destroy$ = new Subject<void>();
  private countdownSubscription: Subscription | null = null;

  constructor(private fb: FormBuilder, private router: Router, private authService: AuthService) {
    this.otpForm = this.fb.group({
      otp: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]],
    });
  }

  ngOnInit(): void {
    this.email = this.authService.pendingResetEmail;
    if (!this.email) {
      this.router.navigate(['/forgot-password']);
      return;
    }
    this.startCountdown();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.stopCountdown();
  }

  get expired(): boolean {
    return this.secondsLeft <= 0;
  }

  get otpControl() {
    return this.otpForm.get('otp');
  }

  submit(): void {
    this.errorMessage = '';
    this.infoMessage = '';

    if (this.expired) {
      this.errorMessage = 'This OTP has expired. Please resend a new one.';
      return;
    }
    if (this.otpForm.invalid || !this.email) {
      this.otpForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.authService
      .verifyOtp(this.email, this.otpForm.value.otp)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.stopCountdown();
          this.router.navigate(['/reset-password']);
        },
        error: err => {
          this.isSubmitting = false;
          this.errorMessage = err && err.message ? err.message : 'OTP verification failed.';
        },
      });
  }

  resendOtp(): void {
    if (!this.email) {
      return;
    }
    this.errorMessage = '';
    this.infoMessage = '';
    this.successMessage = '';
    this.otpForm.reset();

    this.authService
      .requestPasswordReset(this.email)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ otp, delivered, validitySeconds }) => {
          this.startCountdown();
          if (delivered) {
            this.infoMessage = `A new OTP has been sent to ${this.email}. Valid for ${validitySeconds} seconds.`;
          } else {
            this.infoMessage = 'A new OTP has been generated.';
            this.successMessage = `Demo OTP: ${otp} (valid for ${validitySeconds} seconds).`;
          }
        },
        error: err => {
          this.errorMessage = err && err.message ? err.message : 'Could not resend OTP.';
        },
      });
  }

  private startCountdown(): void {
    this.stopCountdown();
    this.secondsLeft = this.authService.getOtpSecondsRemaining();
    this.countdownSubscription = interval(1000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.secondsLeft = this.authService.getOtpSecondsRemaining();
        if (this.secondsLeft <= 0) {
          this.stopCountdown();
        }
      });
  }

  private stopCountdown(): void {
    if (this.countdownSubscription) {
      this.countdownSubscription.unsubscribe();
      this.countdownSubscription = null;
    }
  }
}
