import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { AppError } from '../utils/appError.js';
import { hasValidImageMagicBytes } from '../utils/validators.js';
import { isCloudinaryConfigured } from '../config/cloudinary.js';

const UPLOAD_DIR = path.resolve('uploads', 'products');

const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const extMap = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp'
    };
    const ext = extMap[file.mimetype] || path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const rand = Math.random().toString(36).slice(2, 8);
    cb(null, `prod-${Date.now()}-${rand}${ext}`);
  }
});

// Dùng RAM (memoryStorage) khi upload lên Cloudinary; fallback diskStorage khi chưa cấu hình key ở local
const storage = isCloudinaryConfigured() ? multer.memoryStorage() : diskStorage;

const fileFilter = (_req, file, cb) => {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError('Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WebP.', 400, 'INVALID_IMAGE_TYPE'), false);
  }
};

const multerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB / ảnh
    files: 10 // Tối đa 10 ảnh / lần upload
  }
}).array('images', 10);

const readFileHeader = (file) => {
  if (Buffer.isBuffer(file.buffer)) {
    return file.buffer.subarray(0, 12);
  }
  if (file.path && fs.existsSync(file.path)) {
    const fd = fs.openSync(file.path, 'r');
    try {
      const buf = Buffer.alloc(12);
      const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
      return buf.subarray(0, bytesRead);
    } finally {
      fs.closeSync(fd);
    }
  }
  return null;
};

const cleanupDiskFiles = (files) => {
  for (const file of files) {
    if (file.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch {
        // Best-effort cleanup
      }
    }
  }
};

export const uploadProductImages = (req, res, next) => {
  multerUpload(req, res, (err) => {
    if (err) return next(err);

    const files = Array.isArray(req.files) ? req.files : [];
    for (const file of files) {
      const header = readFileHeader(file);
      if (!hasValidImageMagicBytes(header)) {
        cleanupDiskFiles(files);
        return next(
          new AppError(
            'Nội dung tệp tin không phải ảnh JPG, PNG hoặc WebP hợp lệ.',
            400,
            'INVALID_IMAGE_SIGNATURE'
          )
        );
      }
    }

    return next();
  });
};
