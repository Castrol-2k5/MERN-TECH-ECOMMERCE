import { v2 as cloudinary } from 'cloudinary';
import { env } from './environment.js';
import { AppError } from '../utils/appError.js';

export const isCloudinaryConfigured = () =>
  Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true
  });
}

export const uploadBufferToCloudinary = (buffer, options = {}) =>
  new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'mern-tech-ecommerce/products',
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
        ...options
      },
      (error, result) => {
        if (error) {
          return reject(
            new AppError(
              `Lỗi tải ảnh lên Cloudinary: ${error.message || 'Không xác định'}`,
              502,
              'CLOUDINARY_UPLOAD_FAILED'
            )
          );
        }
        return resolve(result);
      }
    );

    uploadStream.end(buffer);
  });

export { cloudinary };

export function extractCloudinaryPublicId(value) {
  try {
    const url = new URL(value);
    if (url.origin !== 'https://res.cloudinary.com') return null;
    const [, cloud, ...rest] = url.pathname.split('/');
    if (cloud !== env.CLOUDINARY_CLOUD_NAME) return null;
    return rest.join('/').match(/^image\/upload\/(?:v\d+\/)?(mern-tech-ecommerce\/products\/[\w-]+)\.\w+$/)?.[1] || null;
  } catch {
    return null;
  }
}

export async function deleteFromCloudinary(id) {
  if (isCloudinaryConfigured() && /^mern-tech-ecommerce\/products\/[\w-]+$/.test(id)) {
    await cloudinary.uploader.destroy(id, { invalidate: true });
  }
}
