import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, Subject, throwError } from 'rxjs';
import { catchError, finalize, takeUntil, tap } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { PublicUser } from '../../models/user.model';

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
  viewState: ViewState = 'ready';
  errorMessage = '';
  successMessage = '';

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
      name: [this.user.name || '', [Validators.required, Validators.minLength(2)]],
      panCardNumber: [
        this.user.panCardNumber || '',
        [Validators.required, Validators.pattern(/^[A-Z]{5}[0-9]{4}[A-Z]$/)],
      ],
      ifscCode: [
        this.user.ifscCode || '',
        [Validators.required, Validators.pattern(/^[A-Za-z]{4}0[0-9]{6}$/)],
      ],
      bankingPartner: [this.user.bankingPartner || '', [Validators.required]],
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
    this.successMessage = '';
    this.profileForm.enable();
  }

  cancelEdit(): void {
    this.editMode = false;
    this.errorMessage = '';
    this.successMessage = '';
    if (this.user) {
      this.profileForm.reset({
        name: this.user.name || '',
        panCardNumber: this.user.panCardNumber || '',
        ifscCode: this.user.ifscCode || '',
        bankingPartner: this.user.bankingPartner || '',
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
    this.successMessage = '';

    const value = this.profileForm.getRawValue();
    const changes = {
      name: value.name,
      panCardNumber: value.panCardNumber,
      ifscCode: value.ifscCode,
      bankingPartner: value.bankingPartner,
      bankAccountNumber: this.user ? this.user.bankAccountNumber : undefined,
    };

    this.authService.updateProfile(changes).pipe(
      takeUntil(this.destroy$),
      tap((updated) => {
        this.user = updated;
        this.editMode = false;
        this.profileForm.disable({ emitEvent: false });
        this.profileForm.reset({
          name: updated.name || '',
          panCardNumber: updated.panCardNumber || '',
          ifscCode: updated.ifscCode || '',
          bankingPartner: updated.bankingPartner || '',
        });
        this.successMessage = 'Your profile has been updated successfully.';
      }),
      catchError((err) => {
        this.errorMessage = this.mapUpdateError(err);
        return throwError(err);
      }),
      finalize(() => {
        this.isSaving = false;
      })
    ).subscribe();
  }

  maskAccountNumber(accountNumber: string | undefined | null): string {
    if (!accountNumber) return '—';
    const visible = accountNumber.slice(-4);
    return '*'.repeat(Math.max(0, accountNumber.length - 4)) + visible;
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
