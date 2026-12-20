import { randomBytes } from 'node:crypto';
import { vnTimestamp } from './vnTime.js';

export const docCode = (prefix, date) => `${prefix}-${vnTimestamp(date).slice(0, 8)}-${randomBytes(4).toString('hex').toUpperCase()}`;

export async function retryDuplicateCode(field, operation) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await operation(attempt);
    } catch (error) {
      if (attempt >= 2 || error.code !== 11000 || !error.keyPattern?.[field]) throw error;
    }
  }
}
