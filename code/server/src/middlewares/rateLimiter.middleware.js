import rateLimit from 'express-rate-limit';
import { env } from '../config/environment.js';

const createLimiter = ({ windowMs, max, message, skipSuccessfulRequests = false }) => {
  if (env.NODE_ENV === 'development' || env.NODE_ENV === 'test') {
    return (req, res, next) => next();
  }

  return rateLimit({
    windowMs,
    max,
    skipSuccessfulRequests,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        statusCode: 429,
        errorCode: 'TOO_MANY_REQUESTS',
        message,
        errors: []
      });
    }
  });
};

export const loginRateLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  skipSuccessfulRequests: true,
  message: 'Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.'
});

export const otpRateLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Bạn đã gửi yêu cầu xác thực quá nhiều lần (tối đa 5 lần/15 phút). Vui lòng thử lại sau.'
});

export const refreshRateLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Quá nhiều yêu cầu làm mới phiên đăng nhập. Vui lòng thử lại sau ít phút.'
});

export const publicTrackRateLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Bạn đã tra cứu quá nhiều lần trong thời gian ngắn. Vui lòng thử lại sau.'
});

export const uploadRateLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Quá nhiều yêu cầu tải ảnh lên trong 15 phút. Vui lòng thử lại sau.'
});

export const lookupRateLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: 'Quá nhiều yêu cầu tra cứu khách hàng. Vui lòng thử lại sau.'
});

export const apiRateLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: 'Hệ thống nhận quá nhiều yêu cầu từ địa chỉ của bạn. Vui lòng thử lại sau ít phút.'
});

// Backward-compatible alias
export const authRateLimiter = otpRateLimiter;
