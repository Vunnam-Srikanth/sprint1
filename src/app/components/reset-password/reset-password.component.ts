import { Component, OnDestroy, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, Subject, of } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.css'],
})
export class ResetPasswordComponent implements OnInit, OnDestroy {
  resetForm: FormGroup;
  email: string | null = null;
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {
    this.resetForm = this.fb.group(
      {
        password: ['', [Validators.required, Validators.minLength(6)]],
        confirmPassword: ['', Validators.required],
      },
      { validators: [this.passwordMatchValidator] }
    );
  }

  ngOnInit(): void {
    this.email = this.authService.pendingResetEmail;
    if (!this.email) {
      this.router.navigate(['/forgot-password']);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get passwordControl() {
    return this.resetForm.get('password');
  }

  get confirmPasswordControl() {
    return this.resetForm.get('confirmPassword');
  }

  submit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.resetForm.invalid || !this.email) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const { password } = this.resetForm.value;

    this.authService
      .resetPassword(this.email, password)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.successMessage = 'Your password has been reset successfully. Redirecting to login...';
          setTimeout(() => this.router.navigate(['/login']), 1800);
        },
        error: err => {
          this.isSubmitting = false;
          this.errorMessage = err && err.message ? err.message : 'Could not reset password.';
        },
      });
  }

  private passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.value['password'];
    const confirm = group.value['confirmPassword'];
    return password && confirm && password !== confirm ? { passwordMismatch: true } : null;
  }
}
