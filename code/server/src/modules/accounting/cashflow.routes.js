import { CashflowController } from './cashflow.controller.js';
import { Router } from 'express';
import { querySchema, safeDepositSchema } from './cashflow.dto.js';
import { authorize } from '../../middlewares/rbac.middleware.js';
import { protect } from '../../middlewares/auth.middleware.js';
import { validateDto } from '../../middlewares/validate.middleware.js';
import { USER_ROLES } from '../users/user.model.js';

const router = Router();
router.get(
  '/',
  protect,
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
  validateDto(querySchema, 'query'),
  CashflowController.getBranchCashflow
);

router.post(
  '/deposits',
  protect,
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER),
  validateDto(safeDepositSchema),
  CashflowController.createSafeDeposit
);

export default router;
