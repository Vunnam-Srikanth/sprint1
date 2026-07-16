export type ReminderChannel = 'email' | 'sms' | 'both';
export type ReminderStatus = 'sent' | 'delivered' | 'failed' | 'scheduled';
export type ReminderFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly';

export interface ReminderLog {
  id: number;
  /** Epoch millis derived from the backend logDate. */
  timestamp: number;
  recipient?: string;
  channel?: ReminderChannel;
  status?: ReminderStatus;
  message: string;
  subject?: string;
  userId?: number;
  billId?: number;
}

export interface ReminderSettings {
  id?: number;
  frequency: ReminderFrequency;
  channels: ReminderChannel[];
  quietHoursStart: string;
  quietHoursEnd: string;
  emailTemplate: string;
  smsTemplate: string;
  enabled: boolean;
}

export interface ReminderSettingsPayload {
  frequency: ReminderFrequency;
  channels: ReminderChannel[];
  quietHoursStart: string;
  quietHoursEnd: string;
  emailTemplate: string;
  smsTemplate: string;
  enabled: boolean;
}
