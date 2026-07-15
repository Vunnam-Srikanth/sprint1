import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';

import { RemindersettingsComponent } from './remindersettings.component';

describe('RemindersettingsComponent', () => {
  let component: RemindersettingsComponent;
  let fixture: ComponentFixture<RemindersettingsComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [RemindersettingsComponent],
      imports: [ReactiveFormsModule, RouterTestingModule],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RemindersettingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize settingsForm with defaults', () => {
    expect(component.f['frequency'].value).toBe('weekly');
    expect(component.f['channels'].value).toEqual(['email']);
    expect(component.f['quietHoursStart'].value).toBe('22:00');
    expect(component.f['quietHoursEnd'].value).toBe('07:00');
    expect(component.f['enabled'].value).toBe(true);
  });

  it('should detect invalid quiet hours when start >= end', () => {
    component.settingsForm.patchValue({ quietHoursStart: '08:00', quietHoursEnd: '07:00' });
    expect(component.quietHoursMismatch).toBe(true);
  });

  it('should accept valid quiet hours', () => {
    component.settingsForm.patchValue({ quietHoursStart: '22:00', quietHoursEnd: '07:00' });
    expect(component.quietHoursMismatch).toBe(false);
  });

  it('should mark form as invalid when required fields are empty', () => {
    component.settingsForm.patchValue({ frequency: '', channels: [], emailTemplate: '', smsTemplate: '' });
    expect(component.settingsForm.invalid).toBe(true);
  });

  it('should reset form to defaults', () => {
    component.settingsForm.patchValue({ frequency: 'monthly', channels: ['sms'] });
    component.errorMessage = 'Some error';
    component.successMessage = 'Some success';

    component.resetForm();

    expect(component.f['frequency'].value).toBe('weekly');
    expect(component.f['channels'].value).toEqual(['email']);
    expect(component.errorMessage).toBe('');
    expect(component.successMessage).toBe('');
  });

  it('should submit and show success message', () => {
    component.settingsForm.patchValue({
      frequency: 'daily',
      channels: ['email'],
      emailTemplate: 'Hello {{name}}, your bill is due.',
      smsTemplate: 'Hi {{name}}',
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
    });

    component.onSubmit();

    expect(component.isSubmitting).toBe(true);
    setTimeout(() => {
      expect(component.isSubmitting).toBe(false);
      expect(component.successMessage).toBe('Reminder settings saved successfully.');
    }, 900);
  });

  it('should set preview content', () => {
    component.settingsForm.patchValue({ emailTemplate: 'Hello {{name}}' });
    component.previewTemplate('email');
    expect(component.previewType).toBe('email');
    expect(component.previewContent.length).toBeGreaterThan(0);
  });

  it('should show error when previewing empty template', () => {
    component.settingsForm.patchValue({ smsTemplate: '' });
    component.errorMessage = '';
    component.previewTemplate('sms');
    expect(component.errorMessage).toContain('template');
  });

  it('should close preview', () => {
    component.previewContent = 'test';
    component.previewType = 'email';
    component.closePreview();
    expect(component.previewContent).toBe('');
    expect(component.previewType).toBeNull();
  });
});
