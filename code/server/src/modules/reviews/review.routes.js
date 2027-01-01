import { Router } from 'express';
import { ReviewController } from './review.controller.js';
import { createReviewSchema, queryBranchReviewsSchema, productReviewBody, productReviewParams, productReviewQuery } from './review.dto.js';
import { validateDto } from '../../middlewares/validate.middleware.js';
import { protect, optionalProtect } from '../../middlewares/auth.middleware.js';
import { authorize, scopeBranch } from '../../middlewares/rbac.middleware.js';
import { USER_ROLES } from '../users/user.model.js';

const router = Router();

// Public: Lấy đánh giá thật theo sản phẩm
const productPath = '/product/:productId';
router.get(productPath, optionalProtect, validateDto(productReviewParams, 'params'),
  validateDto(productReviewQuery, 'query'), ReviewController.getProductReviews);

router.use(protect);
const writeReview = [
  authorize(USER_ROLES.CUSTOMER), validateDto(productReviewParams, 'params'),
  validateDto(productReviewBody), ReviewController.saveProductReview
];
router.post(productPath, ...writeReview);
router.patch(productPath, ...writeReview);

router.post('/', validateDto(createReviewSchema), ReviewController.createReview);
router.get('/my-reviews', ReviewController.getMyReviews);
router.get(
  '/branch',
  authorize(USER_ROLES.BRANCH_MANAGER, USER_ROLES.SUPER_ADMIN),
  scopeBranch,
  validateDto(queryBranchReviewsSchema, 'query'),
  ReviewController.getBranchReviews
);

export default router;
