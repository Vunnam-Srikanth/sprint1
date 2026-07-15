import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';

import { ProfileComponent } from './profile.component';
import { NavbarComponent } from '../navbar/navbar.component';
import { AuthService } from '../../services/auth.service';
import { PublicUser } from '../../models/user.model';

describe('ProfileComponent', () => {
  let component: ProfileComponent;
  let fixture: ComponentFixture<ProfileComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ProfileComponent, NavbarComponent],
      imports: [ReactiveFormsModule, RouterTestingModule, HttpClientTestingModule],
      providers: [AuthService],
    }).compileComponents();
  }));

  beforeEach(() => {
    const auth = TestBed.get(AuthService) as AuthService;
    spyOnProperty(auth, 'currentUser', 'get').and.returnValue({
      username: 'jdoe',
      fullName: 'Jane Doe',
      email: 'jane@paypilot.local',
    } as PublicUser);

    fixture = TestBed.createComponent(ProfileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start in ready state with read-only form', () => {
    expect(component.viewState).toBe('ready');
    expect(component.editMode).toBe(false);
    expect(component.profileForm.disabled).toBe(true);
  });

  it('should enable edit mode and form', () => {
    component.enableEdit();
    expect(component.editMode).toBe(true);
    expect(component.profileForm.enabled).toBe(true);
  });

  it('should cancel edit and restore original values', () => {
    component.enableEdit();
    component.profileForm.patchValue({ fullName: 'Changed Name' });
    component.cancelEdit();
    expect(component.editMode).toBe(false);
    const fullNameCtrl = component.profileForm.get('fullName');
    expect(fullNameCtrl && fullNameCtrl.value).toBe('Jane Doe');
    expect(component.profileForm.disabled).toBe(true);
  });

  it('should mark form as touched when saving invalid form', () => {
    component.enableEdit();
    component.profileForm.patchValue({ email: 'invalid-email' });
    component.save();
    const emailCtrl = component.profileForm.get('email');
    expect(emailCtrl && emailCtrl.touched).toBe(true);
  });

  it('should call updateProfile on valid submit', () => {
    const auth = TestBed.get(AuthService) as AuthService;
    spyOn(auth, 'updateProfile').and.returnValue({
      username: 'jdoe',
      fullName: 'Jane Doe Updated',
      email: 'jane@paypilot.local',
    } as any);

    component.enableEdit();
    component.profileForm.patchValue({ fullName: 'Jane Doe Updated' });
    component.save();
    expect(component.isSaving).toBe(false);
    expect(auth.updateProfile).toHaveBeenCalled();
  });
});
