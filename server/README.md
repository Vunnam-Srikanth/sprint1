# PayPilot OTP Server

A minimal Express + Nodemailer backend that sends password-reset OTP emails for
the PayPilot Angular app. This is **Option B** — real email delivery through your
own server, keeping SMTP credentials off the client.

## Endpoints

| Method | Path              | Body                | Purpose                         |
|--------|-------------------|---------------------|---------------------------------|
| GET    | `/api/health`     | –                   | Readiness / config check        |
| POST   | `/api/otp/send`   | `{ email }`         | Generate + email a 6-digit OTP  |
| POST   | `/api/otp/verify` | `{ email, otp }`    | Verify an OTP (single-use)      |

OTPs are stored in memory and expire after `OTP_TTL_SECONDS` (default **30s**).

## Setup

```bash
cd server
npm install
copy .env.example .env      # (Windows)  |  cp .env.example .env  (macOS/Linux)
```

Edit `.env` and fill in your SMTP details. For **Gmail**:

1. Enable **2-Step Verification** on your Google account.
2. Go to **Google Account → Security → App passwords** and create one.
3. Put your Gmail address in `SMTP_USER` and the 16-character app password in
   `SMTP_PASS`. Leave `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`,
   `SMTP_SECURE=true`.

> If you leave SMTP blank, the server runs in **dev mode**: it logs the OTP to
> the console and returns it to the app (shown on screen) instead of emailing.

## Run

```bash
npm start
```

You should see: `OTP server listening on http://localhost:3000`.

Keep this running alongside the Angular dev server (`ng serve` on port 4200).
The Angular app calls it via `environment.otpApiBaseUrl`.
