import { BrowserModule } from '@angular/platform-browser';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

import { SidebarComponent } from './components/navbar/navbar.component';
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
import { FilterbillComponent } from './components/filterbill/filterbill.component';
import { ReminderlogviewerComponent } from './components/reminderlogviewer/reminderlogviewer.component';
import { RemindersettingsComponent } from './components/remindersettings/remindersettings.component';
import { SentOtpComponent } from './components/sentOtp/sentOtp.component';
import { SignupComponent } from './components/signup/signup.component';
import { PaymentmanagerComponent } from './components/paymentmanager/paymentmanager.component';
import { ScheduledpaymentmanagerComponent } from './components/scheduledpaymentmanager/scheduledpaymentmanager.component';
import { PaymentHistoryComponent } from './components/payment-history/payment-history.component';
import { LandingpageComponent } from './components/landingpage/landingpage.component';
import { NotificationpopupComponent } from './components/notificationpopup/notificationpopup.component';
import { InvoicesComponent } from './components/invoices/invoices.component';
import { PaymentsComponent } from './components/payments/payments.component';
import { MakePaymentComponent } from './components/make-payment/make-payment.component';
import { TransactionImportComponent } from './components/transaction-import/transaction-import.component';

@NgModule({
  declarations: [
    AppComponent,
    SidebarComponent,
    LoginComponent,
    RegisterComponent,
    ForgotPasswordComponent,
    VerifyOtpComponent,
    ResetPasswordComponent,
    DashboardComponent,
    AddBillComponent,
    EditBillComponent,
    ViewBillComponent,
    ProfileComponent,
    FilterbillComponent,
    ReminderlogviewerComponent,
    RemindersettingsComponent,
    SentOtpComponent,
    SignupComponent,
    PaymentmanagerComponent,
    ScheduledpaymentmanagerComponent,
    PaymentHistoryComponent,
    LandingpageComponent,
    NotificationpopupComponent,
    InvoicesComponent,
    PaymentsComponent,
    MakePaymentComponent,
    TransactionImportComponent,
  ],
  imports: [
    BrowserModule,
    FormsModule,
    ReactiveFormsModule,
    HttpClientModule,
    AppRoutingModule,
  ],
  providers: [],
  bootstrap: [AppComponent],
})
export class AppModule {}
