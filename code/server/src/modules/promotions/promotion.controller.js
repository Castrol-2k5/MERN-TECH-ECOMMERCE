import { catchAsync } from '../../utils/catchAsync.js';
import { sendSuccess } from '../../utils/response.js';
import { PromotionService } from './promotion.service.js';

export class PromotionController {
  static listCampaigns = catchAsync(async (_req, res) =>
    sendSuccess(res, { data: { campaigns: await PromotionService.activeCampaigns() } })
  );

  static listPosOffers = catchAsync(async (req, res) =>
    sendSuccess(res, { data: { offers: await PromotionService.activePosOffers(req.query.branchId, req.user) } })
  );

  static quote = catchAsync(async (req, res) => {
    const quote = await PromotionService.quoteCart(req.body, req.user);
    return sendSuccess(res, { data: { quote } });
  });

  static listAdmin = catchAsync(async (req, res) =>
    sendSuccess(res, { data: await PromotionService.list(req.query) })
  );

  static create = catchAsync(async (req, res) => {
    const promotion = await PromotionService.save(req.body, req.user);
    return sendSuccess(res, { statusCode: 201, data: { promotion } });
  });

  static update = catchAsync(async (req, res) => {
    const promotion = await PromotionService.save(req.body, req.user, req.params.id);
    return sendSuccess(res, { data: { promotion } });
  });

  static usage = catchAsync(async (req, res) =>
    sendSuccess(res, { data: await PromotionService.usage(req.params.id, req.query) })
  );

  static remove = catchAsync(async (req, res) =>
    sendSuccess(res, { data: await PromotionService.deleteDraft(req.params.id, req.user) })
  );
}
