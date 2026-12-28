# CareerLink

A job portal for applicants and companies. Applicants build a profile, see how well each job fits their skills and apply. Companies post jobs and approve or reject applicants. An admin approves companies.

Express and MySQL in `backend/`, Next.js in `frontend/`. One server serves both: `npm run build` turns the Next.js pages into files in `frontend/out`, and Express hands them out together with the API.

## Run it on your computer

Needs Node.js 22 or later and MySQL. WAMP's MySQL works as it is: start WAMP and wait for its icon to turn green.

```bash
npm install
npm --prefix frontend install
cp .env.example .env      # then fill in ADMIN_EMAIL, ADMIN_PASSWORD and JWT_SECRET
npm run dev
```

The database `careerlink` and its tables are created on the first start. You can see them in phpMyAdmin. The `DB_` lines in `.env` hold the connection; WAMP's defaults are already filled in.

Open http://localhost:5173, where Next.js shows your changes as you save. The API runs on port 3000. The admin panel is at http://localhost:5173/admin.

## Put it live on cPanel (Namecheap)

Works on Namecheap's shared plans, which have Setup Node.js App in cPanel. The frontend is built beforehand, so nothing heavy runs there. Use a subdomain, so that a website already on the main domain stays as it is.

Make the upload file with `npm run build`, then zip `app.js`, `package.json`, `package-lock.json`, `backend` (without `uploads` and `test`), `frontend/out` and `frontend/.htaccess`. Leave out `node_modules` and `.env`.

1. **Domains**: create a subdomain, for example `careerlink.example.com`. Take the folder cPanel suggests and never put the site's files in it: everything there can be opened by anyone. Only the `.htaccess` that cPanel writes there belongs in it.
2. **MySQL Databases**: create a database and a user with a generated password. Add the user to the database with ALL PRIVILEGES. cPanel puts your account name in front of both names; use the full names below.
3. **File Manager**: in your home folder, next to `public_html` and not inside it, create the folder `careerlink`. Upload the zip there and extract it. `app.js` must be directly in `careerlink`.
4. **Setup Node.js App**, Create Application: version 22 or 24, mode Production, application root `careerlink`, application URL the subdomain, startup file `app.js`. Add these variables:

| Variable | Value |
| --- | --- |
| `DB_HOST` | `127.0.0.1` |
| `DB_NAME` | The full database name |
| `DB_USER` | The full user name |
| `DB_PASSWORD` | The password from step 2 |
| `JWT_SECRET` | A new random text of at least 50 characters |
| `ADMIN_EMAIL` | The admin's Gmail address |
| `ADMIN_PASSWORD` | A new password of at least 10 characters |

