import mongoose from 'mongoose';
import { env } from './environment.js';

let listenersRegistered = false;

export const connectDB = async () => {
  try {
    if (!listenersRegistered && env.NODE_ENV !== 'test') {
      mongoose.connection.on('error', (err) => {
        console.error(`[MongoDB] Runtime connection error: ${err.message}`);
      });
      mongoose.connection.on('disconnected', () => {
        console.warn('[MongoDB] Connection disconnected.');
      });
      mongoose.connection.on('reconnected', () => {
        console.info('[MongoDB] Connection reconnected.');
      });
      listenersRegistered = true;
    }

    const conn = await mongoose.connect(env.MONGODB_URI, {
      autoIndex: env.NODE_ENV !== 'production',
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 20
    });

    console.log(`[MongoDB] Connected successfully to host: ${conn.connection.host}, database: ${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`[MongoDB] Connection error: ${error.message}`);
    process.exit(1);
  }
};
