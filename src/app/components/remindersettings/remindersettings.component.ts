import { Component, OnDestroy, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { RecaptchaService } from '../../services/recaptcha.service';
import { ReminderFrequency, ReminderSettingsPayload } from '../../models/reminder.model';

const FREQUENCY_OPTIONS: { value: ReminderFrequency; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Bi-weekly' },
  { value: 'monthly', label: 'Monthly' },
];

@Component({
  selector: 'app-remindersettings',
  templateUrl: './remindersettings.component.html',
  styleUrls: ['./remindersettings.component.css'],
})
export class RemindersettingsComponent implements OnInit, OnDestroy {
  settingsForm: FormGroup;
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';
  widgetId: any = null;
  isPreviewingEmail = false;
  isPreviewingSms = false;
  previewContent = '';
  previewType: 'email' | 'sms' | null = null;

  frequencyOptions = FREQUENCY_OPTIONS;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private recaptchaService: RecaptchaService
  ) {
    this.settingsForm = this.fb.group({
      frequency: ['weekly', [Validators.required]],
      channels: [['email'], [Validators.required, Validators.minLength(1)]],
      quietHoursStart: ['22:00', [Validators.required, Validators.pattern('^([01]\\d|2[0-3]):[0-5]\\d$')]],
      quietHoursEnd: ['07:00', [Validators.required, Validators.pattern('^([01]\\d|2[0-3]):[0-5]\\d$')]],
      emailTemplate: ['', [Validators.required, Validators.minLength(10)]],
      smsTemplate: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(160)]],
      enabled: [true],
    }, {
      validators: [this.quietHoursValidator],
    });
  }

  ngOnInit(): void {
    const user = this.authService.currentUser;
    if (!user) {
      this.errorMessage = 'Please sign in to manage reminder settings.';
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get f() {
    return this.settingsForm.controls;
  }

  get quietHoursMismatch(): boolean {
    const errors = this.settingsForm.errors;
    return !!(errors && errors['quietHoursInvalid']);
  }

  onSubmit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.settingsForm.invalid) {
      this.settingsForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const payload: ReminderSettingsPayload = this.settingsForm.value;

    setTimeout(() => {
      this.isSubmitting = false;
      this.successMessage = 'Reminder settings saved successfully.';
    }, 800);
  }

  previewTemplate(type: 'email' | 'sms'): void {
    this.previewType = type;
    const template = type === 'email' ? this.f.emailTemplate.value : this.f.smsTemplate.value;
    const currentUser = this.authService.currentUser;
    const sampleRecipient = currentUser && currentUser.email ? currentUser.email : 'user@example.com';

    if (!template || template.trim().length === 0) {
      this.errorMessage = `Please enter a ${type} template first.`;
      return;
    }

    let preview = template
      .replace(/\{\{name\}\}/gi, currentUser && currentUser.fullName ? currentUser.fullName : 'User')
      .replace(/\{\{email\}\}/gi, sampleRecipient)
      .replace(/\{\{amount\}\}/gi, '120.50')
      .replace(/\{\{dueDate\}\}/gi, new Date(Date.now() + 86400000 * 3).toLocaleDateString());

    this.previewContent = preview;
  }

  closePreview(): void {
    this.previewContent = '';
    this.previewType = null;
    this.isPreviewingEmail = false;
    this.isPreviewingSms = false;
  }

  resetForm(): void {
    this.settingsForm.reset({
      frequency: 'weekly',
      channels: ['email'],
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
      emailTemplate: '',
      smsTemplate: '',
      enabled: true,
    });
    this.errorMessage = '';
    this.successMessage = '';
  }

  onChannelToggle(channel: string, event: Event): void {
    const checkbox = event.target as HTMLInputElement;
    const current = this.f.channels.value as string[];
    if (checkbox.checked) {
      this.f.channels.setValue([...current, channel]);
    } else {
      this.f.channels.setValue(current.filter((c) => c !== channel));
    }
  }

  private quietHoursValidator(group: AbstractControl): ValidationErrors | null {
    const startCtrl = group.get('quietHoursStart');
    const endCtrl = group.get('quietHoursEnd');
    const start = startCtrl && startCtrl.value;
    const end = endCtrl && endCtrl.value;
    if (start && end && start >= end) {
      return { quietHoursInvalid: true };
    }
    return null;
  }
}
