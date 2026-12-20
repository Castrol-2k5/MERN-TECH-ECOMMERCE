import { LoyaltyController } from './loyalty.controller.js';
import { Router } from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import { authorize } from '../../middlewares/rbac.middleware.js';
import { validateDto } from '../../middlewares/validate.middleware.js';
import { USER_ROLES } from '../users/user.model.js';
import {
  loyaltyAccountsQuerySchema,
  loyaltyAdjustPointsSchema,
  loyaltyProgramSchema,
  loyaltyRedemptionSchema,
  loyaltyRewardParamsSchema,
  loyaltyRewardSchema,
  loyaltyWalletQuerySchema
} from './loyalty.dto.js';

const router = Router();
router.get('/program', LoyaltyController.getPublicProgram);

router.use(protect);

router.get('/wallet', authorize(USER_ROLES.CUSTOMER), validateDto(loyaltyWalletQuerySchema, 'query'),
  LoyaltyController.getWallet);

router.post('/redeem', authorize(USER_ROLES.CUSTOMER), validateDto(loyaltyRedemptionSchema),
  LoyaltyController.redeem);

const admin = Router();
admin.use(authorize(USER_ROLES.SUPER_ADMIN));
admin.get('/', LoyaltyController.listAdmin);
admin.put('/program', validateDto(loyaltyProgramSchema),
  LoyaltyController.updateProgram);
admin.post('/rewards', validateDto(loyaltyRewardSchema),
  LoyaltyController.createReward);
admin.put('/rewards/:id', validateDto(loyaltyRewardParamsSchema, 'params'), validateDto(loyaltyRewardSchema),
  LoyaltyController.updateReward);
admin.delete('/rewards/:id', validateDto(loyaltyRewardParamsSchema, 'params'),
  LoyaltyController.deleteReward);
admin.get('/accounts', validateDto(loyaltyAccountsQuerySchema, 'query'),
  LoyaltyController.listAccounts);
admin.post('/accounts/:id/adjust', validateDto(loyaltyRewardParamsSchema, 'params'), validateDto(loyaltyAdjustPointsSchema),
  LoyaltyController.adjustPoints);
router.use('/admin', admin);

export default router;
