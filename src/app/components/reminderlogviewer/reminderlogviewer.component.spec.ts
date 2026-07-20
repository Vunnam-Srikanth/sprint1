import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';

import { ReminderlogviewerComponent } from './reminderlogviewer.component';
import { ReminderLog } from '../../models/reminder.model';

describe('ReminderlogviewerComponent', () => {
  let component: ReminderlogviewerComponent;
  let fixture: ComponentFixture<ReminderlogviewerComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ReminderlogviewerComponent],
      imports: [ReactiveFormsModule, RouterTestingModule],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ReminderlogviewerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize filterForm with empty values', () => {
    const startDateCtrl = component.filterForm.get('startDate');
    const endDateCtrl = component.filterForm.get('endDate');
    const statusCtrl = component.filterForm.get('status');
    expect(startDateCtrl && startDateCtrl.value).toBe('');
    expect(endDateCtrl && endDateCtrl.value).toBe('');
    expect(statusCtrl && statusCtrl.value).toBe('');
  });

  it('should load logs on init', (done) => {
    component.ngOnDestroy();
    fixture = TestBed.createComponent(ReminderlogviewerComponent);
    component = fixture.componentInstance;

    setTimeout(() => {
      expect(component.logs.length).toBeGreaterThan(0);
      expect(component.filteredLogs.length).toBeGreaterThan(0);
      expect(component.successMessage).toContain('Loaded');
      done();
    }, 700);
  });

  it('should filter logs by status', () => {
    component.logs = [
      { id: 1, timestamp: Date.now(), recipient: 'a@test.com', channel: 'email', status: 'delivered', subject: 'Test', message: 'Hello' },
      { id: 2, timestamp: Date.now(), recipient: 'b@test.com', channel: 'sms', status: 'failed', subject: 'Test', message: 'World' },
    ];
    component.filterForm.patchValue({ status: 'failed' });
    component.applyFilters();
    expect(component.filteredLogs.length).toBe(1);
    expect(component.filteredLogs[0].status).toBe('failed');
  });

  it('should filter logs by date range', () => {
    const now = Date.now();
    component.logs = [
      { id: 1, timestamp: now - 86400000 * 3, recipient: 'a@test.com', channel: 'email', status: 'sent', subject: 'Old', message: 'Old message' },
      { id: 2, timestamp: now - 86400000, recipient: 'b@test.com', channel: 'sms', status: 'delivered', subject: 'Recent', message: 'Recent message' },
    ];
    const threeDaysAgo = new Date(now - 86400000 * 2);
    threeDaysAgo.setHours(0, 0, 0, 0);
    component.filterForm.patchValue({ startDate: threeDaysAgo.toISOString().split('T')[0] });
    component.applyFilters();
    expect(component.filteredLogs.length).toBe(1);
    expect(component.filteredLogs[0].id).toBe(2);
  });

  it('should reset filters', () => {
    component.logs = [
      { id: 1, timestamp: Date.now(), recipient: 'a@test.com', channel: 'email', status: 'sent', subject: 'A', message: 'Msg A' },
      { id: 2, timestamp: Date.now(), recipient: 'b@test.com', channel: 'sms', status: 'delivered', subject: 'B', message: 'Msg B' },
    ];
    component.filterForm.patchValue({ status: 'delivered' });
    component.applyFilters();
    expect(component.filteredLogs.length).toBe(1);

    component.resetFilters();
    const statusCtrl = component.filterForm.get('status');
    expect(statusCtrl && statusCtrl.value).toBe('');
    expect(component.filteredLogs.length).toBe(2);
  });

  it('should format timestamps correctly', () => {
    const ts = new Date('2026-07-14T10:30:00').getTime();
    const formatted = component.formatTimestamp(ts);
    expect(formatted).toContain('Jul');
    expect(formatted).toContain('14');
    expect(formatted).toContain('2026');
  });

  it('should return correct status class', () => {
    expect(component.getStatusClass('delivered')).toBe('status-delivered');
    expect(component.getStatusClass('failed')).toBe('status-failed');
    expect(component.getStatusClass('scheduled')).toBe('status-scheduled');
  });

  it('should return correct channel icon', () => {
    expect(component.getChannelIcon('email')).toBe('&#9993;');
    expect(component.getChannelIcon('sms')).toBe('&#9742;');
    expect(component.getChannelIcon('both')).toBe('&#9993;&#9742;');
  });

  it('should track logs by id', () => {
    const logA: ReminderLog = { id: 10, timestamp: Date.now(), recipient: 'a', channel: 'email', status: 'sent', subject: 'A', message: 'Msg' };
    const logB: ReminderLog = { id: 20, timestamp: Date.now(), recipient: 'b', channel: 'sms', status: 'delivered', subject: 'B', message: 'Msg' };
    expect(component.trackByLogId(0, logA)).toBe(10);
    expect(component.trackByLogId(1, logB)).toBe(20);
  });
});
