import mongoose from 'mongoose';
import { AsyncLocalStorage } from 'node:async_hooks';
import { AppError } from '../utils/appError.js';

mongoose.set('transactionAsyncLocalStorage', true);
const context = new AsyncLocalStorage();
const capabilities = new WeakMap();
const active = new Set();

// Explicit session options override Mongoose's async context, even if null.
export const currentSession = () => context.getStore()?.session ?? null;

async function supportsTransactions(db) {
  const { setName, msg, logicalSessionTimeoutMinutes } = await db.admin().command({ hello: 1 });
  return logicalSessionTimeoutMinutes != null && Boolean(setName || msg === 'isdbgrid');
}

export async function withTransactionIfSupported(operation) {
  const parent = context.getStore();
  if (parent) return operation(parent.session);
  const { db } = mongoose.connection;
  if (!capabilities.has(db)) {
    capabilities.set(db, supportsTransactions(db).catch((error) => {
      capabilities.delete(db);
      throw error;
    }));
  }
  const run = (session) => context.run({ session, keys: new Set() }, () => operation(session));
  return await capabilities.get(db) ? mongoose.connection.transaction(run) : run(null);
}

// Nested operations share a transaction. Standalone MongoDB only supports local exclusion.
export function runMutation(key, operation) {
  return withTransactionIfSupported(async (session) => {
    const { keys } = context.getStore();
    if (keys.has(key)) return operation(session);
    if (!session && active.has(key)) throw new AppError('Dữ liệu đang được cập nhật', 409, 'WRITE_CONFLICT');
    if (!session) active.add(key);
    keys.add(key);
    try {
      return await operation(session);
    } finally {
      keys.delete(key);
      if (!session) active.delete(key);
    }
  });
}
