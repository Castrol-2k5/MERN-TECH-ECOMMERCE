import { PromotionController } from './promotion.controller.js';
import { Router } from 'express';
import { z } from 'zod';
import { optionalProtect, protect } from '../../middlewares/auth.middleware.js';
import { authorize } from '../../middlewares/rbac.middleware.js';
import { validateDto } from '../../middlewares/validate.middleware.js';
import { USER_ROLES } from '../users/user.model.js';
import { promotionIdSchema, promotionInputSchema, promotionListSchema, promotionQuoteSchema } from './promotion.dto.js';

const router = Router();
const validateId = validateDto(z.object({ id: promotionIdSchema }), 'params');

router.get('/campaigns', PromotionController.listCampaigns);

router.get(
  '/pos-offers',
  protect,
  authorize(USER_ROLES.STAFF, USER_ROLES.BRANCH_MANAGER, USER_ROLES.SUPER_ADMIN),
  PromotionController.listPosOffers
);

router.post('/quote', optionalProtect, validateDto(promotionQuoteSchema), PromotionController.quote);

router.use('/admin', protect, authorize(USER_ROLES.SUPER_ADMIN));
router.get('/admin', validateDto(promotionListSchema, 'query'), PromotionController.listAdmin);
router.post('/admin', validateDto(promotionInputSchema), PromotionController.create);
router.put('/admin/:id', validateId, validateDto(promotionInputSchema), PromotionController.update);
router.get('/admin/:id/usage', validateId, validateDto(promotionListSchema, 'query'), PromotionController.usage);
router.delete('/admin/:id', validateId, PromotionController.remove);

export default router;
