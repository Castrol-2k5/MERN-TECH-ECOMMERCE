import { Router } from 'express';
import { AuthController } from './auth.controller.js';
import {
  registerSchema,
  sendRegisterOtpSchema,
  verifyRegisterOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema
} from './auth.dto.js';
import { validateDto } from '../../middlewares/validate.middleware.js';
import { protect } from '../../middlewares/auth.middleware.js';
import {
  loginRateLimiter,
  otpRateLimiter,
  refreshRateLimiter
} from '../../middlewares/rateLimiter.middleware.js';

const router = Router();

// Public auth routes with endpoint-specific rate limiting
router.post('/register', otpRateLimiter, validateDto(registerSchema), AuthController.register);
router.post('/register/send-otp', otpRateLimiter, validateDto(sendRegisterOtpSchema), AuthController.sendRegisterOtp);
router.post('/register/verify-otp', otpRateLimiter, validateDto(verifyRegisterOtpSchema), AuthController.verifyRegisterOtp);
router.post('/login', loginRateLimiter, validateDto(loginSchema), AuthController.login);
router.post('/forgot-password', otpRateLimiter, validateDto(forgotPasswordSchema), AuthController.forgotPassword);
router.post('/reset-password', otpRateLimiter, validateDto(resetPasswordSchema), AuthController.resetPassword);

// Token management & session routes
router.post('/refresh-token', refreshRateLimiter, AuthController.refreshToken);
router.post('/logout', refreshRateLimiter, AuthController.logout);

// Protected routes
router.post('/logout-all', protect, AuthController.logoutAll);
router.get('/me', protect, AuthController.getMe);

export default router;
