import { Component, OnDestroy, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, Subject, timer, of } from 'rxjs';
import { switchMap, map, takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { RecaptchaService } from '../../services/recaptcha.service';
import { RegisterPayload } from '../../models/user.model';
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
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private recaptchaService: RecaptchaService
  ) {
    this.registerForm = this.fb.group(
      {
        fullName: ['', [Validators.required, Validators.minLength(2)]],
        username: [
          '',
          [Validators.required, Validators.minLength(4)],
          [this.usernameAvailabilityValidator()],
        ],
        email: [
          '',
          [Validators.required, Validators.email],
          [this.emailAvailabilityValidator()],
        ],
        mobile: ['', [Validators.required, Validators.pattern('^[6-9][0-9]{9}$')]],
        address: ['', Validators.required],
        password: ['', [Validators.required, Validators.minLength(6)]],
        confirmPassword: ['', Validators.required],
      },
      { validators: [this.passwordMatchValidator] }
    );
  }

  ngOnInit(): void {
    if (environment.recaptchaSiteKey) {
      this.recaptchaService
        .render('register-recaptcha-container', environment.recaptchaSiteKey)
        .then(id => {
          this.widgetId = id;
        })
        .catch(err => {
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
    const errors = this.registerForm.errors;
    return !!(errors && errors['passwordMismatch']);
  }

  register(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const v = this.registerForm.value;

    if (this.widgetId != null) {
      this.recaptchaService
        .getToken(this.widgetId)
        .then(token => {
          this.submitRegistration(v, token);
        })
        .catch(() => {
          this.isSubmitting = false;
          this.errorMessage = 'Please complete the reCAPTCHA verification.';
        });
    } else {
      this.submitRegistration(v, undefined);
    }
  }

  private submitRegistration(v: { [key: string]: any }, recaptchaToken?: string): void {
    const payload: RegisterPayload = {
      fullName: v.fullName,
      username: v.username,
      email: v.email,
      mobile: v.mobile,
      address: v.address,
      password: v.password,
    };

    this.authService
      .register(payload, recaptchaToken)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.successMessage = 'Registration successful! Redirecting to login...';
          setTimeout(() => this.router.navigate(['/login']), 1800);
        },
        error: err => {
          this.isSubmitting = false;
          this.errorMessage = err && err.message ? err.message : 'Registration failed. Please try again.';
          if (this.widgetId != null) {
            this.recaptchaService.reset(this.widgetId);
          }
        },
      });
  }

  onImageError(event: Event): void {
    const target = event.target as HTMLImageElement;
    if (target) {
      target.style.display = 'none';
    }
  }

  private passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.value['password'];
    const confirm = group.value['confirmPassword'];
    return password && confirm && password !== confirm ? { passwordMismatch: true } : null;
  }

  private usernameAvailabilityValidator(): (control: AbstractControl) => Observable<ValidationErrors | null> {
    return (control: AbstractControl): Observable<ValidationErrors | null> => {
      if (!control.value || control.value.length < 4) {
        return of(null);
      }
      return timer(300).pipe(
        takeUntil(this.destroy$),
        switchMap(() => {
          try {
            const raw = localStorage.getItem('paypilot_users');
            const users = raw ? (JSON.parse(raw) as any[]) : [];
            const exists = users.some((u: any) => u.username.toLowerCase() === control.value.toLowerCase());
            return of(exists ? { usernameTaken: 'This username is already registered.' } : null);
          } catch {
            return of(null);
          }
        })
      );
    };
  }

  private emailAvailabilityValidator(): (control: AbstractControl) => Observable<ValidationErrors | null> {
    return (control: AbstractControl): Observable<ValidationErrors | null> => {
      if (!control.value || !Validators.email(control)) {
        return of(null);
      }
      return timer(300).pipe(
        takeUntil(this.destroy$),
        switchMap(() => {
          try {
            const raw = localStorage.getItem('paypilot_users');
            const users = raw ? (JSON.parse(raw) as any[]) : [];
            const exists = users.some((u: any) => u.email.toLowerCase() === control.value.toLowerCase());
            return of(exists ? { emailTaken: 'This email is already registered.' } : null);
          } catch {
            return of(null);
          }
        })
      );
    };
  }
}
