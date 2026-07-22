import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { Subject, timer, Subscription } from 'rxjs';
import { takeUntil, tap } from 'rxjs/operators';
import { NotificationService, NotificationData } from '../../services/notification.service';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

@Component({
  selector: 'app-notificationpopup',
  templateUrl: './notificationpopup.component.html',
  styleUrls: ['./notificationpopup.component.css'],
})
export class NotificationpopupComponent implements OnInit, OnChanges, OnDestroy {
  @Input() type: NotificationType = 'info';
  @Input() message = '';
  @Input() duration = 0;
  @Input() visible = false;

  @Output() dismiss = new EventEmitter<void>();
  @Output() action = new EventEmitter<string>();

  private readonly destroy$ = new Subject<void>();
  private remainingMs = 0;
  private pauseTimer = false;
  private timerSubscription: Subscription | null = null;

  constructor(private notificationService: NotificationService) {}

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.handleKeyDown);
    }

    this.notificationService.notifications$.pipe(
      takeUntil(this.destroy$),
    ).subscribe((data: NotificationData) => {
      this.type = data.type;
      this.message = data.message;
      this.duration = data.duration || 5000;
      this.remainingMs = this.duration;
      this.pauseTimer = false;
      this.visible = true;
      this.restartAutoDismiss();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.visible && this.visible) {
      this.remainingMs = this.duration;
      this.pauseTimer = false;
      this.restartAutoDismiss();
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.handleKeyDown);
    }
    this.cleanupTimer();
    this.destroy$.next();
    this.destroy$.complete();
  }

  get ariaLive(): string {
    switch (this.type) {
      case 'error':
        return 'assertive';
      case 'warning':
        return 'polite';
      default:
        return 'polite';
    }
  }

  get notificationIcon(): string {
    switch (this.type) {
      case 'success':
        return '✓';
      case 'error':
        return '✕';
      case 'warning':
        return '⚠';
      default:
        return 'ℹ';
    }
  }

  onClose(): void {
    this.visible = false;
    this.cleanupTimer();
    this.dismiss.emit();
  }

  onAction(): void {
    this.action.emit(this.type);
  }

  private cleanupTimer(): void {
    if (this.timerSubscription) {
      this.timerSubscription.unsubscribe();
      this.timerSubscription = null;
    }
  }

  private restartAutoDismiss(): void {
    this.cleanupTimer();
    if (this.duration <= 0) {
      return;
    }

    this.timerSubscription = timer(100, 100)
      .pipe(
        takeUntil(this.destroy$),
        tap((count) => {
          if (!this.pauseTimer) {
            this.remainingMs = Math.max(0, this.duration - count * 100);
          }
          if (this.remainingMs <= 0) {
            this.visible = false;
            this.cleanupTimer();
          }
        }),
      )
      .subscribe();
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.visible) {
      this.onClose();
    }
  }
}
