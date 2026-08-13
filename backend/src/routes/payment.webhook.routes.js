import { Router } from 'express';
import express from 'express';
import { handleWebhook } from '../controllers/bookingController.js';

const router = Router();

// express.raw() delivers req.body as a Buffer so the HMAC-SHA256
// signature can be computed over the unmodified bytes.
// This router is mounted in app.js BEFORE express.json() intentionally.
router.post('/webhook', express.raw({ type: 'application/json' }), handleWebhook);

export default router;
