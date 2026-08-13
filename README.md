# TravelTrove

A full-stack MERN application. This repo currently contains the project scaffold:
a working Express health-check API and a Vite + React + TailwindCSS frontend with
routing and placeholder pages. **No authentication or database logic yet.**

## Stack

| Layer    | Tech                                                |
| -------- | --------------------------------------------------- |
| Frontend | Vite 7, React 19, React Router 7, TailwindCSS 4      |
| Backend  | Node.js, Express 5, dotenv, cors, morgan, nodemon    |
| Database | MongoDB (not connected yet)                          |

## Prerequisites

- **Node.js 20.19+** (or 22.12+) and npm — required by Vite 7 and TailwindCSS 4.
  Download from [nodejs.org](https://nodejs.org/). Verify with `node -v && npm -v`.

## Project structure

```
travel-trove/
├── backend/
│   ├── src/
│   │   ├── config/       # env config
│   │   ├── models/       # Mongoose models (empty for now)
│   │   ├── routes/       # route definitions
│   │   ├── controllers/  # request handlers
│   │   ├── middleware/   # 404 + error handling
│   │   ├── services/     # business logic / integrations (empty for now)
│   │   ├── utils/        # helpers
│   │   └── app.js        # Express app wiring
│   ├── .env.example
│   ├── package.json
│   └── server.js         # entry point
├── frontend/
│   ├── src/
│   │   ├── components/   # Navbar
│   │   ├── pages/        # Home, Login, Signup, Profile, NotFound
│   │   ├── App.jsx       # routes
│   │   ├── main.jsx      # entry point
│   │   └── index.css     # Tailwind import
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── .gitignore
└── README.md
```

## Running locally

Run the backend and frontend in **two separate terminals**.

### 1. Backend (port 5000)

```bash
cd backend
npm install
cp .env.example .env      # Windows PowerShell: copy .env.example .env
npm run dev               # nodemon — restarts on file changes
```

Verify it's up:

```bash
curl http://localhost:5000/api/health
# {"status":"ok"}
```

`npm start` runs it without nodemon.

### 2. Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. You should see the Navbar and the Home page.
Navigating to `/login`, `/signup`, and `/profile` renders each placeholder page;
anything else renders a 404 page.

The Home page pings `/api/health` and shows a **Backend: ok** badge when the API
is reachable. If it shows `unreachable`, the backend isn't running.

Other frontend scripts: `npm run build` (production build to `dist/`) and
`npm run preview` (serve that build).

## API → frontend proxying

`vite.config.js` proxies `/api/*` to `http://localhost:5000` in development, so
frontend code can call `fetch('/api/health')` with no CORS setup or hardcoded
host. In production, point the frontend at the deployed API instead.

## Environment variables

All backend env vars live in `backend/.env` (git-ignored). `backend/.env.example`
is the committed template — copy it and fill in values.

| Variable                | Purpose                          |
| ----------------------- | -------------------------------- |
| `PORT`                  | API port (defaults to 5000)      |
| `MONGO_URI`             | MongoDB connection string        |
| `JWT_SECRET`            | Access-token signing secret      |
| `JWT_REFRESH_SECRET`    | Refresh-token signing secret     |
| `TWILIO_SID`            | Twilio account SID (SMS/OTP)     |
| `TWILIO_AUTH_TOKEN`     | Twilio auth token                |
| `RAZORPAY_KEY_ID`       | Razorpay key ID (payments)       |
| `RAZORPAY_KEY_SECRET`   | Razorpay key secret              |
| `ANTHROPIC_API_KEY`     | Anthropic API key (AI features)  |

Only `PORT` is read at startup today — the rest are placeholders for upcoming
features. The server starts fine with an empty `.env`, or with no `.env` at all.

## API endpoints

| Method | Endpoint      | Response          |
| ------ | ------------- | ----------------- |
| GET    | `/api/health` | `{"status":"ok"}` |

## Notes on TailwindCSS

This uses **TailwindCSS v4**, which is configured via the `@tailwindcss/vite`
plugin in `vite.config.js` plus a single `@import "tailwindcss";` in
`src/index.css`. There is no `tailwind.config.js` or `postcss.config.js` — v4
does not need them. Customise the theme with `@theme { ... }` inside `index.css`.

## Not implemented yet

- MongoDB connection (`MONGO_URI` is unused; `src/models/` is empty)
- Authentication / JWT issuing and verification
- Twilio, Razorpay, and Anthropic integrations
