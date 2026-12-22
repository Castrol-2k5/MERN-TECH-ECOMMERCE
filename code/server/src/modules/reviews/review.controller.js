import { listProductReviews, saveProductReview } from './productReview.service.js';
import { ReviewService } from './review.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendSuccess } from '../../utils/response.js';

export class ReviewController {
  static createReview = catchAsync(async (req, res) => {
    const review = await ReviewService.createReview(req.user.id, req.body);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Cảm ơn bạn đã gửi đánh giá trải nghiệm mua hàng!',
      data: { review }
    });
  });

  static getMyReviews = catchAsync(async (req, res) => {
    const result = await ReviewService.getMyReviews(req.user.id);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Lấy danh sách đánh giá cá nhân thành công',
      data: result
    });
  });

  static getBranchReviews = catchAsync(async (req, res) => {
    const targetBranchId = req.scopedBranchId || req.query.branchId || null;
    const result = await ReviewService.getBranchReviews(targetBranchId, req.query);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Lấy danh sách đánh giá chi nhánh thành công',
      data: {
        reviews: result.reviews,
        summary: result.summary
      },
      meta: result.pagination
    });
  });

  static getProductReviews = catchAsync(async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const result = await listProductReviews(req.params.productId, req.user, req.query);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Lấy đánh giá sản phẩm thành công',
      data: result
    });
  });

  static saveProductReview = catchAsync(async (req, res) => {
    const edit = req.method === 'PATCH';
    await saveProductReview(req.params.productId, req.user.id, req.body, edit);
    return sendSuccess(res, {
      statusCode: edit ? 200 : 201,
      message: edit ? 'Đã cập nhật đánh giá.' : 'Cảm ơn bạn đã đánh giá sản phẩm!'
    });
  });
}
