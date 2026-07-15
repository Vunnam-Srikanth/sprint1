import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';

import { NavbarComponent } from './navbar.component';
import { AuthService } from '../../services/auth.service';
import { PublicUser } from '../../models/user.model';

describe('NavbarComponent', () => {
  let component: NavbarComponent;
  let fixture: ComponentFixture<NavbarComponent>;
  let authService: AuthService;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [NavbarComponent],
      imports: [RouterTestingModule, HttpClientTestingModule],
      providers: [AuthService],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(NavbarComponent);
    component = fixture.componentInstance;
    authService = TestBed.get(AuthService) as AuthService;
    spyOnProperty(authService, 'currentUser$', 'get').and.returnValue({
      username: 'jdoe',
      fullName: 'Jane Doe',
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
    expect(component.initials({ username: 'jdoe', fullName: 'Jane Doe', email: 'j@x.io' })).toBe('JD');
  });

  it('should return empty string for null user', () => {
    expect(component.initials(null)).toBe('');
  });

  it('should toggle menu state', () => {
    expect(component.menuOpen).toBe(false);
    component.toggleMenu();
    expect(component.menuOpen).toBe(true);
    component.toggleMenu();
    expect(component.menuOpen).toBe(false);
  });

  it('should close menu', () => {
    component.menuOpen = true;
    component.closeMenu();
    expect(component.menuOpen).toBe(false);
  });

  it('should track nav links by route', () => {
    const link = { label: 'Dashboard', route: '/dashboard' };
    expect(component.trackByLink(0, link)).toBe('/dashboard');
  });

  it('should have correct nav links', () => {
    expect(component.navLinks.length).toBe(3);
    expect(component.navLinks.map(l => l.route)).toEqual(['/dashboard', '/bills/add', '/profile']);
  });

  it('should close menu on escape key', () => {
    component.menuOpen = true;
    const event = new KeyboardEvent('keydown', { key: 'Escape' });
    window.dispatchEvent(event);
    expect(component.menuOpen).toBe(false);
  });

  it('should not close menu on non-escape key', () => {
    component.menuOpen = true;
    const event = new KeyboardEvent('keydown', { key: 'Enter' });
    window.dispatchEvent(event);
    expect(component.menuOpen).toBe(true);
  });
});
