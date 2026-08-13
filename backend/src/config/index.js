import dotenv from 'dotenv';

// Load variables from backend/.env into process.env.
// Copy .env.example -> .env and fill in real values.
dotenv.config();

const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,

  // Database
  mongoUri: process.env.MONGO_URI || '',

  // Auth (not wired up yet)
  jwtSecret: process.env.JWT_SECRET || '',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || '',

  // Third-party integrations (not wired up yet)
  twilio: {
    sid: process.env.TWILIO_SID || '',
    authToken: process.env.TWILIO_AUTH_TOKEN || '',
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
  },
  geminiApiKey: process.env.GEMINI_API_KEY || '',
};

export default config;