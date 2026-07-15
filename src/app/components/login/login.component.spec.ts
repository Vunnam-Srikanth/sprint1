import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { LoginComponent } from './login.component';
import { AuthService } from '../../services/auth.service';
import { RecaptchaService } from '../../services/recaptcha.service';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authService: jasmine.SpyObj<AuthService>;
  let recaptchaService: jasmine.SpyObj<RecaptchaService>;

  beforeEach(async(() => {
    const authSpy = jasmine.createSpyObj('AuthService', ['login', 'isAuthenticated']);
    const recaptchaSpy = jasmine.createSpyObj('RecaptchaService', ['render', 'getToken', 'reset']);

    TestBed.configureTestingModule({
      declarations: [LoginComponent],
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

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.removeItem('paypilot_session');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should build an invalid form by default', () => {
    expect(component.loginForm.valid).toBe(false);
    expect(component.loginForm.get('username').value).toBe('');
    expect(component.loginForm.get('password').value).toBe('');
  });

  it('should mark fields as invalid when empty and form is submitted', () => {
    component.onSubmit();
    expect(component.loginForm.get('username').touched).toBe(true);
    expect(component.loginForm.get('password').touched).toBe(true);
    expect(component.errorMessage).toContain('valid username and password');
  });

  it('should mark fields as invalid when values are too short', () => {
    component.loginForm.get('username').setValue('ab');
    component.loginForm.get('password').setValue('123');
    component.onSubmit();
    expect(component.errorMessage).toContain('valid username and password');
  });

  it('should call authService.login with valid credentials', () => {
    authService.login.and.returnValue(of({ username: 'test', fullName: 'Test', email: 'test@example.com' } as any));

    component.loginForm.get('username').setValue('testuser');
    component.loginForm.get('password').setValue('password123');
    component.onSubmit();

    expect(authService.login).toHaveBeenCalledWith('testuser', 'password123', undefined);
  });

  it('should display error message on login failure', () => {
    authService.login.and.returnValue(throwError({ message: 'Invalid credentials' }));

    component.loginForm.get('username').setValue('testuser');
    component.loginForm.get('password').setValue('wrongpass');
    component.onSubmit();

    expect(component.errorMessage).toBe('Invalid credentials');
    expect(component.isSubmitting).toBe(false);
  });

  it('should reset recaptcha on error', () => {
    component.widgetId = 1;
    authService.login.and.returnValue(throwError({ message: 'Invalid credentials' }));

    component.loginForm.get('username').setValue('testuser');
    component.loginForm.get('password').setValue('wrongpass');
    component.onSubmit();

    expect(recaptchaService.reset).toHaveBeenCalledWith(1);
  });

  it('should navigate to register', () => {
    const router = TestBed.get(Router);
    const navigateSpy = spyOn(router, 'navigate');

    component.goToRegister();
    expect(navigateSpy).toHaveBeenCalledWith(['/register']);
  });

  it('should navigate to forgot password', () => {
    const router = TestBed.get(Router);
    const navigateSpy = spyOn(router, 'navigate');

    component.goToForgotPassword();
    expect(navigateSpy).toHaveBeenCalledWith(['/forgot-password']);
  });

  it('should not submit when form is invalid', () => {
    component.loginForm.get('username').setValue('');
    component.loginForm.get('password').setValue('');
    component.onSubmit();
    expect(authService.login).not.toHaveBeenCalled();
  });
});
