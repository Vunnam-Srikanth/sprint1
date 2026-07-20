import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { throwError, of } from 'rxjs';

import { ResetPasswordComponent } from './reset-password.component';
import { AuthService } from '../../services/auth.service';

describe('ResetPasswordComponent', () => {
  let component: ResetPasswordComponent;
  let fixture: ComponentFixture<ResetPasswordComponent>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async(() => {
    const authSpy = jasmine.createSpyObj('AuthService', ['resetPassword']);

    TestBed.configureTestingModule({
      declarations: [ResetPasswordComponent],
      imports: [ReactiveFormsModule, RouterTestingModule, HttpClientTestingModule],
      providers: [
        { provide: AuthService, useValue: authSpy },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    authService = TestBed.get(AuthService) as jasmine.SpyObj<AuthService>;
    (authService as any).pendingResetEmail = 'user@example.com';

    localStorage.setItem('paypilot_reset_email', 'user@example.com');
    fixture = TestBed.createComponent(ResetPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.removeItem('paypilot_reset_email');
    localStorage.removeItem('paypilot_password_reset');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should build an invalid form by default', () => {
    expect(component.resetForm.valid).toBe(false);
  });

  it('should require a valid password', () => {
    const password = component.resetForm.get('password');
    password.setValue('12345');
    expect(password.valid).toBe(false);
    password.setValue('password123');
    expect(password.valid).toBe(true);
  });

  it('should detect password mismatch', () => {
    component.resetForm.get('password').setValue('password123');
    component.resetForm.get('confirmPassword').setValue('different');
    expect(component.resetForm.errors.passwordMismatch).toBe(true);
  });

  it('should mark fields as touched when submitting invalid form', () => {
    component.submit();
    expect(component.resetForm.get('password').touched).toBe(true);
  });

  it('should call authService.resetPassword with valid input', () => {
    authService.resetPassword.and.returnValue(of(true));

    component.resetForm.get('password').setValue('newpassword123');
    component.resetForm.get('confirmPassword').setValue('newpassword123');
    component.submit();

    expect(authService.resetPassword).toHaveBeenCalledWith('user@example.com', 'newpassword123');
  });

  it('should display success message after reset', () => {
    authService.resetPassword.and.returnValue(of(true));

    component.resetForm.get('password').setValue('newpassword123');
    component.resetForm.get('confirmPassword').setValue('newpassword123');
    component.submit();

    expect(component.successMessage).toBe('Your password has been reset successfully. Redirecting to login...');
    expect(component.isSubmitting).toBe(false);
  });

  it('should display error message on failure', () => {
    authService.resetPassword.and.returnValue(throwError({ message: 'Reset failed' }));

    component.resetForm.get('password').setValue('newpassword123');
    component.resetForm.get('confirmPassword').setValue('newpassword123');
    component.submit();

    expect(component.errorMessage).toBe('Reset failed');
    expect(component.isSubmitting).toBe(false);
  });

  it('should navigate back when no reset email is pending', () => {
    (authService as any).pendingResetEmail = null;
    const router = TestBed.get(Router);
    const navigateSpy = spyOn(router, 'navigate');

    fixture = TestBed.createComponent(ResetPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith(['/forgot-password']);
  });
});
