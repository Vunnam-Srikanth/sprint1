import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';

import { SignupComponent } from './signup.component';

describe('SignupComponent', () => {
  let component: SignupComponent;
  let fixture: ComponentFixture<SignupComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [SignupComponent],
      imports: [ReactiveFormsModule, RouterTestingModule, HttpClientTestingModule],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SignupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize signupForm with required validators', () => {
    expect(component.f['fullName'].validator !== null).toBe(true);
    expect(component.f['username'].validator !== null).toBe(true);
    expect(component.f['email'].validator !== null).toBe(true);
    expect(component.f['mobile'].validator !== null).toBe(true);
    expect(component.f['address'].validator !== null).toBe(true);
    expect(component.f['password'].validator !== null).toBe(true);
    expect(component.f['confirmPassword'].validator !== null).toBe(true);
  });

  it('should start with termsAccepted = false', () => {
    expect(component.termsAccepted).toBe(false);
  });

  it('should not submit if terms are not accepted', () => {
    component.signupForm.patchValue({
      fullName: 'Test User',
      username: 'testuser',
      email: 'test@example.com',
      mobile: '9876543210',
      address: '123 Main St',
      password: 'password123',
      confirmPassword: 'password123',
    });
    component.termsAccepted = false;
    component.isSubmitting = false;
    component.onSubmit();
    expect(component.errorMessage).toBe('You must accept the terms and conditions to continue.');
    expect(component.isSubmitting).toBe(false);
  });

  it('should mark form invalid when required fields are empty', () => {
    component.signupForm.patchValue({});
    component.signupForm.markAllAsTouched();
    expect(component.signupForm.invalid).toBe(true);
  });

  it('should detect password mismatch', () => {
    component.signupForm.patchValue({ password: 'password123', confirmPassword: 'different' });
    component.signupForm.markAllAsTouched();
    expect(component.passwordMismatch).toBe(true);
  });

  it('should detect matching passwords', () => {
    component.signupForm.patchValue({ password: 'password123', confirmPassword: 'password123' });
    expect(component.passwordMismatch).toBe(false);
  });

  it('should navigate to login on goToLogin', () => {
    const routerSpy = { navigate: jasmine.createSpy('navigate') };
    (component as any).router = routerSpy;
    component.goToLogin();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('should update termsAccepted on change', () => {
    expect(component.termsAccepted).toBe(false);
    component.onTermsChange(({ target: { checked: true } } as unknown) as Event);
    expect(component.termsAccepted).toBe(true);
  });

  it('should have isFormValid depend on termsAccepted', () => {
    component.signupForm.patchValue({
      fullName: 'Test',
      username: 'testuser',
      email: 'test@example.com',
      mobile: '9876543210',
      address: '123 Main St',
      password: 'password123',
      confirmPassword: 'password123',
    });
    component.signupForm.markAllAsTouched();
    component.termsAccepted = false;
    expect(component.isFormValid).toBe(false);

    component.termsAccepted = true;
    expect(component.isFormValid).toBe(true);
  });

  it('should accept valid mobile number format', () => {
    component.signupForm.patchValue({ mobile: '9876543210' });
    const mobileCtrl1 = component.signupForm.get('mobile');
    if (mobileCtrl1) { mobileCtrl1.markAsTouched(); }
    expect(component.f['mobile'].valid).toBe(true);
  });

  it('should reject invalid mobile number format', () => {
    component.signupForm.patchValue({ mobile: '1234567890' });
    const mobileCtrl2 = component.signupForm.get('mobile');
    if (mobileCtrl2) { mobileCtrl2.markAsTouched(); }
    expect(component.f['mobile'].valid).toBe(false);
  });
});
