# TravelTrove

TravelTrove is a full-stack travel planning app built with the MERN stack. It supports destination discovery, itinerary creation, AI-assisted itinerary generation, favorites, and chat-style travel planning workflows.

## Stack

| Layer | Tech |
| --- | --- |
| Frontend | Vite, React, React Router, TailwindCSS |
| Backend | Node.js, Express, MongoDB, Mongoose |
| AI | Google Gemini via the Google Generative AI SDK |
| Auth | JWT-based authentication |
| Payments | Razorpay integration hooks |

## Key features

- User signup/login and protected routes
- Destination and package browsing
- Itinerary creation and editing
- AI-powered itinerary generation from destination, trip length, budget, and interests
- Favoriting/unfavoriting itineraries
- Public itinerary listing by destination
- Chat and review summarization endpoints
- Backend rate limiting for AI generation requests
- Friendly API status endpoint

## Current implementation status

The project is now functional for the primary travel planning flow:

- Backend API runs on port 5000
- Frontend runs on port 5173
- MongoDB models and routes are wired up for destinations, itineraries, favorites, users, reviews, and chat
- AI endpoint is protected and rate-limited
- Itinerary generation validates structured output and returns a complete day-by-day plan
- Users can favorite and unfavorite saved itineraries from the itinerary detail page
- Real destination/place seed data is included for Dubai-based travel examples

## Prerequisites

- Node.js 20.19+ or 22.12+
- npm
- MongoDB instance or MongoDB Atlas connection
- Google Gemini API key

## Project structure

```text
travel-trove/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   └── ...
├── frontend/
│   ├── src/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── ...
├── README.md
├── .gitignore
└── package.json
```

## Local setup

Run both the backend and frontend in separate terminals.

### 1) Backend

```bash
cd backend
npm install
copy .env.example .env   # or cp .env.example .env on macOS/Linux
npm run dev
```

Required environment variables in `backend/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_uri
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_refresh_secret
GEMINI_API_KEY=your_gemini_api_key
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

Verify the backend is running:

```bash
curl http://localhost:5000/
```

Expected response:

```json
{"message":"TravelTrove API is running successfully."}
```

### 2) Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the app in a normal browser such as Chrome or Edge at:

```text
http://localhost:5173
```

> Using the VS Code embedded browser may not behave like a real browser for external links or redirects. Opening the app in the default OS browser is recommended.

## AI itinerary generation

The AI generation flow uses the Gemini API to create a structured itinerary plan based on:

- destination
- number of days
- budget
- travel interests

Protected route:

```http
POST /api/ai/generate-itinerary
```

This route requires authentication and enforces hourly AI rate limiting. The request body typically looks like:

```json
{
  "destinationId": "64d123...",
  "days": 4,
  "budget": 2500,
  "interests": ["beaches", "food", "culture"]
}
```

## Main API routes

### Auth

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/auth/refresh`

### Itineraries

- `POST /api/itineraries`
- `GET /api/itineraries/mine`
- `GET /api/itineraries/favorites`
- `GET /api/itineraries/:id`
- `PUT /api/itineraries/:id`
- `DELETE /api/itineraries/:id`
- `POST /api/itineraries/:id/favorite`

### AI

- `POST /api/ai/generate-itinerary`
- `POST /api/ai/chat`
- `POST /api/ai/summarize-reviews`

### Health

- `GET /api/health`

## Database and seed data

The backend includes seed scripts to populate destinations, places, packages, and sample trip data. The app currently includes realistic Dubai-related place data and travel examples to help validate the UI and AI flow.

Run the seed script:

```bash
cd backend
npm run seed
```

## Build verification

Production frontend build check:

```bash
cd frontend
npm run build
```

## Notes

- The app uses real backend data and protected route logic for itinerary saving and favorites.
- The AI service uses Gemini and validates the structured itinerary response before returning it.
- Links that open external pages are best tested in the system browser rather than the VS Code integrated browser.

## Future improvements

- Advanced itinerary sharing and collaboration
- More polished trip recommendations and filtering
- Better AI model tuning and richer place metadata
- Payment and booking flows for packages and experiences
