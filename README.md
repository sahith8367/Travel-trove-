# Traveltrove

Traveltrove is a full-stack adventure travel planning web app built with the MERN stack (MongoDB, Express, React, Node.js). It supports destination guides, customisable trip itineraries, reviews & ratings, favourites, sharing, public/private travel groups with real-time chat, bookings, and role-based administration.

## Stack

| Layer | Tech |
| --- | --- |
| Frontend | Vite, React, React Router, TanStack Query, TailwindCSS v4 |
| Backend | Node.js, Express 5, MongoDB, Mongoose, Socket.io |
| Auth & RBAC | JWT access + httpOnly refresh cookies, bcrypt password hashing, `user` / `admin` roles |
| Payments | Razorpay integration hooks |

## Features by Role

### Visitor
- Search destination guides from the home page sorted by relevance with photo & summary; shows **“No results found”** when nothing matches.
- View full guide details: **History**, **Culture**, **Attractions**, **Lodging**, **Dining**, **Activities**, **Packages**, **Itineraries**, **Reviews & Ratings**. Shows **“This guide is unavailable.”** if missing.
- Plan a customisable trip itinerary (`/itineraries/new`) with destination, dates, preferences, and live **lodging, dining, and activity recommendations** (shows an error if location is unavailable).
- View **Public Travel Groups** (`/chat`).
- Clear **“Please log in”** prompts when attempting to save favourites or submit reviews.

### Registered User
- Register, log in, and log out.
- Save **favourite guides and itineraries**, access them from any device, and **share** links with friends.
- Rate and review **guides and itineraries**; filter reviews by **location** and **activity**.
- Create **public or private** travel groups, invite users, join public groups, chat in real time, and **share travel plans** directly in chat. Uninvited users are blocked from joining private groups on the server.
- Create, view, and cancel bookings.

### Administrator
- Dedicated **Admin Dashboard** (`/admin`) to add, edit, and delete **destination guides** and **itineraries**, add **lodging/dining/activities**, and view or moderate **all reviews and ratings**.
- All admin routes are protected server-side via `adminMiddleware`, returning **403 `Permission denied`** for non-admins.

## Local Setup

### Prerequisites
- Node.js 20.19+ (tested on Node 24)
- MongoDB running at `mongodb://localhost:27017`

### 1) Backend
```bash
cd backend
npm install
copy .env.example .env   # Windows (or cp .env.example .env on macOS/Linux)
npm run seed:mock        # populates 1,098 rich mock records (incl. Bali, Japan, beaches, admin & user)
npm run dev              # starts API on http://localhost:5000
```

### 2) Frontend
```bash
cd frontend
npm install
npm run dev              # starts Vite on http://localhost:5173
```

### Seeded Accounts
| Role | Email | Password |
| --- | --- | --- |
| Registered User | `demo@traveltrove.com` | `Demo@1234` |
| Administrator | `admin@traveltrove.com` | `Admin@1234` |

## Running Tests & Verification
With the backend running on `http://localhost:5000`:
```bash
cd backend
npm test
```
Production frontend build check:
```bash
cd frontend
npm run build
```

## Notes & Design Choices
- **Theme / UI library**: No separate `styles.css` attachment was present in the repository. The app preserves its existing cohesive single-theme design system in [frontend/src/index.css](frontend/src/index.css) (deep teal `#1b6d82` + warm amber `#df5213`) with responsive layouts, keyboard focus rings, skip-to-content navigation, and ARIA roles/labels (WCAG 2.1 AA friendly).
- **Date validation**: Trip start dates cannot be before today (enforced on both client and server for itineraries, travel groups, and bookings).
- **External keys**: Replace the `RAZORPAY_*` values in `backend/.env` to enable live Razorpay payment checkout.
- **Role checks**: `adminMiddleware` queries the live `User` document on every protected admin request so role changes take effect immediately.




