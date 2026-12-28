# CareerLink

A job portal for applicants and companies. Applicants build a profile, see how well each job fits their skills and apply. Companies post jobs and approve or reject applicants. An admin approves companies.

Express and MySQL in `backend/`, React (Vite) in `frontend/`. In production one server serves both.

## Run it on your computer

Needs Node.js 22 or later and MySQL. WAMP's MySQL works as it is: start WAMP and wait for its icon to turn green.

```bash
npm install
npm --prefix frontend install
cp .env.example .env      # then fill in ADMIN_EMAIL, ADMIN_PASSWORD and JWT_SECRET
npm run dev
```

The database `careerlink` and its tables are created on the first start. You can see them in phpMyAdmin. The `DB_` lines in `.env` hold the connection; WAMP's defaults are already filled in.

Open http://localhost:5173. The API runs on port 3000. The admin panel is at http://localhost:5173/admin.

## Put it live on Railway

1. Create a project from the GitHub repository and add a MySQL service.
2. Add a volume to the app service, mounted at `/data`.
3. Set these variables on the app service:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | `${{MySQL.MYSQL_URL}}` |
| `JWT_SECRET` | A long random string, see `.env.example` |
| `ADMIN_EMAIL` | The admin's Gmail address |
| `ADMIN_PASSWORD` | At least 10 characters. Only on your own computer, `ALLOW_SHORT_ADMIN_PASSWORD=true` allows a shorter one |
| `UPLOADS_DIR` | `/data/uploads` |

Railway runs `npm run build`, then `npm start`.

## Admin panel

The panel at `/admin` is separate from the applicant and company site. Logging in takes the email and password from `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then a 6-digit code from Google Authenticator or a similar app. The first login shows a QR code to scan, so do it yourself as soon as the site is live.

- Changing `ADMIN_EMAIL` or `ADMIN_PASSWORD` and restarting changes the login. Only the account in `ADMIN_EMAIL` works.
- Lost the phone? Run `npm run admin:reset-authenticator` on the server. The next login shows a new QR code.
- Five wrong codes in a row lock the login for 15 minutes.

## Email

Email providers are set up in the admin panel under Email, with no code change: custom SMTP, Gmail, Brevo, Resend, SendGrid, Mailgun, Mailjet or Postmark. One provider is in use at a time. "Send test" shows whether it works.

- Signing up needs this. A new applicant or company gets a 6-digit code by email, and the account is made only after they type it. Without a provider in use, nobody can sign up.
- Keys and passwords are stored encrypted with a key made from `JWT_SECRET`. After changing `JWT_SECRET`, enter them again.
- Railway allows SMTP only on its Pro plan. On the other plans use a provider with an API, such as Brevo. Custom SMTP and Gmail will not send there.
- To send an email from code, call `sendEmail({ to, subject, text })` from `backend/email`. New providers go in `backend/email/providers.js`.

## Good to know

- In the code and the database an applicant is called `student`.
- Tables are defined in `backend/schema.js`. A change there does not alter tables that already exist.
- Only Gmail addresses can register.
- Photos and logos are public. A resume PDF opens only for the applicant, companies they applied to, and the admin.
- Uploads are limited to 5 MB: JPG or PNG for images, PDF for resumes.
- Password reset is not built yet.
- The list of skills lives in `backend/constants.js` and `frontend/src/constants.js`. Keep them the same.
