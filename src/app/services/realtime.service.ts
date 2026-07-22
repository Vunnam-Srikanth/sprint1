import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';

export interface RealtimeEvent {
  type: 'bill_updated' | 'payment_received' | 'notification';
  message: string;
  timestamp: number;
}

@Injectable({
  providedIn: 'root',
})
export class RealtimeService {
  private readonly eventSubject = new Subject<RealtimeEvent>();
  readonly events$ = this.eventSubject.asObservable();

  start(): void {}
  stop(): void {}
}
