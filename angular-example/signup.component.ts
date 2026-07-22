import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../auth.service';
import { RecaptchaService } from '../recaptcha.service';

declare const grecaptcha: any;

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
})
export class SignupComponent implements OnInit {
  form: FormGroup;
  error: string | null = null;
  loading = false;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private recaptcha: RecaptchaService
  ) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  ngOnInit(): void {
    this.recaptcha.loadScript().subscribe();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const token = grecaptcha.getResponse();
    if (!token) {
      this.error = 'Please complete the reCAPTCHA.';
      return;
    }

    this.loading = true;
    this.error = null;

    const payload = {
      name: this.form.value.name,
      email: this.form.value.email,
      password: this.form.value.password,
      captcha: token,
    };

    this.auth.signup(payload).subscribe({
      next: (user) => {
        this.loading = false;
        // navigate to login / dashboard
        console.log('Signed up', user);
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error || 'Signup failed.';
        grecaptcha.reset();
      },
    });
  }
}
