import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { throwError, of } from 'rxjs';

import { ForgotPasswordComponent } from './forgot-password.component';
import { AuthService } from '../../services/auth.service';

describe('ForgotPasswordComponent', () => {
  let component: ForgotPasswordComponent;
  let fixture: ComponentFixture<ForgotPasswordComponent>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async(() => {
    const authSpy = jasmine.createSpyObj('AuthService', ['requestPasswordReset']);

    TestBed.configureTestingModule({
      declarations: [ForgotPasswordComponent],
      imports: [ReactiveFormsModule, RouterTestingModule, HttpClientTestingModule],
      providers: [
        { provide: AuthService, useValue: authSpy },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    authService = TestBed.get(AuthService) as jasmine.SpyObj<AuthService>;
    fixture = TestBed.createComponent(ForgotPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.removeItem('paypilot_password_reset');
    localStorage.removeItem('paypilot_reset_email');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should build an invalid form by default', () => {
    expect(component.forgotForm.valid).toBe(false);
  });

  it('should require a valid email', () => {
    const email = component.forgotForm.get('email');
    email.setValue('not-an-email');
    expect(email.valid).toBe(false);
    email.setValue('user@example.com');
    expect(email.valid).toBe(true);
  });

  it('should mark fields as touched when submitting invalid form', () => {
    component.submit();
    expect(component.forgotForm.get('email').touched).toBe(true);
  });

  it('should call authService.requestPasswordReset with valid email', () => {
    authService.requestPasswordReset.and.returnValue(of({ email: 'user@example.com', otp: '123456', delivered: true, validitySeconds: 30 }));

    component.forgotForm.get('email').setValue('user@example.com');
    component.submit();

    expect(authService.requestPasswordReset).toHaveBeenCalledWith('user@example.com');
    expect(component.isSubmitting).toBe(true);
  });

  it('should display success message when OTP is delivered', () => {
    authService.requestPasswordReset.and.returnValue(of({ email: 'user@example.com', otp: '123456', delivered: true, validitySeconds: 30 }));

    component.forgotForm.get('email').setValue('user@example.com');
    component.submit();

    expect(component.successMessage).toContain('A one-time password has been sent');
  });

  it('should display demo mode message when OTP is not delivered', () => {
    authService.requestPasswordReset.and.returnValue(of({ email: 'user@example.com', otp: '123456', delivered: false, validitySeconds: 30 }));

    component.forgotForm.get('email').setValue('user@example.com');
    component.submit();

    expect(component.infoMessage).toContain('Email delivery is not configured');
    expect(component.successMessage).toContain('Demo OTP: 123456');
  });

  it('should display error message on failure', () => {
    authService.requestPasswordReset.and.returnValue(throwError({ message: 'Network error' }));

    component.forgotForm.get('email').setValue('user@example.com');
    component.submit();

    expect(component.errorMessage).toBe('Network error');
    expect(component.isSubmitting).toBe(false);
  });

  it('should not submit when email is empty', () => {
    component.forgotForm.get('email').setValue('');
    component.submit();
    expect(authService.requestPasswordReset).not.toHaveBeenCalled();
  });
});
