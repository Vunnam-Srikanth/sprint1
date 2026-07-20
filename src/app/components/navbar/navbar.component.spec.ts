import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';

import { SidebarComponent } from './navbar.component';
import { AuthService } from '../../services/auth.service';
import { PublicUser } from '../../models/user.model';

describe('SidebarComponent', () => {
  let component: SidebarComponent;
  let fixture: ComponentFixture<SidebarComponent>;
  let authService: AuthService;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [SidebarComponent],
      imports: [RouterTestingModule, HttpClientTestingModule],
      providers: [AuthService],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SidebarComponent);
    component = fixture.componentInstance;
    authService = TestBed.get(AuthService) as AuthService;
    spyOnProperty(authService, 'currentUser$', 'get').and.returnValue({
      name: 'Jane Doe',
      email: 'jane@paypilot.local',
    } as PublicUser);
    fixture.detectChanges();
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should build initials from a full name', () => {
    expect(component.initials({ name: 'Jane Doe', email: 'j@x.io' })).toBe('JD');
  });

  it('should return empty string for null user', () => {
    expect(component.initials(null)).toBe('');
  });

  it('should toggle collapsed state', () => {
    expect(component.collapsed).toBe(false);
    component.toggle();
    expect(component.collapsed).toBe(true);
  });

  it('should track nav links by route', () => {
    const link = { label: 'Dashboard', route: '/dashboard', icon: 'dashboard' };
    expect(component.trackByLink(0, link)).toBe('/dashboard');
  });

  it('should have correct nav links', () => {
    expect(component.navLinks.length).toBe(7);
    expect(component.navLinks.map(l => l.route)).toEqual([
      '/dashboard', '/bills', '/invoices', '/payments', '/payments/history', '/reminders', '/profile'
    ]);
  });

  it('should close on escape key', () => {
    component.collapsed = true;
    const event = new KeyboardEvent('keydown', { key: 'Escape' });
    window.dispatchEvent(event);
    expect(component.collapsed).toBe(false);
  });
});
