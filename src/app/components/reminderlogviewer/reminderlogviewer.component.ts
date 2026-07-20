import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Subject } from 'rxjs';
import { catchError, takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';
import { ReminderLog, ReminderStatus, ReminderChannel } from '../../models/reminder.model';

/** Shape returned by the backend reminder-logs endpoint. */
interface BackendReminderLog {
  id: number;
  message: string;
  userId?: number;
  billId?: number;
  logDate?: string;
}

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

  private readonly apiBase = environment.apiBaseUrl;
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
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

  getStatusClass(status?: ReminderStatus): string {
    switch (status) {
      case 'delivered':
        return 'status-delivered';
      case 'failed':
        return 'status-failed';
      case 'scheduled':
        return 'status-scheduled';
      case 'sent':
      default:
        return 'status-sent';
    }
  }

  getChannelIcon(channel?: ReminderChannel): string {
    switch (channel) {
      case 'sms':
        return '&#9742;';
      case 'both':
        return '&#9993;&#9742;';
      case 'email':
      default:
        return '&#9993;';
    }
  }

  loadLogs(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const user = this.authService.currentUser;
    if (!user || user.id == null) {
      this.isLoading = false;
      this.errorMessage = 'Please sign in to view your reminder logs.';
      this.logs = [];
      this.filteredLogs = [];
      return;
    }

    this.http
      .get<BackendReminderLog[]>(`${this.apiBase}/reminder-logs/user/${user.id}`)
      .pipe(
        takeUntil(this.destroy$),
        catchError(() => {
          this.errorMessage = 'Could not load your reminder logs.';
          return [];
        })
      )
      .subscribe((data) => {
        this.logs = (data || []).map((log) => ({
          id: log.id,
          timestamp: log.logDate ? new Date(log.logDate).getTime() : Date.now(),
          message: log.message || '',
          userId: log.userId,
          billId: log.billId,
        }));
        this.applyFilters();
        this.isLoading = false;
        this.successMessage = `Loaded ${this.logs.length} reminder logs.`;
      });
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
}
