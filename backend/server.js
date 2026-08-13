import app from './src/app.js';
import config from './src/config/index.js';
import connectDB from './src/config/db.js';
import { initSocket } from './src/config/socket.js';

await connectDB();

const server = app.listen(config.port, () => {
  console.log(`TravelTrove API listening on http://localhost:${config.port} (${config.env})`);
  console.log(`Health check: http://localhost:${config.port}/api/health`);
});

initSocket(server);

// Fail loudly instead of dying silently.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
  server.close(() => process.exit(1));
});

const shutdown = (signal) => {
  console.log(`\n${signal} received, shutting down.`);
  server.close(() => process.exit(0));
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));