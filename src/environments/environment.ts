// This file can be replaced during build by using the `fileReplacements` array.
// `ng build --prod` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const environment = {
  production: false,
  apiBaseUrl: '/api',

  // Google reCAPTCHA v2 site key (replace with your actual key)
  recaptchaSiteKey: '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI',

  // How long a password-reset OTP stays valid, in seconds.
  otpValiditySeconds: 30,

  // Option B: URL of the PayPilot OTP backend (see /server).
  // When set, the app sends/verifies OTPs through this server, which emails
  // the code via SMTP. Leave empty to disable the backend and fall back to
  // EmailJS / demo mode.
  otpApiBaseUrl: '/api',

  // EmailJS (https://www.emailjs.com) lets a frontend-only app send email
  // without a backend. Create a free account, add an Email Service and an
  // Email Template, then paste the IDs/key below.
  //
  // The Email Template MUST include these variables:
  //   {{email}}    -> set as the template "To Email"
  //   {{passcode}} -> the OTP code
  //   {{expiry}}   -> human-readable validity (e.g. "30 seconds")
  //
  // While these are blank the app falls back to "demo mode" and shows the OTP
  // on screen instead of emailing it.
  emailjs: {
    serviceId: '',
    templateId: '',
    publicKey: ''
  }
};

/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/dist/zone-error';  // Included with Angular CLI.
