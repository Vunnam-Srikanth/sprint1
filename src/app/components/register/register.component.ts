import { Component, OnDestroy, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { RecaptchaService } from '../../services/recaptcha.service';
import { BANKING_PARTNERS, RegisterPayload } from '../../models/user.model';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css'],
})
export class RegisterComponent implements OnInit, OnDestroy {
  registerForm: FormGroup;
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';
  widgetId: any = null;

  readonly bankingPartners = BANKING_PARTNERS;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private recaptchaService: RecaptchaService
  ) {
    this.registerForm = this.fb.group(
      {
        name: ['', [Validators.required, Validators.minLength(2)]],
        email: ['', [Validators.required, Validators.email]],
        panCardNumber: [
          '',
          [Validators.required, Validators.pattern(/^[A-Z]{5}[0-9]{4}[A-Z]$/)],
        ],
        bankAccountNumber: [
          '',
          [Validators.required, Validators.pattern(/^[0-9]{9,18}$/)],
        ],
        ifscCode: [
          '',
          [Validators.required, Validators.pattern(/^[A-Za-z]{4}0[0-9]{6}$/)],
        ],
        bankingPartner: ['', [Validators.required]],
        password: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', [Validators.required]],
      },
      { validators: [this.passwordMatchValidator] }
    );
  }

  ngOnInit(): void {
    if (environment.recaptchaSiteKey) {
      this.recaptchaService
        .render('register-recaptcha-container', environment.recaptchaSiteKey)
        .then((id) => {
          this.widgetId = id;
        })
        .catch((err) => {
          console.error('reCAPTCHA failed to render:', err);
        });
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get f() {
    return this.registerForm.controls;
  }

  get passwordMismatch(): boolean {
    return !!this.registerForm.errors && !!this.registerForm.errors['passwordMismatch'];
  }

  register(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const v = this.registerForm.getRawValue();

    if (this.widgetId != null) {
      this.recaptchaService.getToken(this.widgetId).then((token) => {
        this.submitRegistration(v, token);
      }).catch(() => {
        // Widget rendered but no token (e.g. user didn't tick it). The backend
        // signup endpoint does not require captcha, so proceed without it.
        this.submitRegistration(v, undefined);
      });
    } else {
      this.submitRegistration(v, undefined);
    }
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  onImageError(event: Event): void {
    const target = event.target as HTMLImageElement;
    if (target) {
      target.style.display = 'none';
    }
  }

  private submitRegistration(v: any, recaptchaToken?: string): void {
    const payload: RegisterPayload = {
      name: v.name,
      email: v.email,
      password: v.password,
      panCardNumber: v.panCardNumber,
      bankAccountNumber: v.bankAccountNumber,
      ifscCode: v.ifscCode,
      bankingPartner: v.bankingPartner,
    };

    console.log('[RegisterComponent] Submitting registration payload:', payload);
    if (recaptchaToken) {
      console.log('[RegisterComponent] reCAPTCHA token present:', recaptchaToken ? 'yes' : 'no');
    }

    this.authService.register(payload, recaptchaToken).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.successMessage = 'Registration successful! Redirecting to login...';
        if (this.widgetId != null) {
          this.recaptchaService.reset(this.widgetId);
        }
        setTimeout(() => this.router.navigate(['/login']), 2000);
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMessage = err && err.message ? err.message : 'Registration failed. Please try again.';
        if (this.widgetId != null) {
          this.recaptchaService.reset(this.widgetId);
        }
      },
    });
  }

  private passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.value['password'];
    const confirm = group.value['confirmPassword'];
    return password && confirm && password !== confirm ? { passwordMismatch: true } : null;
  }
}
