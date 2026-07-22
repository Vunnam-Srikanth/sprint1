import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-sent-otp',
  templateUrl: './sentOtp.component.html',
  styleUrls: ['./sentOtp.component.css'],
})
export class SentOtpComponent implements OnInit, OnDestroy {
  otpForm: FormGroup;
  email: string | null = null;
  isSubmitting = false;
  errorMessage = '';
  infoMessage = '';
  delivered = false;
  otpCode: string | null = null;

  secondsLeft = 0;
  private timerId: any = null;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {
    this.otpForm = this.fb.group({
      otp: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]]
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

  get f() {
    return this.otpForm.controls;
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
    this.authService.verifyOtp(this.email, this.otpForm.value.otp).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.stopCountdown();
        this.infoMessage = 'OTP verified successfully. Redirecting to reset password...';
        setTimeout(() => this.router.navigate(['/reset-password']), 1500);
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMessage = err && err.message ? err.message : 'OTP verification failed.';
      }
    });
  }

  resendOtp(): void {
    if (!this.email) {
      return;
    }
    this.errorMessage = '';
    this.infoMessage = '';
    this.otpForm.reset();
    this.delivered = false;
    this.otpCode = null;

    this.authService.requestPasswordReset(this.email).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: ({ otp, delivered, validitySeconds }) => {
        this.startCountdown();
        if (delivered) {
          this.delivered = true;
          this.infoMessage = `A new OTP has been sent to ${this.email}. Valid for ${validitySeconds} seconds.`;
        } else {
          this.delivered = false;
          this.otpCode = otp;
          this.infoMessage = 'A new OTP has been generated (demo mode).';
        }
      },
      error: (err) => {
        this.errorMessage = err && err.message ? err.message : 'Could not resend OTP.';
      }
    });
  }

  private startCountdown(): void {
    this.stopCountdown();
    this.secondsLeft = this.authService.getOtpSecondsRemaining();
    this.timerId = setInterval(() => {
      this.secondsLeft = this.authService.getOtpSecondsRemaining();
      if (this.secondsLeft <= 0) {
        this.stopCountdown();
      }
    }, 1000);
  }

  private stopCountdown(): void {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }
}
