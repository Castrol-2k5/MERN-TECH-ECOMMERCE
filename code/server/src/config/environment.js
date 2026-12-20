import dotenv from 'dotenv';
dotenv.config();

const DEFAULT_JWT_SECRET = 'super_secret_jwt_key_tech_store_2026_very_secure_min_32_chars';
const DEFAULT_VNPAY_HASH_SECRET = 'SECRETKEYVNPAY2026';
const DEFAULT_VNPAY_TMN_CODE = 'DEMOVNPAY';
const DEFAULT_MONGODB_URI = 'mongodb://localhost:27017/mern_omnichannel_db';

export const normalizeOrigin = (url) => String(url || '').trim().replace(/\/+$/, '');

const parseCorsOrigins = (rawOrigins, primaryClientUrl) => {
  const list = String(rawOrigins || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
  const normalizedClient = normalizeOrigin(primaryClientUrl);
  if (normalizedClient && !list.includes(normalizedClient)) {
    list.unshift(normalizedClient);
  }
  return list;
};

const clientUrl = normalizeOrigin(process.env.CLIENT_URL || 'http://localhost:5173');

export const env = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  API_PREFIX: process.env.API_PREFIX || '/api/v1',
  CLIENT_URL: clientUrl,
  CORS_ORIGINS: parseCorsOrigins(process.env.CORS_ORIGINS, clientUrl),
  MONGODB_URI: process.env.MONGODB_URI || DEFAULT_MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET || DEFAULT_JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '15m',
  BCRYPT_SALT_ROUNDS: parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 10,
  LOG_LEVEL: process.env.LOG_LEVEL || 'debug',
  VNPAY_TMN_CODE: process.env.VNPAY_TMN_CODE || DEFAULT_VNPAY_TMN_CODE,
  VNPAY_HASH_SECRET: process.env.VNPAY_HASH_SECRET || DEFAULT_VNPAY_HASH_SECRET,
  VNPAY_URL: process.env.VNPAY_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
  VNPAY_RETURN_URL: process.env.VNPAY_RETURN_URL || 'http://localhost:5000/api/v1/orders/vnpay-return',
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  SMTP_HOST: process.env.SMTP_HOST || 'smtp.gmail.com',
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_USER: (process.env.SMTP_USER || '').trim(),
  SMTP_PASS: (process.env.SMTP_PASS || '').trim(),
  MAIL_FROM_ADDRESS: process.env.MAIL_FROM_ADDRESS || process.env.SMTP_USER || 'noreply@techone.vn',
  MAIL_FROM_NAME: (process.env.MAIL_FROM_NAME || 'TechOne Vietnam').replace(/"/g, '')
};

export const validateProductionEnv = (config = env) => {
  if (config.NODE_ENV !== 'production') return;

  const issues = [];

  if (!config.MONGODB_URI || config.MONGODB_URI === DEFAULT_MONGODB_URI) {
    issues.push('MONGODB_URI phải được cấu hình tới MongoDB Atlas trong môi trường production.');
  }

  if (!config.JWT_SECRET || config.JWT_SECRET === DEFAULT_JWT_SECRET || config.JWT_SECRET.length < 32) {
    issues.push('JWT_SECRET phải có tối thiểu 32 ký tự và không được dùng giá trị mặc định.');
  }

  if (!config.CLIENT_URL || /^https?:\/\/localhost(?::\d+)?$/i.test(config.CLIENT_URL)) {
    issues.push('CLIENT_URL phải trỏ tới domain Frontend thật (Vercel) trong môi trường production.');
  }

  if (!config.VNPAY_HASH_SECRET || config.VNPAY_HASH_SECRET === DEFAULT_VNPAY_HASH_SECRET) {
    issues.push('VNPAY_HASH_SECRET không được dùng giá trị mặc định trong môi trường production.');
  }

  if (!config.CLOUDINARY_CLOUD_NAME || !config.CLOUDINARY_API_KEY || !config.CLOUDINARY_API_SECRET) {
    issues.push('Thiếu cấu hình CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET cho môi trường production.');
  }

  if (issues.length > 0) {
    throw new Error(`[ENV VALIDATION FAILED]\n- ${issues.join('\n- ')}`);
  }
};
