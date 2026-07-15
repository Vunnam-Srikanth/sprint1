import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { Observable, Subject, timer } from 'rxjs';
import { takeUntil, tap } from 'rxjs/operators';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

@Component({
  selector: 'app-notificationpopup',
  templateUrl: './notificationpopup.component.html',
  styleUrls: ['./notificationpopup.component.css'],
})
export class NotificationpopupComponent implements OnInit, OnChanges, OnDestroy {
  @Input() type: NotificationType = 'info';
  @Input() message: string = '';
  @Input() duration = 5000;
  @Input() visible = false;

  @Output() close = new EventEmitter<void>();
  @Output() action = new EventEmitter<string>();

  private readonly destroy$ = new Subject<void>();
  private remainingMs = 0;
  private pauseTimer = false;

  constructor() {}

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.handleKeyDown);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.visible && this.visible) {
      this.remainingMs = this.duration;
      this.pauseTimer = false;
      this.startAutoDismiss();
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.handleKeyDown);
    }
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
    this.close.emit();
  }

  onAction(): void {
    this.action.emit(this.type);
  }

  private startAutoDismiss(): void {
    if (this.duration <= 0) {
      return;
    }

    timer(100, 100)
      .pipe(
        takeUntil(this.destroy$),
        tap((count) => {
          if (!this.pauseTimer) {
            this.remainingMs = Math.max(0, this.duration - count * 100);
          }
          if (this.remainingMs <= 0) {
            this.close.emit();
          }
        }),
      )
      .subscribe();
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.visible) {
      this.close.emit();
    }
  };
}
