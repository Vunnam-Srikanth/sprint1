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
    expect(component.f['name'].validator !== null).toBe(true);
    expect(component.f['email'].validator !== null).toBe(true);
    expect(component.f['panCardNumber'].validator !== null).toBe(true);
    expect(component.f['bankAccountNumber'].validator !== null).toBe(true);
    expect(component.f['ifscCode'].validator !== null).toBe(true);
    expect(component.f['bankingPartner'].validator !== null).toBe(true);
    expect(component.f['password'].validator !== null).toBe(true);
    expect(component.f['confirmPassword'].validator !== null).toBe(true);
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

  it('should have isFormValid true when form is valid', () => {
    component.signupForm.patchValue({
      name: 'Test',
      email: 'test@example.com',
      panCardNumber: 'ABCDE1234F',
      bankAccountNumber: '1234567890',
      ifscCode: 'SBIN0001234',
      bankingPartner: 'State Bank of India',
      password: 'password123',
      confirmPassword: 'password123',
    });
    component.signupForm.markAllAsTouched();
    expect(component.isFormValid).toBe(true);
  });

  it('should accept valid bank account number format', () => {
    component.signupForm.patchValue({ bankAccountNumber: '9876543210' });
    const bankAccountNumberCtrl = component.signupForm.get('bankAccountNumber');
    if (bankAccountNumberCtrl) { bankAccountNumberCtrl.markAsTouched(); }
    expect(component.f['bankAccountNumber'].valid).toBe(true);
  });

  it('should reject invalid bank account number format', () => {
    component.signupForm.patchValue({ bankAccountNumber: '1234567890' });
    const bankAccountNumberCtrl = component.signupForm.get('bankAccountNumber');
    if (bankAccountNumberCtrl) { bankAccountNumberCtrl.markAsTouched(); }
    expect(component.f['bankAccountNumber'].valid).toBe(false);
  });
});
