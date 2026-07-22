import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../auth.service';
import { RecaptchaService } from '../recaptcha.service';

declare const grecaptcha: any;

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
})
export class LoginComponent implements OnInit {
  form: FormGroup;
  error: string | null = null;
  loading = false;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private recaptcha: RecaptchaService
  ) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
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
      email: this.form.value.email,
      password: this.form.value.password,
      captcha: token,
    };

    this.auth.login(payload).subscribe({
      next: (user) => {
        this.loading = false;
        // store user / navigate as needed
        console.log('Logged in', user);
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error || 'Login failed.';
        grecaptcha.reset();
      },
    });
  }
}
