import { Injectable } from '@angular/core';
import { Observable, ReplaySubject, Subject } from 'rxjs';

import { AuthService } from './auth.service';

export interface NotificationData {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
  userId?: string;
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly notificationSubject = new Subject<NotificationData>();
  readonly notifications$: Observable<NotificationData> = this.notificationSubject.asObservable();

  private readonly storeSubject = new ReplaySubject<NotificationData[]>(1);
  readonly store$: Observable<NotificationData[]> = this.storeSubject.asObservable();

  private notifications: NotificationData[] = [];
  private currentUserId: string | null = null;

  constructor(private authService: AuthService) {
    this.authService.currentUser$.subscribe((user) => {
      const newUserId = user ? user.email : null;
      if (this.currentUserId !== null) {
        this.persist();
      }
      if (this.currentUserId !== null && this.currentUserId !== newUserId) {
        this.notifications = [];
        this.storeSubject.next([]);
      }
      if (newUserId !== null) {
        this.loadForUser(newUserId);
      } else {
        this.notifications = [];
        this.storeSubject.next([]);
      }
      this.currentUserId = newUserId;
    });
  }

  notify(data: NotificationData): void {
    const item = {
      ...data,
      userId: this.currentUserId,
    };
    this.notifications = [item, ...this.notifications].slice(0, 50);
    this.persist();
    this.storeSubject.next([...this.notifications]);
    this.notificationSubject.next(item);
  }

  success(message: string, duration = 5000): void {
    this.notify({ type: 'success', message, duration });
  }

  error(message: string, duration = 5000): void {
    this.notify({ type: 'error', message, duration });
  }

  warning(message: string, duration = 5000): void {
    this.notify({ type: 'warning', message, duration });
  }

  info(message: string, duration = 5000): void {
    this.notify({ type: 'info', message, duration });
  }

  getAll(): NotificationData[] {
    return [...this.notifications];
  }

  removeByMessage(message: string): void {
    this.notifications = this.notifications.filter(n => n.message !== message);
    this.persist();
    this.storeSubject.next([...this.notifications]);
  }

  clearAll(): void {
    this.notifications = [];
    this.persist();
    this.storeSubject.next([]);
  }

  private persist(): void {
    if (this.currentUserId == null) {
      return;
    }
    const key = this.storageKey(this.currentUserId);
    localStorage.setItem(key, JSON.stringify(this.notifications));
  }

  private loadForUser(userId: string): void {
    const key = this.storageKey(userId);
    try {
      const raw = localStorage.getItem(key);
      this.notifications = raw ? (JSON.parse(raw) as NotificationData[]) : [];
    } catch {
      this.notifications = [];
    }
    this.storeSubject.next([...this.notifications]);
  }

  private storageKey(userId: string): string {
    return `paypilot_notifications_${userId}`;
  }
}