5. Choose Create, then Run NPM Install, then Restart.
6. Wait for the subdomain's SSL certificate, then turn on Force HTTPS Redirect under **Domains**. Do this before anyone logs in.
7. Open `/admin` on the subdomain at once and scan the QR code.
8. Under Email, add a provider and send a test. Nobody can sign up before that, see [Email](#email).

If the site does not open, read `stderr.log` in the `careerlink` folder. "Access denied" means the database name, user or password is wrong. If "It works" shows instead of the site, extract the zip again and restart.

To update, extract a new zip over the old files, Run NPM Install and Restart. Photos, resumes and documents stay in `careerlink/backend/uploads`. Back up that folder and the database.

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
- On cPanel, a mailbox of your own domain works too: choose Custom SMTP, with the outgoing server and port 465 that cPanel shows under Email Accounts, Connect Devices.
- Keys and passwords, the AI and LiveKit keys too, are stored encrypted with a key made from `JWT_SECRET`. After changing `JWT_SECRET`, enter them again.
- Railway allows SMTP only on its Pro plan ($20 a month). On the other plans Custom SMTP and Gmail do not send. Use a provider with an API there, such as Brevo or Resend.
- Those providers need a sender address on a domain you own. Resend refuses a gmail.com sender, and Brevo swaps it for an address of its own, which can land in spam.
- To send an email from code, call `sendEmail({ to, subject, text })` from `backend/email`. New providers go in `backend/email/providers.js`.

## Resume and documents

On the Resume page an applicant can upload a PDF, or have one made. They write the text themselves or let the AI do it, edit it, look at the PDF and then choose "Use this resume".

- The AI is Google Gemini. Add an API key from [Google AI Studio](https://aistudio.google.com/apikey) in the admin panel under AI. Without a key everything else still works.
- The AI only writes the headline, summary, job points, projects and achievements. Name, contact details, dates, degrees and skills are put on the PDF from the profile.
- Google gets the education, skills, work experience and notes. The applicant's name, links, email addresses and long numbers are taken out of the notes first. Uploaded documents are never sent.
- On Google's free plan, Google may use what is sent to improve its products and people may read it, and its terms ask not to send personal data. Turn on billing in Google before many real applicants use it.
- The free plan has a daily limit for the whole site. AI Studio shows it. Each applicant can use the AI 5 times a day, see `backend/controllers/resumeController.js`.
- Documents (certificates, transcript, NID) are private. A company can open only those the applicant ticks for that application, and only while they stay ticked. Admins cannot open them in the panel, but whoever has access to the server's files can.

## Interviews

After approving an applicant, a company can set an interview: date, time, length and a note, either online or in person at an address. The applicant gets a notification and an email, also when it is changed or cancelled, and sees it under Applications. If the email fails, the interview is saved anyway and the company is told. Rejecting the applicant removes the interview.

- Online interviews are video calls on the site itself, run by [LiveKit](https://livekit.io). In the admin panel under Video, enter the server URL, API key and API secret of a LiveKit Cloud project, then press Test. Without them only in-person interviews can be set.
- The Join button shows from 15 minutes before the interview until an hour after its planned end. Only that company and that applicant can join.
- LiveKit Cloud's free plan has a [monthly limit](https://docs.livekit.io/deploy/admin/quotas-and-limits/): 5,000 participant minutes and 50 GB. A 30-minute interview with two people uses 60 minutes. Calls fail once it is used up, until the next month.
- The site must be on HTTPS. Browsers give no camera otherwise, except on localhost.
- For a test on your own computer, run `livekit-server --dev` and enter `ws://127.0.0.1:7880`, `devkey` and `secret`.

## Security

- **Passwords**: at least 8 characters, and easy ones are refused. "Forgot password" emails an 8-digit code that works for 10 minutes. It needs an email provider, like signing up. The admin's password is changed on the server only.
- **Logins**: changing or resetting a password, or "Log out other devices" on the profile page, ends all other logins of that account. Changing `ADMIN_PASSWORD` does the same for the admin.
- **Guessing**: ten wrong passwords lock an account for 15 minutes, and one address gets 30 tries in 15 minutes. A new password from "Forgot password" lifts the lock.
- **Limits**: uploads, PDFs, applications, new jobs and interview emails are counted per account and hour, see `backend/middleware/limit.js`.
- **Uploads**: the first bytes of a file must match its type.
- **Browser rules**: `backend/middleware/headers.js` lets pages run only this site's own code and talk only to this site and the LiveKit server. A new outside service, such as analytics, must be added there or the browser blocks it.
- `npm test` checks all this against the database `careerlink_test`, which it deletes and makes again.

## Good to know

- Each folder in `frontend/src/app` with a `page.jsx` is an address of the site. What it shows is in `frontend/src/views`.
- The pages are files made beforehand, so Next.js features that need its own server (server actions, route handlers for changing data, `next/image` resizing, addresses like `/jobs/[id]`) do not work. Put data and rules in `backend/`, and ids behind a `?`, as in `/interview?id=`.
- No `style={...}` in what shows before login: the browser protection blocks it in ready-made pages. `npm test` checks this after a build.
- In the code and the database an applicant is called `student`.
- Tables are defined in `backend/schema.js`. A change there does not alter tables that already exist.
- Only Gmail addresses can register.
- Photos and logos are public. A resume PDF opens only for the applicant, companies they applied to, and the admin.
- Uploads are limited to 5 MB: JPG or PNG for images, PDF for resumes, either for documents.
- The lists of skills, document types and interview options live in `backend/constants.js` and `frontend/src/constants.js`. Keep them the same.
