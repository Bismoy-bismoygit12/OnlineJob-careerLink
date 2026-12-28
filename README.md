# CareerLink

A job portal for applicants and companies. Applicants build a profile, see how well each job fits their skills and apply. Companies post jobs and approve or reject applicants. An admin approves companies.

Express and MySQL in `backend/`, React (Vite) in `frontend/`. One server serves both, except on Netlify, where `netlify/functions/api.mjs` runs the backend.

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

## Put it live for free on Netlify

Netlify runs the site, TiDB Cloud holds the database (it speaks MySQL). Both have a free plan without a credit card.

1. On [tidbcloud.com](https://tidbcloud.com), sign up and create a Starter instance on AWS in N. Virginia (us-east-1). That is close to Ohio, where Netlify's free plan runs.
2. Open the instance, choose Connect, then Generate Password. Keep the page open; the password is shown once.
3. On [netlify.com](https://www.netlify.com), log in with the GitHub account that owns this repository. Choose Add new project, Import an existing project, GitHub, and pick this one. `netlify.toml` fills in the build settings.
4. Before deploying, add these environment variables:

| Variable | Value |
| --- | --- |
| `DB_HOST` | Host from TiDB, ends in `.tidbcloud.com` |
| `DB_PORT` | `4000` |
| `DB_USER` | Username from TiDB, ends in `.root` |
| `DB_PASSWORD` | The password from step 2 |
| `JWT_SECRET` | A new long random string, see `.env.example`. Not the one from your computer |
| `ADMIN_EMAIL` | The admin's Gmail address |
| `ADMIN_PASSWORD` | A new password of at least 10 characters |

5. Deploy, then open `/admin` on the new address at once and scan the QR code.
6. Under Email, add a provider and send a test. Nobody can sign up before that, see [Email](#email).

The database and tables are created on the first visit. If pages open but logging in says the site is not ready, a variable is wrong: look in Netlify under Logs, Functions, `api`. After changing a variable, deploy again.

What free means:

- Netlify gives 300 credits a month. Each deploy of the main branch takes 15 and each GB of traffic 20. When they run out, the site is off until the next month.
- TiDB Cloud gives 5 GB. It keeps one daily backup for one day.
- Photos and resumes are kept in Netlify Blobs. They are not in the database backup.

## Put it live on Railway

You need the Hobby plan ($5 a month, usage above $5 is added). The site uses two volumes and the Free plan allows one. The $5 trial is enough to try it for a while.

1. On [railway.com](https://railway.com), log in with the GitHub account that owns this repository. Choose New Project, then Deploy from GitHub repo, and pick this one. The first deploy fails, because nothing is set up yet.
2. In the project, choose Create, Database, MySQL. Keep its name `MySQL`.
3. Right-click the website's service, choose Attach volume and mount it at `/data`. Photos and resumes are kept there.
4. Open the website's service, Variables, and add:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | `${{MySQL.MYSQL_URL}}` |
| `JWT_SECRET` | A new long random string, see `.env.example`. Not the one from your computer |
| `ADMIN_EMAIL` | The admin's Gmail address |
| `ADMIN_PASSWORD` | A new password of at least 10 characters |

5. Deploy. The log should end with `Server running on port ...`. If it says no volume is attached, do step 3 again and redeploy.
6. In Settings, Networking, choose Generate Domain. That is the site's address.
7. Open `/admin` on that address at once and scan the QR code.
8. Under Email, add a provider and send a test. Nobody can sign up before that, see [Email](#email).

Railway runs `npm run build`, then `npm start`. The tables are created on the first start. The live site starts empty; nothing from your computer is copied. After that, every push to the chosen branch goes live by itself, with a short pause.

## Admin panel

The panel at `/admin` is separate from the applicant and company site. Logging in takes the email and password from `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then a 6-digit code from Google Authenticator or a similar app. The first login shows a QR code to scan, so do it yourself as soon as the site is live.

- Changing `ADMIN_EMAIL` or `ADMIN_PASSWORD` and restarting changes the login. Only the account in `ADMIN_EMAIL` works.
- Lost the phone? Run `npm run admin:reset-authenticator` on the server. The next login shows a new QR code.
- Five wrong codes in a row lock the login for 15 minutes.

## Email

Email providers are set up in the admin panel under Email, with no code change: custom SMTP, Gmail, Brevo, Resend, SendGrid, Mailgun, Mailjet or Postmark. One provider is in use at a time. "Send test" shows whether it works.

- Signing up needs this. A new applicant or company gets a 6-digit code by email, and the account is made only after they type it. Without a provider in use, nobody can sign up.
- Keys and passwords are stored encrypted with a key made from `JWT_SECRET`. After changing `JWT_SECRET`, enter them again.
- Railway allows SMTP only on its Pro plan ($20 a month). On the other plans Custom SMTP and Gmail do not send. Use a provider with an API there, such as Brevo or Resend.
- Those providers need a sender address on a domain you own. Resend refuses a gmail.com sender, and Brevo swaps it for an address of its own, which can land in spam.
- To send an email from code, call `sendEmail({ to, subject, text })` from `backend/email`. New providers go in `backend/email/providers.js`.

## Good to know

- In the code and the database an applicant is called `student`.
- Tables are defined in `backend/schema.js`. A change there does not alter tables that already exist.
- Only Gmail addresses can register.
- Photos and logos are public. A resume PDF opens only for the applicant, companies they applied to, and the admin.
- Uploads are limited to 4 MB: JPG or PNG for images, PDF for resumes.
- Password reset is not built yet.
- The list of skills lives in `backend/constants.js` and `frontend/src/constants.js`. Keep them the same.
