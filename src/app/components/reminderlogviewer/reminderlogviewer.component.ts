import { Component, OnDestroy, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { ReminderChannel, ReminderLog, ReminderStatus } from '../../models/reminder.model';

const MOCK_LOGS: ReminderLog[] = [
  { id: 1, timestamp: Date.now() - 86400000 * 2, recipient: 'john@example.com', channel: 'email', status: 'delivered', subject: 'Bill Payment Reminder', message: 'Your electricity bill of $120.50 is due on 2026-07-20.' },
  { id: 2, timestamp: Date.now() - 86400000, recipient: '+15551234567', channel: 'sms', status: 'delivered', subject: 'Bill Payment Reminder', message: 'Your water bill of $45.00 is due tomorrow.' },
  { id: 3, timestamp: Date.now() - 43200000, recipient: 'jane@example.com', channel: 'email', status: 'sent', subject: 'Payment Confirmation', message: 'Your payment of $250.00 has been processed successfully.' },
  { id: 4, timestamp: Date.now() - 3600000, recipient: '+15559876543', channel: 'sms', status: 'failed', subject: 'Payment Overdue', message: 'Your internet bill is overdue. Please pay immediately.' },
  { id: 5, timestamp: Date.now() - 1800000, recipient: 'admin@paypilot.local', channel: 'both', status: 'delivered', subject: 'Weekly Summary', message: 'Your weekly payment summary is ready. 3 bills paid, 1 pending.' },
  { id: 6, timestamp: Date.now() - 900000, recipient: 'user@example.com', channel: 'email', status: 'scheduled', subject: 'Upcoming Payment', message: 'Your phone bill of $65.00 is scheduled for payment on 2026-07-18.' },
];

@Component({
  selector: 'app-reminderlogviewer',
  templateUrl: './reminderlogviewer.component.html',
  styleUrls: ['./reminderlogviewer.component.css'],
})
export class ReminderlogviewerComponent implements OnInit, OnDestroy {
  logs: ReminderLog[] = [];
  filteredLogs: ReminderLog[] = [];
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  isFiltering = false;

  filterForm: FormGroup;

  statusOptions: ReminderStatus[] = ['sent', 'delivered', 'failed', 'scheduled'];

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private authService: AuthService
  ) {
    this.filterForm = this.fb.group({
      startDate: [''],
      endDate: [''],
      status: [''],
    });
  }

  ngOnInit(): void {
    this.loadLogs();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get f() {
    return this.filterForm.controls;
  }

  trackByLogId(_index: number, log: ReminderLog): number {
    return log.id;
  }

  loadLogs(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    setTimeout(() => {
      this.logs = [...MOCK_LOGS];
      this.applyFilters();
      this.isLoading = false;
      this.successMessage = `Loaded ${this.logs.length} reminder logs.`;
    }, 600);
  }

  applyFilters(): void {
    this.isFiltering = true;
    const { startDate, endDate, status } = this.filterForm.value;

    this.filteredLogs = this.logs.filter((log) => {
      const logDate = new Date(log.timestamp);
      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;

      if (start && logDate < start) {
        return false;
      }
      if (end) {
        const endOfDay = new Date(end);
        endOfDay.setHours(23, 59, 59, 999);
        if (logDate > endOfDay) {
          return false;
        }
      }
      if (status && log.status !== status) {
        return false;
      }
      return true;
    });

    this.isFiltering = false;
  }

  resetFilters(): void {
    this.filterForm.reset();
    this.applyFilters();
  }

  formatTimestamp(timestamp: number): string {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  getStatusClass(status: ReminderStatus): string {
    switch (status) {
      case 'delivered':
        return 'status-delivered';
      case 'sent':
        return 'status-sent';
      case 'failed':
        return 'status-failed';
      case 'scheduled':
        return 'status-scheduled';
      default:
        return '';
    }
  }

  getChannelIcon(channel: ReminderChannel): string {
    switch (channel) {
      case 'email':
        return '&#9993;';
      case 'sms':
        return '&#9742;';
      case 'both':
        return '&#9993;&#9742;';
      default:
        return '';
    }
  }
}
