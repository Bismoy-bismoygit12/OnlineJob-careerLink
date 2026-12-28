# CareerLink

A job portal for students and companies. Students build a profile, see how well each job fits their skills and apply. Companies post jobs and approve or reject applicants. An admin approves companies.

Express and MongoDB in `backend/`, React (Vite) in `frontend/`. In production one server serves both.

## Run it on your computer

Needs Node.js 22 or later and MongoDB on `localhost:27017`.

```bash
npm install
npm --prefix frontend install
cp .env.example .env      # then fill in ADMIN_EMAIL, ADMIN_PASSWORD and JWT_SECRET
npm run dev
```

Open http://localhost:5173. The API runs on port 3000. The admin logs in at `/admin/login`.

## Put it live on Railway

1. Create a project from the GitHub repository and add a MongoDB service.
2. Add a volume to the app service, mounted at `/data`.
3. Set these variables on the app service:

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | `${{MongoDB.MONGO_URL}}` |
| `JWT_SECRET` | A long random string, see `.env.example` |
| `ADMIN_EMAIL` | The admin's Gmail address |
| `ADMIN_PASSWORD` | At least 10 characters |
| `UPLOADS_DIR` | `/data/uploads` |

Railway runs `npm run build`, then `npm start`.

Changing `ADMIN_PASSWORD` and restarting changes the admin's password.

## Good to know

- Only Gmail addresses can register.
- Photos and logos are public. A resume PDF opens only for the student, companies they applied to, and the admin.
- Uploads are limited to 5 MB: JPG or PNG for images, PDF for resumes.
- Password reset is not built. It needs an email service.
- The list of skills lives in `backend/models/Job.js`, `backend/models/StudentProfile.js` and `frontend/src/constants.js`. Keep them the same.
