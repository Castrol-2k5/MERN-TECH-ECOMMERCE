import { catchAsync } from '../../utils/catchAsync.js';
import { sendSuccess } from '../../utils/response.js';
import { DeliveryService } from './delivery.service.js';

export class DeliveryController {
  static list = catchAsync(async (req, res) => {
    const data = await DeliveryService.list(req.query, req.user);
    return sendSuccess(res, { data });
  });

  static readyOrders = catchAsync(async (req, res) => {
    const data = await DeliveryService.readyOrders(req.query, req.user);
    return sendSuccess(res, { data });
  });

  static shippers = catchAsync(async (req, res) => {
    const shippers = await DeliveryService.shippers(req.query, req.user);
    return sendSuccess(res, { data: { shippers } });
  });

  static assign = catchAsync(async (req, res) => {
    const delivery = await DeliveryService.assign(req.body, req.user);
    return sendSuccess(res, { data: { delivery } });
  });

  static start = catchAsync(async (req, res) => {
    const delivery = await DeliveryService.start(req.params.id, req.user);
    return sendSuccess(res, { data: { delivery } });
  });

  static fail = catchAsync(async (req, res) => {
    const delivery = await DeliveryService.fail(req.params.id, req.body, req.user);
    return sendSuccess(res, { data: { delivery } });
  });

  static confirm = catchAsync(async (req, res) => {
    const delivery = await DeliveryService.confirm(req.params.id, req.body, req.user);
    return sendSuccess(res, { data: { delivery } });
  });

  static receiveReturn = catchAsync(async (req, res) => {
    const delivery = await DeliveryService.receiveReturn(req.params.id, req.body, req.user);
    return sendSuccess(res, { data: { delivery } });
  });

  static remit = catchAsync(async (req, res) => {
    const delivery = await DeliveryService.remit(req.params.id, req.body, req.user);
    return sendSuccess(res, { data: { delivery } });
  });
}
