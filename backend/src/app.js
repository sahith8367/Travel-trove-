import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

import config from './config/index.js';
import routes from './routes/index.js';
import paymentWebhookRoutes from './routes/payment.webhook.routes.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();

// Global rate limiter: 1000 req / 15 min / IP in dev (200 in production).
// Applied before all routes.
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.env === 'production' ? 200 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests, please try again later.' },
});

app.use(helmet());
app.use(cors({ origin: config.frontendUrl || 'http://localhost:5173', credentials: true }));
app.use(cookieParser());

// Webhook route registered BEFORE express.json() AND before the global rate limiter.
// Raw bytes must reach Razorpay signature verification untouched.
// Excluding webhooks from rate limiting also prevents Razorpay retries from being blocked.
app.use('/api/payments', paymentWebhookRoutes);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Global rate limiter: 100 req / 15 min / IP.
// Sits after the webhook mount so Razorpay callbacks are not subject to it.
app.use(globalLimiter);

if (config.env !== 'test') {
  app.use(morgan('dev'));
}

app.get('/', (_req, res) => {
  res.status(200).json({
    name: 'TravelTrove API',
    status: 'ok',
    environment: config.env,
    message: 'Use the frontend app at http://localhost:5173 or hit /api routes.',
  });
});

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
