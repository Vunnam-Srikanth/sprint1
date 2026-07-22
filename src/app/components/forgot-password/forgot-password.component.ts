import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, Subject, of } from 'rxjs';
import { catchError, timeout, takeUntil } from 'rxjs/operators';

import { HttpClient } from '@angular/common/http';

import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.css'],
})
export class ForgotPasswordComponent implements OnInit, OnDestroy {
  forgotForm: FormGroup;
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';
  infoMessage = '';
  backendWarning = '';
  demoOtp: string | null = null;
  private destroy$ = new Subject<void>();

  constructor(private fb: FormBuilder, private router: Router, private authService: AuthService, private http: HttpClient) {
    this.forgotForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });
  }

  ngOnInit(): void {
    this.checkBackend();
    if (environment.recaptchaSiteKey) {
      // Recaptcha container is in the template if needed.
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get emailControl() {
    return this.forgotForm.get('email');
  }

  checkBackend(): void {
    this.http.get('/api/health', { observe: 'response' }).pipe(
      timeout(4000),
      catchError(() => of(null)),
      takeUntil(this.destroy$),
    ).subscribe(() => {
      this.backendWarning = '';
    }, () => {
      this.backendWarning = 'Cannot reach the PayPilot backend. Please start the OTP server: cd server && npm install && node server.js';
    });
  }

  submit(): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.infoMessage = '';
    this.backendWarning = '';

    if (this.forgotForm.invalid) {
      this.forgotForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const email = this.forgotForm.value.email;

    this.authService
      .requestPasswordReset(email)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ otp, delivered, validitySeconds }) => {
          this.isSubmitting = false;
          if (delivered) {
            this.successMessage = `A one-time password has been sent to ${email}. It is valid for ${validitySeconds} seconds. Please check your inbox (and spam folder).`;
            this.demoOtp = null;
            this.router.navigate(['/verify-otp']);
          } else {
            this.demoOtp = otp || '';
            this.infoMessage = `Email delivery is not configured, so the OTP is shown here (demo mode). It is valid for ${validitySeconds} seconds.`;
            this.successMessage = `Demo OTP: ${otp}`;
          }
        },
        error: err => {
          this.isSubmitting = false;
          const raw = err && typeof err === 'object' ? (err.message || err.error || '') : String(err || '');
          if (/proxy|econn|api(\/|\b)|localhost|localhost:\d+/i.test(raw)) {
            this.errorMessage = 'Cannot reach the PayPilot backend. Please start the OTP server: cd server && npm install && node server.js';
          } else {
            this.errorMessage = raw || 'Unable to process the request. Please try again.';
          }
        },
      });
  }

  proceedToVerify(): void {
    this.router.navigate(['/verify-otp']);
  }
}
