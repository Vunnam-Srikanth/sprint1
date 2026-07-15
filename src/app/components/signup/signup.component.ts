import { Component, OnDestroy, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { RecaptchaService } from '../../services/recaptcha.service';
import { RegisterPayload } from '../../models/user.model';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.css'],
})
export class SignupComponent implements OnInit, OnDestroy {
  signupForm: FormGroup;
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';
  widgetId: any = null;
  termsAccepted = false;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private recaptchaService: RecaptchaService
  ) {
    this.signupForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      username: ['', [Validators.required, Validators.minLength(4)]],
      email: ['', [Validators.required, Validators.email]],
      mobile: ['', [Validators.required, Validators.pattern('^[6-9][0-9]{9}$')]],
      address: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
    }, {
      validators: [this.passwordMatchValidator],
    });
  }

  ngOnInit(): void {
    if (environment.recaptchaSiteKey) {
      this.recaptchaService.render('signup-recaptcha-container', environment.recaptchaSiteKey)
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
    return this.signupForm.controls;
  }

  get passwordMismatch(): boolean {
    const errors = this.signupForm.errors;
    return !!(errors && errors['passwordMismatch']);
  }

  get isFormValid(): boolean {
    return this.signupForm.valid && this.termsAccepted;
  }

  onSubmit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.termsAccepted) {
      this.errorMessage = 'You must accept the terms and conditions to continue.';
      return;
    }

    if (this.signupForm.invalid) {
      this.signupForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const v = this.signupForm.value;

    let recaptchaToken: string | undefined;
    if (this.widgetId != null) {
      this.recaptchaService.getToken(this.widgetId).then(token => {
        recaptchaToken = token;
        this.submitSignup(v, recaptchaToken);
      }).catch(() => {
        this.isSubmitting = false;
        this.errorMessage = 'Please complete the reCAPTCHA verification.';
      });
    } else {
      this.submitSignup(v, undefined);
    }
  }

  onTermsChange(event: Event): void {
    const checkbox = event.target as HTMLInputElement;
    this.termsAccepted = checkbox.checked;
    if (this.termsAccepted && this.errorMessage === 'You must accept the terms and conditions to continue.') {
      this.errorMessage = '';
    }
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  private submitSignup(v: any, recaptchaToken?: string): void {
    const payload: RegisterPayload = {
      fullName: v.fullName,
      username: v.username,
      email: v.email,
      mobile: v.mobile,
      address: v.address,
      password: v.password,
    };

    this.authService.register(payload, recaptchaToken).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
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
      }
    });
  }

  private passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.value['password'];
    const confirm = group.value['confirmPassword'];
    return password && confirm && password !== confirm ? { passwordMismatch: true } : null;
  }
}
