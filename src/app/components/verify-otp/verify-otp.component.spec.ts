import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { throwError, of } from 'rxjs';

import { VerifyOtpComponent } from './verify-otp.component';
import { AuthService } from '../../services/auth.service';

describe('VerifyOtpComponent', () => {
  let component: VerifyOtpComponent;
  let fixture: ComponentFixture<VerifyOtpComponent>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async(() => {
    const authSpy = jasmine.createSpyObj('AuthService', ['getOtpSecondsRemaining', 'verifyOtp', 'requestPasswordReset']);

    TestBed.configureTestingModule({
      declarations: [VerifyOtpComponent],
      imports: [ReactiveFormsModule, RouterTestingModule, HttpClientTestingModule],
      providers: [
        { provide: AuthService, useValue: authSpy },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    authService = TestBed.get(AuthService) as jasmine.SpyObj<AuthService>;
    (authService as any).pendingResetEmail = 'user@example.com';
    authService.getOtpSecondsRemaining.and.returnValue(30);

    localStorage.setItem('paypilot_reset_email', 'user@example.com');
    fixture = TestBed.createComponent(VerifyOtpComponent);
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
    expect(component.otpForm.valid).toBe(false);
  });

  it('should require a valid 6-digit OTP', () => {
    const otp = component.otpForm.get('otp');
    otp.setValue('123');
    expect(otp.valid).toBe(false);
    otp.setValue('123456');
    expect(otp.valid).toBe(true);
  });

  it('should start with secondsLeft from auth service', () => {
    expect(component.secondsLeft).toBe(30);
  });

  it('should mark fields as touched when submitting invalid form', () => {
    component.submit();
    expect(component.otpForm.get('otp').touched).toBe(true);
  });

  it('should display error when OTP is expired', () => {
    component.secondsLeft = 0;
    component.submit();
    expect(component.errorMessage).toBe('This OTP has expired. Please resend a new one.');
  });

  it('should call authService.verifyOtp with valid input', () => {
    authService.verifyOtp.and.returnValue(of(true));

    component.otpForm.get('otp').setValue('123456');
    component.submit();

    expect(authService.verifyOtp).toHaveBeenCalledWith('user@example.com', '123456');
  });

  it('should display error message on verification failure', () => {
    authService.verifyOtp.and.returnValue(throwError({ message: 'Invalid OTP' }));

    component.otpForm.get('otp').setValue('000000');
    component.submit();

    expect(component.errorMessage).toBe('Invalid OTP');
    expect(component.isSubmitting).toBe(false);
  });

  it('should call requestPasswordReset on resend', () => {
    authService.requestPasswordReset.and.returnValue(of({ email: 'user@example.com', otp: '654321', delivered: true, validitySeconds: 30 }));

    component.resendOtp();

    expect(authService.requestPasswordReset).toHaveBeenCalledWith('user@example.com');
  });

  it('should display demo OTP on resend when not delivered', () => {
    authService.requestPasswordReset.and.returnValue(of({ email: 'user@example.com', otp: '654321', delivered: false, validitySeconds: 30 }));

    component.resendOtp();

    expect(component.infoMessage).toBe('A new OTP has been generated.');
    expect(component.successMessage).toBe('Demo OTP: 654321 (valid for 30 seconds).');
  });

  it('should display error on resend failure', () => {
    authService.requestPasswordReset.and.returnValue(throwError({ message: 'Resend failed' }));

    component.resendOtp();

    expect(component.errorMessage).toBe('Resend failed');
  });

  it('should navigate back when no reset email is pending', () => {
    (authService as any).pendingResetEmail = null;
    const router = TestBed.get(Router);
    const navigateSpy = spyOn(router, 'navigate');

    fixture = TestBed.createComponent(VerifyOtpComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith(['/forgot-password']);
  });
});
