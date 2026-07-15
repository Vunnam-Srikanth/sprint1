import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { throwError, of } from 'rxjs';

import { RegisterComponent } from './register.component';
import { AuthService } from '../../services/auth.service';
import { RecaptchaService } from '../../services/recaptcha.service';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let authService: jasmine.SpyObj<AuthService>;
  let recaptchaService: jasmine.SpyObj<RecaptchaService>;

  beforeEach(async(() => {
    const authSpy = jasmine.createSpyObj('AuthService', ['register']);
    const recaptchaSpy = jasmine.createSpyObj('RecaptchaService', ['render', 'getToken', 'reset']);

    TestBed.configureTestingModule({
      declarations: [RegisterComponent],
      imports: [ReactiveFormsModule, RouterTestingModule, HttpClientTestingModule],
      providers: [
        { provide: AuthService, useValue: authSpy },
        { provide: RecaptchaService, useValue: recaptchaSpy },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    authService = TestBed.get(AuthService) as jasmine.SpyObj<AuthService>;
    recaptchaService = TestBed.get(RecaptchaService) as jasmine.SpyObj<RecaptchaService>;

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.removeItem('paypilot_users');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should build an invalid form by default', () => {
    expect(component.registerForm.valid).toBe(false);
  });

  it('should require full name', () => {
    const fullName = component.registerForm.get('fullName');
    fullName.setValue('');
    expect(fullName.valid).toBe(false);
    fullName.setValue('John Doe');
    expect(fullName.valid).toBe(true);
  });

  it('should require a valid email', () => {
    const email = component.registerForm.get('email');
    email.setValue('not-an-email');
    expect(email.valid).toBe(false);
    email.setValue('user@example.com');
    expect(email.valid).toBe(true);
  });

  it('should validate mobile number pattern', () => {
    const mobile = component.registerForm.get('mobile');
    mobile.setValue('1234567890');
    expect(mobile.valid).toBe(false);
    mobile.setValue('9876543210');
    expect(mobile.valid).toBe(true);
  });

  it('should detect password mismatch', () => {
    component.registerForm.get('password').setValue('password123');
    component.registerForm.get('confirmPassword').setValue('different');
    expect(component.passwordMismatch).toBe(true);
  });

  it('should mark fields as touched when submitting invalid form', () => {
    component.register();
    expect(component.registerForm.get('fullName').touched).toBe(true);
  });

  it('should call authService.register with valid data', () => {
    authService.register.and.returnValue(of({ success: true, user: {} as any }));

    component.registerForm.get('fullName').setValue('John Doe');
    component.registerForm.get('username').setValue('johndoe');
    component.registerForm.get('email').setValue('john@example.com');
    component.registerForm.get('mobile').setValue('9876543210');
    component.registerForm.get('address').setValue('123 Main St');
    component.registerForm.get('password').setValue('password123');
    component.registerForm.get('confirmPassword').setValue('password123');

    component.register();

    expect(authService.register).toHaveBeenCalled();
    expect(component.isSubmitting).toBe(true);
  });

  it('should display success message after registration', (done) => {
    authService.register.and.returnValue(of({ success: true, user: {} as any }));

    component.registerForm.get('fullName').setValue('John Doe');
    component.registerForm.get('username').setValue('johndoe');
    component.registerForm.get('email').setValue('john@example.com');
    component.registerForm.get('mobile').setValue('9876543210');
    component.registerForm.get('address').setValue('123 Main St');
    component.registerForm.get('password').setValue('password123');
    component.registerForm.get('confirmPassword').setValue('password123');

    component.register();

    expect(component.successMessage).toBe('Registration successful! Redirecting to login...');
    done();
  });

  it('should display error message on registration failure', () => {
    authService.register.and.returnValue(throwError({ message: 'Registration failed' }));

    component.registerForm.get('fullName').setValue('John Doe');
    component.registerForm.get('username').setValue('johndoe');
    component.registerForm.get('email').setValue('john@example.com');
    component.registerForm.get('mobile').setValue('9876543210');
    component.registerForm.get('address').setValue('123 Main St');
    component.registerForm.get('password').setValue('password123');
    component.registerForm.get('confirmPassword').setValue('password123');

    component.register();

    expect(component.errorMessage).toBe('Registration failed');
    expect(component.isSubmitting).toBe(false);
  });

  it('should not submit when passwords do not match', () => {
    component.registerForm.get('fullName').setValue('John Doe');
    component.registerForm.get('username').setValue('johndoe');
    component.registerForm.get('email').setValue('john@example.com');
    component.registerForm.get('mobile').setValue('9876543210');
    component.registerForm.get('address').setValue('123 Main St');
    component.registerForm.get('password').setValue('password123');
    component.registerForm.get('confirmPassword').setValue('different');

    component.register();
    expect(authService.register).not.toHaveBeenCalled();
  });
});
