import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, Subject, throwError } from 'rxjs';
import { catchError, finalize, takeUntil, tap } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { PublicUser } from '../../models/user.model';

type FormFields = {
  fullName: string;
  email: string;
  mobile: string;
  address: string;
};

type ViewState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css'],
})
export class ProfileComponent implements OnInit, OnDestroy {
  profileForm!: FormGroup;
  user: PublicUser | null = null;

  editMode = false;
  isSaving = false;
  viewState: ViewState = 'loading';
  errorMessage = '';

  private readonly destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.user = this.authService.currentUser;

    if (!this.user) {
      this.router.navigate(['/login']);
      return;
    }

    this.profileForm = this.fb.group({
      fullName: [this.user.fullName || '', [Validators.required, Validators.minLength(2)]],
      email: [this.user.email || '', [Validators.required, Validators.email]],
      mobile: [this.user.mobile || '', [Validators.pattern('^[6-9][0-9]{9}$')]],
      address: [this.user.address || ''],
    });

    this.profileForm.disable();
    this.viewState = 'ready';
  }

  get controls() {
    return this.profileForm.controls;
  }

  enableEdit(): void {
    this.editMode = true;
    this.errorMessage = '';
    this.profileForm.enable();
  }

  cancelEdit(): void {
    this.editMode = false;
    this.errorMessage = '';
    if (this.user) {
      this.profileForm.reset({
        fullName: this.user.fullName || '',
        email: this.user.email || '',
        mobile: this.user.mobile || '',
        address: this.user.address || '',
      });
    }
    this.profileForm.disable();
  }

  save(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';

    this.authService.updateProfile(this.profileForm.getRawValue()).pipe(
      takeUntil(this.destroy$),
      tap((updated) => {
        this.user = updated;
        this.editMode = false;
        this.profileForm.disable({
          emitEvent: false,
        });
        this.profileForm.reset({
          fullName: updated.fullName || '',
          email: updated.email || '',
          mobile: updated.mobile || '',
          address: updated.address || '',
        });
      }),
      catchError((err) => {
        this.errorMessage = this.mapUpdateError(err);
        return throwError(err);
      }),
      finalize(() => {
        this.isSaving = false;
      }),
    ).subscribe();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private mapUpdateError(err: any): string {
    if (err && err.message) {
      return err.message;
    }
    return 'Could not update profile. Please try again.';
  }
}
