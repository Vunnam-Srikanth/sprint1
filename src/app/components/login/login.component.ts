import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, Subject, of } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { RecaptchaService } from '../../services/recaptcha.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent implements OnInit, OnDestroy {
  loginForm: FormGroup;
  isSubmitting = false;
  errorMessage = '';
  widgetId: any = null;
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private recaptchaService: RecaptchaService
  ) {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(4)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  ngOnInit(): void {
    if (environment.recaptchaSiteKey) {
      this.recaptchaService
        .render('recaptcha-container', environment.recaptchaSiteKey)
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

  get usernameControl() {
    return this.loginForm.get('username');
  }

  get passwordControl() {
    return this.loginForm.get('password');
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.errorMessage = 'Please enter a valid username and password.';
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    const { username, password } = this.loginForm.value;

    if (this.widgetId != null) {
      this.recaptchaService
        .getToken(this.widgetId)
        .then(token => {
          this.performLogin(username, password, token);
        })
        .catch(() => {
          this.isSubmitting = false;
          this.errorMessage = 'Please complete the reCAPTCHA verification.';
        });
    } else {
      this.performLogin(username, password);
    }
  }

  private performLogin(username: string, password: string, recaptchaToken?: string): void {
    this.authService
      .login(username, password, recaptchaToken)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          if (this.widgetId != null) {
            this.recaptchaService.reset(this.widgetId);
          }
          this.router.navigate(['/dashboard']);
        },
        error: err => {
          this.isSubmitting = false;
          this.errorMessage = err && err.message ? err.message : 'Invalid username or password.';
          if (this.widgetId != null) {
            this.recaptchaService.reset(this.widgetId);
          }
        },
      });
  }

  goToRegister(): void {
    this.router.navigate(['/register']);
  }

  goToForgotPassword(): void {
    this.router.navigate(['/forgot-password']);
  }

  onImageError(event: Event): void {
    const target = event.target as HTMLImageElement;
    if (target) {
      target.style.display = 'none';
    }
  }
}
