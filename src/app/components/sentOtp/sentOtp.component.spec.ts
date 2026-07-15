import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';

import { SentOtpComponent } from './sentOtp.component';

describe('SentOtpComponent', () => {
  let component: SentOtpComponent;
  let fixture: ComponentFixture<SentOtpComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [SentOtpComponent],
      imports: [ReactiveFormsModule, RouterTestingModule, HttpClientTestingModule],
    }).compileComponents();
  }));

  beforeEach(() => {
    localStorage.setItem('paypilot_reset_email', 'user@example.com');
    fixture = TestBed.createComponent(SentOtpComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.removeItem('paypilot_reset_email');
    localStorage.removeItem('paypilot_password_reset');
    component.ngOnDestroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should navigate to forgot-password if no pending email', () => {
    localStorage.removeItem('paypilot_reset_email');
    const routerSpy = { navigate: jasmine.createSpy('navigate') };
    component.ngOnDestroy();
    fixture = TestBed.createComponent(SentOtpComponent);
    component = fixture.componentInstance;
    (component as any).router = routerSpy;
    component.ngOnInit();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/forgot-password']);
  });

  it('should initialize otpForm with required validators', () => {
    expect(component.f['otp'].value).toBe('');
    expect(component.f['otp'].valid).toBe(false);
    expect(component.f['otp'].errors).toEqual(jasmine.objectContaining({ required: jasmine.any(Boolean) }));
  });

  it('should start countdown on init', () => {
    expect(component.secondsLeft).toBeGreaterThan(0);
  });

  it('should stop countdown on destroy', () => {
    component.ngOnDestroy();
    expect((component as any).timerId).toBeNull();
  });

  it('should mark form invalid when OTP is empty', () => {
    component.otpForm.patchValue({ otp: '' });
    component.otpForm.markAllAsTouched();
    expect(component.otpForm.invalid).toBe(true);
  });

  it('should accept valid 6-digit OTP', () => {
    component.otpForm.patchValue({ otp: '123456' });
    component.otpForm.markAllAsTouched();
    expect(component.otpForm.valid).toBe(true);
  });

  it('should reject invalid OTP format', () => {
    component.otpForm.patchValue({ otp: 'abc' });
    component.otpForm.markAllAsTouched();
    expect(component.otpForm.invalid).toBe(true);
  });

  it('should track expiry based on secondsLeft', () => {
    expect(component.expired).toBe(false);
    component.secondsLeft = 0;
    expect(component.expired).toBe(true);
  });
});
