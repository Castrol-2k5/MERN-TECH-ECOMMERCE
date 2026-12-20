import { DeliveryController } from './delivery.controller.js';
import { Router } from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import { authorize } from '../../middlewares/rbac.middleware.js';
import { validateDto } from '../../middlewares/validate.middleware.js';
import { USER_ROLES } from '../users/user.model.js';
import {
  deliveryAssignSchema,
  deliveryConfirmSchema,
  deliveryFailSchema,
  deliveryIdSchema,
  deliveryQuerySchema,
  deliveryRemitSchema,
  deliveryReturnSchema
} from './delivery.dto.js';

const router = Router();
const { STAFF, BRANCH_MANAGER, SUPER_ADMIN, SHIPPER } = USER_ROLES;
const coordinate = authorize(STAFF, BRANCH_MANAGER, SUPER_ADMIN);
const manageMoney = authorize(BRANCH_MANAGER, SUPER_ADMIN);
const ownJobs = authorize(SHIPPER);
const validateId = validateDto(deliveryIdSchema, 'params');

router.use(protect, authorize(STAFF, BRANCH_MANAGER, SUPER_ADMIN, SHIPPER));

router.get('/', validateDto(deliveryQuerySchema, 'query'), DeliveryController.list);
router.get('/ready-orders', coordinate, validateDto(deliveryQuerySchema, 'query'), DeliveryController.readyOrders);
router.get('/shippers', coordinate, validateDto(deliveryQuerySchema, 'query'), DeliveryController.shippers);
router.post('/assign', coordinate, validateDto(deliveryAssignSchema), DeliveryController.assign);
router.patch('/:id/start', ownJobs, validateId, DeliveryController.start);
router.patch('/:id/fail', authorize(SHIPPER, BRANCH_MANAGER, SUPER_ADMIN), validateId, validateDto(deliveryFailSchema), DeliveryController.fail);
router.patch('/:id/confirm', ownJobs, validateId, validateDto(deliveryConfirmSchema), DeliveryController.confirm);
router.patch('/:id/return', coordinate, validateId, validateDto(deliveryReturnSchema), DeliveryController.receiveReturn);
router.patch('/:id/remit', manageMoney, validateId, validateDto(deliveryRemitSchema), DeliveryController.remit);

export default router;
