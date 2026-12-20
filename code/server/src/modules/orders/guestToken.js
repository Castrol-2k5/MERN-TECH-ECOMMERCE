import crypto from 'node:crypto';
import { env } from '../../config/environment.js';

export function guestToken(order) {
  return crypto.createHmac('sha256', env.JWT_SECRET).update('vnpay:' + order._id).digest('hex');
}
