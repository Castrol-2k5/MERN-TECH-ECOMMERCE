import { ProductService } from './product.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendSuccess } from '../../utils/response.js';
import { deleteFromCloudinary, isCloudinaryConfigured, uploadBufferToCloudinary } from '../../config/cloudinary.js';

export class ProductController {
  static uploadImages = catchAsync(async (req, res) => {
    const files = Array.isArray(req.files) ? req.files : [];
    let urls = [];

    if (files.length > 0) {
      if (isCloudinaryConfigured()) {
        const uploads = await Promise.allSettled(
          files.map((file) => uploadBufferToCloudinary(file.buffer))
        );
        const uploaded = uploads.filter((item) => item.status === 'fulfilled').map((item) => item.value);
        const failed = uploads.find((item) => item.status === 'rejected');
        if (failed) {
          await Promise.allSettled(uploaded.map((item) => deleteFromCloudinary(item.public_id)));
          throw failed.reason;
        }
        urls = uploaded.map((item) => item.secure_url);
      } else {
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        urls = files.map((file) => `${baseUrl}/uploads/products/${file.filename}`);
      }
    }

    return sendSuccess(res, {
      statusCode: 201,
      message: `Tải lên thành công ${urls.length} hình ảnh`,
      data: { urls }
    });
  });

  static createProduct = catchAsync(async (req, res) => {
    const product = await ProductService.createProduct(req.body);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Tạo sản phẩm mới thành công',
      data: { product }
    });
  });

  static getAllProducts = catchAsync(async (req, res) => {
    const result = await ProductService.getAllProducts(req.query, req.user || null);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Lấy danh sách sản phẩm thành công',
      data: {
        products: result.products,
        availableBrands: result.availableBrands,
        availableAttributes: result.availableAttributes,
        categoryInfo: result.categoryInfo
      },
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
        availableBrands: result.availableBrands,
        availableAttributes: result.availableAttributes,
        categoryInfo: result.categoryInfo
      }
    });
  });

  static getRecommendations = catchAsync(async (req, res) => {
    const result = await ProductService.getRecommendations(req.query, req.user || null);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Lấy danh sách sản phẩm gợi ý mua kèm thành công',
      data: result
    });
  });

  static getProductBySlug = catchAsync(async (req, res) => {
    const product = await ProductService.getProductBySlug(req.params.slug, req.user || null);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Lấy chi tiết sản phẩm thành công',
      data: { product }
    });
  });

  static updateProduct = catchAsync(async (req, res) => {
    const product = await ProductService.updateProduct(req.params.id, req.body, req.user || null);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Cập nhật sản phẩm thành công',
      data: { product }
    });
  });

  static deleteProduct = catchAsync(async (req, res) => {
    await ProductService.deleteProduct(req.params.id);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Xóa sản phẩm thành công',
      data: {}
    });
  });
}
