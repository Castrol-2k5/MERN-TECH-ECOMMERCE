import mongoose from 'mongoose';
import app from './app.js';
import { env, validateProductionEnv } from './config/environment.js';
import { connectDB } from './config/db.js';
import { OrderService } from './modules/orders/order.service.js';

let activeServer = null;
let checkoutTimer = null;
let shuttingDown = false;

const gracefulShutdown = async (signal, exitCode = 0) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[${signal}] Shutting down gracefully...`);

  if (checkoutTimer) {
    clearInterval(checkoutTimer);
    checkoutTimer = null;
  }

  const forceTimer = setTimeout(() => {
    console.error('[Shutdown] Forced exit after 10s grace period.');
    process.exit(1);
  }, 10_000);
  forceTimer.unref();

  try {
    if (activeServer) {
      await new Promise((resolve) => activeServer.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    console.log('[Shutdown] HTTP server and MongoDB connection closed cleanly.');
    process.exit(exitCode);
  } catch (err) {
    console.error('[Shutdown] Error closing resources:', err?.message || err);
    process.exit(1);
  }
};

// Top-level process safety handlers
process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT EXCEPTION] Shutting down...', err?.name, err?.message);
  console.error(err?.stack);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  console.error('[UNHANDLED REJECTION] Shutting down server...', err?.name, err?.message);
  void gracefulShutdown('UNHANDLED_REJECTION', 1);
});

process.on('SIGTERM', () => {
  void gracefulShutdown('SIGTERM', 0);
});

process.on('SIGINT', () => {
  void gracefulShutdown('SIGINT', 0);
});

// Connect to Database and start server
const startServer = async () => {
  validateProductionEnv();
  await connectDB();

  activeServer = app.listen(env.PORT, () => {
    console.log(`[Server] Running in ${env.NODE_ENV} mode on port ${env.PORT}`);
    console.log(`[Server] API Prefix: ${env.API_PREFIX}`);
  });

  let expiringCheckouts = false;
  const runExpireCheckouts = async () => {
    if (expiringCheckouts) return;
    expiringCheckouts = true;
    try {
      await OrderService.expireUnpaidCheckouts();
    } catch (error) {
      console.error('[Checkout] Chưa xử lý được đơn đã hết hạn', error.message);
    } finally {
      expiringCheckouts = false;
    }
  };

  // Run immediately once on startup (handles Render wake-up after sleep) then every 60s
  void runExpireCheckouts();
  checkoutTimer = setInterval(runExpireCheckouts, 60_000);
  checkoutTimer.unref();
  activeServer.on('close', () => {
    if (checkoutTimer) {
      clearInterval(checkoutTimer);
      checkoutTimer = null;
    }
  });
};

startServer().catch((err) => {
  console.error('[Startup Failed]', err?.message || err);
  process.exit(1);
});
