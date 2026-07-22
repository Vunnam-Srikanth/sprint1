import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter, takeUntil } from 'rxjs/operators';
import { interval, Subject } from 'rxjs';

import { NotificationData, NotificationService } from './services/notification.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'PayPilot';
  showChrome = true;
  sidebarCollapsed = false;
  currentTime = new Date();
  showNotifications = false;
  notifications: NotificationData[] = [];
  unreadCount = 0;

  private readonly destroy$ = new Subject<void>();
  private readonly chromeLess = [
    '/landing',
    '/login',
    '/register',
    '/signup',
    '/forgot-password',
    '/reset-password',
    '/verify-otp',
    '/sent-otp',
  ];

  constructor(private router: Router, private notificationService: NotificationService) {
    this.updateChrome(this.router.url);
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe((e: NavigationEnd) => this.updateChrome(e.urlAfterRedirects));
  }

  ngOnInit(): void {
    this.notifications = this.notificationService.getAll();
    this.unreadCount = this.notifications.length;

    this.notificationService.store$
      .pipe(takeUntil(this.destroy$))
      .subscribe((items) => {
        this.notifications = items;
        this.unreadCount = items.length;
      });

    this.notificationService.notifications$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.notifications = this.notificationService.getAll();
        this.unreadCount = this.notifications.length;
      });

    this.notificationService.info('Welcome to PayPilot Dashboard');
    this.notificationService.success('Your account is active');

    interval(1000).subscribe(() => {
      this.currentTime = new Date();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  toggleNotifications(): void {
    this.showNotifications = !this.showNotifications;
  }

  closeNotifications(): void {
    this.showNotifications = false;
  }

  onNotificationClose(): void {
    this.showNotifications = false;
  }

  clearAllNotifications(): void {
    this.notificationService.clearAll();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (this.showNotifications) {
      const target = event.target as HTMLElement;
      if (!target.closest('.topbar__notifications') && !target.closest('.topbar__icon-btn')) {
        this.showNotifications = false;
      }
    }
  }

  private updateChrome(url: string): void {
    const path = url.split('?')[0].split('#')[0];
    this.showChrome = !this.chromeLess.some(
      (p) => path === p || path.startsWith(p + '/'),
    );
  }
}
