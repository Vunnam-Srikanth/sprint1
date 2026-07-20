import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { ForgotPasswordComponent } from './components/forgot-password/forgot-password.component';
import { VerifyOtpComponent } from './components/verify-otp/verify-otp.component';
import { ResetPasswordComponent } from './components/reset-password/reset-password.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { AddBillComponent } from './components/add-bill/add-bill.component';
import { EditBillComponent } from './components/edit-bill/edit-bill.component';
import { ViewBillComponent } from './components/view-bill/view-bill.component';
import { ProfileComponent } from './components/profile/profile.component';
import { LandingpageComponent } from './components/landingpage/landingpage.component';
import { PaymentmanagerComponent } from './components/paymentmanager/paymentmanager.component';
import { ScheduledpaymentmanagerComponent } from './components/scheduledpaymentmanager/scheduledpaymentmanager.component';
import { PaymentHistoryComponent } from './components/payment-history/payment-history.component';
import { ReminderlogviewerComponent } from './components/reminderlogviewer/reminderlogviewer.component';
import { RemindersettingsComponent } from './components/remindersettings/remindersettings.component';
import { SentOtpComponent } from './components/sentOtp/sentOtp.component';
import { SignupComponent } from './components/signup/signup.component';
import { FilterbillComponent } from './components/filterbill/filterbill.component';
import { NotificationpopupComponent } from './components/notificationpopup/notificationpopup.component';
import { InvoicesComponent } from './components/invoices/invoices.component';
import { PaymentsComponent } from './components/payments/payments.component';
import { MakePaymentComponent } from './components/make-payment/make-payment.component';
import { TransactionImportComponent } from './components/transaction-import/transaction-import.component';

const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'signup', component: SignupComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'verify-otp', component: VerifyOtpComponent },
  { path: 'sent-otp', component: SentOtpComponent },
  { path: 'reset-password', component: ResetPasswordComponent },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'landing', component: LandingpageComponent },
  { path: 'bills', component: DashboardComponent },
  { path: 'bills/add', component: AddBillComponent },
  { path: 'bills/:id/edit', component: EditBillComponent },
  { path: 'bills/:id', component: ViewBillComponent },
  { path: 'invoices', component: InvoicesComponent },
  { path: 'payments', component: PaymentsComponent },
  { path: 'payments/make', component: MakePaymentComponent },
  { path: 'bills/import', component: TransactionImportComponent },
  { path: 'profile', component: ProfileComponent },
  { path: 'payments/manager', component: PaymentmanagerComponent },
  { path: 'payments/scheduled', component: ScheduledpaymentmanagerComponent },
  { path: 'payments/history', component: PaymentHistoryComponent },
  { path: 'reminders', component: ReminderlogviewerComponent },
  { path: 'reminders/settings', component: RemindersettingsComponent },
  { path: 'filter-bills', component: FilterbillComponent },
  { path: '**', redirectTo: 'login' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
