# Express-Group Investment — Deployment Guide

## Project Structure

```
express-group/
├── server/
│   ├── index.js              ← Express entry point
│   ├── cron.js               ← Daily interest engine (node-cron)
│   ├── mailer.js             ← Nodemailer email notifications
│   ├── middleware/
│   │   └── auth.js           ← JWT auth + admin guard
│   ├── models/
│   │   ├── User.js           ← MongoDB user schema
│   │   ├── Deposit.js        ← MongoDB deposit schema
│   │   └── Withdrawal.js     ← MongoDB withdrawal schema
│   └── routes/
│       ├── auth.js           ← POST /api/auth/register, /login, GET /me
│       ├── deposits.js       ← POST /api/deposits, PATCH approve/reject
│       ├── withdrawals.js    ← POST /api/withdrawals, PATCH approve/reject
│       └── admin.js          ← GET /api/admin/users, stats, toggle-admin
├── public/
│   └── index.html            ← Full frontend (served statically)
├── .env.example              ← Copy this to .env and fill in values
├── package.json
└── README.md
```

---

## Step 1 — MongoDB Atlas (Free)

1. Go to https://www.mongodb.com/atlas and sign up free
2. Create a **Free M0 cluster** (choose any region)
3. Create a database user: Security → Database Access → Add New Database User
   - Username: `expressgroup`
   - Password: generate a strong one, **save it**
4. Allow network access: Security → Network Access → Add IP Address → `0.0.0.0/0` (allow all)
5. Get your connection string: Deployment → Database → Connect → Drivers
   - It looks like: `mongodb+srv://expressgroup:<password>@cluster0.xxxxx.mongodb.net/`
   - Replace `<password>` with your actual password
   - Add `expressgroup` as the database name: `...mongodb.net/expressgroup?retryWrites=true&w=majority`

---

## Step 2 — Gmail App Password

> This lets Nodemailer send email from your Gmail without storing your main password.

1. Go to your Google Account → Security → 2-Step Verification (enable if not on)
2. Go to https://myaccount.google.com/apppasswords
3. Select app: **Mail**, device: **Other** → type "Express Group Server"
4. Google will give you a 16-character password — **copy it**

---

## Step 3 — Deploy to Render (Free)

1. Push this project to a GitHub repo:
   ```bash
   git init
   git add .
   git commit -m "Initial deploy"
   gh repo create express-group-investment --public --push
   # or push to an existing repo
   ```

2. Go to https://render.com → New → **Web Service**

3. Connect your GitHub repo

4. Configure the service:
   - **Name:** express-group-investment
   - **Root Directory:** (leave blank)
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free

5. Add **Environment Variables** (click "Advanced" → "Add Environment Variable"):

   | Key              | Value                                      |
   |------------------|--------------------------------------------|
   | `MONGO_URI`      | Your MongoDB Atlas connection string       |
   | `JWT_SECRET`     | Any random 32+ character string            |
   | `ADMIN_EMAIL`    | `expressgroupinvest@gmail.com`             |
   | `ADMIN_PASSWORD` | `Password123___`                           |
   | `MAIL_USER`      | `expressgroupinvest@gmail.com`             |
   | `MAIL_PASS`      | Your Gmail App Password (16 chars)         |
   | `MAIL_TO`        | `expressgroupinvest@gmail.com`             |
   | `NODE_ENV`       | `production`                               |
   | `FRONTEND_URL`   | Your Render URL (fill after first deploy)  |

6. Click **Deploy Web Service**

7. Once deployed, copy your Render URL (e.g. `https://express-group-investment.onrender.com`)
   and update the `FRONTEND_URL` environment variable with it.

---

## Step 4 — Test It

After deployment:

| Action                     | URL                                               |
|----------------------------|---------------------------------------------------|
| Homepage                   | `https://your-app.onrender.com`                   |
| Admin portal               | `https://your-app.onrender.com/#/admin`           |
| Admin login                | `expressgroupinvest@gmail.com` / `Password123___` |
| Health check               | `https://your-app.onrender.com/api/health`        |

---

## API Reference

### Auth
| Method | Endpoint              | Auth     | Description           |
|--------|-----------------------|----------|-----------------------|
| POST   | `/api/auth/register`  | None     | Create account        |
| POST   | `/api/auth/login`     | None     | Login, get JWT        |
| GET    | `/api/auth/me`        | Bearer   | Get current user      |

### Deposits
| Method | Endpoint                        | Auth       | Description              |
|--------|---------------------------------|------------|--------------------------|
| POST   | `/api/deposits`                 | Bearer     | Submit deposit           |
| GET    | `/api/deposits/mine`            | Bearer     | User's deposits          |
| GET    | `/api/deposits`                 | Admin      | All deposits             |
| PATCH  | `/api/deposits/:id/approve`     | Admin      | Approve + activate plan  |
| PATCH  | `/api/deposits/:id/reject`      | Admin      | Reject deposit           |

### Withdrawals
| Method | Endpoint                          | Auth       | Description                    |
|--------|-----------------------------------|------------|--------------------------------|
| POST   | `/api/withdrawals`                | Bearer     | Request withdrawal             |
| GET    | `/api/withdrawals/mine`           | Bearer     | User's withdrawals             |
| GET    | `/api/withdrawals`                | Admin      | All withdrawals                |
| PATCH  | `/api/withdrawals/:id/approve`    | Admin      | Mark paid                      |
| PATCH  | `/api/withdrawals/:id/reject`     | Admin      | Reject + auto-refund balance   |

### Admin
| Method | Endpoint                              | Auth  | Description           |
|--------|---------------------------------------|-------|-----------------------|
| GET    | `/api/admin/users`                    | Admin | All users             |
| GET    | `/api/admin/stats`                    | Admin | Platform overview     |
| PATCH  | `/api/admin/users/:id/toggle-admin`   | Admin | Toggle admin status   |

---

## Interest Engine

The cron job in `server/cron.js` runs **every day at 00:05 UTC**:
- Finds all `active` deposits
- Credits `amount × rate` to user balance and `totalEarned`
- Marks deposits as `matured` once 10 days have passed
- Resets user plan to `None` on maturity

To test locally, you can temporarily change the cron schedule to `* * * * *` (every minute).

---

## Local Development

```bash
# 1. Copy env file
cp .env.example .env
# Fill in .env with your real values

# 2. Install dependencies
npm install

# 3. Run dev server (auto-restarts on changes)
npm run dev

# 4. Open browser
open http://localhost:3000
```
