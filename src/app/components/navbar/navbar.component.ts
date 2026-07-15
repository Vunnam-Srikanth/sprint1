import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { PublicUser } from '../../models/user.model';

interface NavLink {
  label: string;
  route: string;
  icon?: string;
}

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css'],
})
export class NavbarComponent implements OnInit, OnDestroy {
  readonly currentUser$: Observable<PublicUser | null>;

  private readonly destroy$ = new Subject<void>();
  menuOpen = false;

  readonly navLinks: NavLink[] = [
    { label: 'Dashboard', route: '/dashboard', icon: 'dashboard' },
    { label: 'Add Bill', route: '/bills/add', icon: 'add' },
    { label: 'Payments', route: '/payments', icon: 'payments' },
    { label: 'Scheduled', route: '/payments/scheduled', icon: 'scheduled' },
    { label: 'History', route: '/payments/history', icon: 'history' },
    { label: 'Reminders', route: '/reminders', icon: 'reminders' },
    { label: 'Profile', route: '/profile', icon: 'profile' },
  ];

  constructor(private authService: AuthService, private router: Router) {
    this.currentUser$ = this.authService.currentUser$;
  }

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.handleKeyDown);
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.handleKeyDown);
    }
    this.destroy$.next();
    this.destroy$.complete();
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu(): void {
    this.menuOpen = false;
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  trackByLink(_index: number, link: NavLink): string {
    return link.route;
  }

  initials(user: PublicUser | null): string {
    if (!user) {
      return '';
    }
    const source = (user.fullName || user.username || '').trim();
    if (!source) {
      return '';
    }
    return source
      .split(/\s+/)
      .map((part) => part.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('');
  }

  isActive(route: string): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    return window.location.pathname === route;
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.menuOpen) {
      this.menuOpen = false;
    }
  };
}
