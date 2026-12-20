import { ZodError } from 'zod';
import { AppError } from '../utils/appError.js';
import { sendError } from '../utils/response.js';
import { env } from '../config/environment.js';

const mapMulterError = (err) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return new AppError('Dung lượng ảnh vượt quá giới hạn cho phép (tối đa 5MB/ảnh).', 400, 'FILE_TOO_LARGE');
  }
  if (err.code === 'LIMIT_FILE_COUNT') {
    return new AppError('Số lượng ảnh tải lên vượt quá giới hạn (tối đa 10 ảnh/lần).', 400, 'TOO_MANY_FILES');
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return new AppError('Trường tệp tin tải lên không hợp lệ.', 400, 'UNEXPECTED_FILE_FIELD');
  }
  return new AppError(err.message || 'Lỗi tải lên tệp tin.', 400, 'FILE_UPLOAD_ERROR');
};

export const globalErrorHandler = (err, req, res, _next) => {
  let error = err instanceof AppError ? err : { ...err, message: err?.message, name: err?.name, stack: err?.stack };

  // Handle Zod Validation Errors thrown directly outside validateDto middleware
  if (err instanceof ZodError || err?.name === 'ZodError') {
    const issues = Array.isArray(err.issues) ? err.issues : Array.isArray(err.errors) ? err.errors : [];
    const formattedErrors = issues.map((issue) => ({
      field: Array.isArray(issue.path) ? issue.path.join('.') : '',
      message: issue.message
    }));
    error = new AppError('Dữ liệu đầu vào không hợp lệ.', 400, 'VALIDATION_ERROR', formattedErrors);
  }

  // Handle Multer upload errors
  if (err?.name === 'MulterError') {
    error = mapMulterError(err);
  }

  // Handle malformed JSON body syntax errors
  if (err?.type === 'entity.parse.failed') {
    error = new AppError('Nội dung JSON gửi lên không hợp lệ.', 400, 'INVALID_JSON');
  }

  // Handle Mongoose Bad ObjectId (CastError)
  if (err?.name === 'CastError') {
    const message = `Không tìm thấy tài nguyên với ID: ${err.value}`;
    error = new AppError(message, 404, 'RESOURCE_NOT_FOUND');
  }

  // Handle Mongoose Duplicate Key Error (E11000)
  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'trường dữ liệu';
    const value = err.keyValue ? err.keyValue[field] : '';
    const message = `Giá trị '${value}' cho '${field}' đã tồn tại trong hệ thống.`;
    error = new AppError(message, 409, 'DUPLICATE_KEY_ERROR', [{ field, message }]);
  }

  // Handle Mongoose Validation Error (guard err.errors to avoid crashing on third-party ValidationError)
  if (err?.name === 'ValidationError' && err?.errors && typeof err.errors === 'object') {
    const errors = Object.values(err.errors).map((val) => ({
      field: val?.path || '',
      message: val?.message || 'Giá trị không hợp lệ'
    }));
    const message = 'Dữ liệu không đáp ứng quy tắc kiểm tra tính hợp lệ.';
    error = new AppError(message, 400, 'VALIDATION_ERROR', errors);
  }

  // Handle JWT Errors
  if (err?.name === 'JsonWebTokenError') {
    error = new AppError('Token không hợp lệ. Vui lòng đăng nhập lại.', 401, 'UNAUTHORIZED');
  }

  if (err?.name === 'TokenExpiredError') {
    error = new AppError('Token đã hết hạn. Vui lòng đăng nhập lại.', 401, 'TOKEN_EXPIRED');
  }

  const statusCode = error.statusCode || 500;
  const errorCode = error.errorCode || 'INTERNAL_SERVER_ERROR';
  const isOperational = Boolean(error.isOperational);
  const errors = error.errors || [];

  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    console.error('[Server Error]', {
      method: req.method,
      path: req.originalUrl,
      statusCode,
      errorCode,
      message: err?.message,
      stack: err?.stack
    });
  }

  const message =
    env.NODE_ENV === 'production' && statusCode >= 500 && !isOperational
      ? 'Lỗi máy chủ nội bộ. Vui lòng thử lại sau.'
      : error.message || 'Lỗi máy chủ nội bộ';

  return sendError(res, {
    statusCode,
    errorCode,
    message,
    errors
  });
};
