import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { NotificationpopupComponent, NotificationType } from './notificationpopup.component';

describe('NotificationpopupComponent', () => {
  let component: NotificationpopupComponent;
  let fixture: ComponentFixture<NotificationpopupComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [NotificationpopupComponent],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(NotificationpopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not render when not visible', () => {
    component.visible = false;
    fixture.detectChanges();
    const notification = fixture.debugElement.query(By.css('.notification'));
    expect(notification).toBeFalsy();
  });

  it('should render when visible', () => {
    component.visible = true;
    component.message = 'Test message';
    component.type = 'success';
    fixture.detectChanges();
    const notification = fixture.debugElement.query(By.css('.notification'));
    expect(notification).toBeTruthy();
  });

  it('should apply success class', () => {
    component.visible = true;
    component.type = 'success';
    fixture.detectChanges();
    const notification = fixture.debugElement.query(By.css('.notification'));
    expect(notification.classes['notification-success']).toBe(true);
  });

  it('should apply error class', () => {
    component.visible = true;
    component.type = 'error';
    fixture.detectChanges();
    const notification = fixture.debugElement.query(By.css('.notification'));
    expect(notification.classes['notification-error']).toBe(true);
  });

  it('should emit close event on close button click', () => {
    component.visible = true;
    fixture.detectChanges();
    spyOn(component.close, 'emit');
    const closeBtn = fixture.debugElement.query(By.css('.notification-close'));
    closeBtn.triggerEventHandler('click', null);
    expect(component.close.emit).toHaveBeenCalled();
  });

  it('should have aria-live assertive for error type', () => {
    component.visible = true;
    component.type = 'error';
    fixture.detectChanges();
    const notification = fixture.debugElement.query(By.css('.notification'));
    expect(notification.attributes['aria-live']).toBe('assertive');
  });

  it('should have aria-live polite for info type', () => {
    component.visible = true;
    component.type = 'info';
    fixture.detectChanges();
    const notification = fixture.debugElement.query(By.css('.notification'));
    expect(notification.attributes['aria-live']).toBe('polite');
  });
});
