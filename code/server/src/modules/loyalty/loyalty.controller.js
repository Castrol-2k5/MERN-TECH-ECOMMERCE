import { catchAsync } from '../../utils/catchAsync.js';
import { sendSuccess } from '../../utils/response.js';
import { LoyaltyService } from './loyalty.service.js';

export class LoyaltyController {
  static getPublicProgram = catchAsync(async (_req, res) =>
    sendSuccess(res, { data: { program: await LoyaltyService.getPublicProgram() } })
  );

  static getWallet = catchAsync(async (req, res) => sendSuccess(res, { data: await LoyaltyService.getWallet(req.user.id, req.query) }));

  static redeem = catchAsync(async (req, res) => sendSuccess(res, {
      message: 'Đổi phần thưởng thành công.',
      data: { entry: await LoyaltyService.redeem(req.user.id, req.body) }
    }));

  static listAdmin = catchAsync(async (_req, res) => sendSuccess(res, { data: await LoyaltyService.listAdmin() }));

  static updateProgram = catchAsync(async (req, res) => sendSuccess(res, {
      message: 'Đã lưu chính sách điểm.',
      data: { program: await LoyaltyService.updateProgram(req.body, req.user) }
    }));

  static createReward = catchAsync(async (req, res) => sendSuccess(res, {
      statusCode: 201,
      message: 'Đã tạo phần thưởng.',
      data: { reward: await LoyaltyService.saveReward(null, req.body, req.user) }
    }));

  static updateReward = catchAsync(async (req, res) => sendSuccess(res, {
      message: 'Đã lưu phần thưởng.',
      data: { reward: await LoyaltyService.saveReward(req.params.id, req.body, req.user) }
    }));

  static deleteReward = catchAsync(async (req, res) => sendSuccess(res, {
      message: 'Đã xóa phần thưởng.',
      data: await LoyaltyService.deleteReward(req.params.id, req.user)
    }));

  static listAccounts = catchAsync(async (req, res) => sendSuccess(res, {
      data: await LoyaltyService.listAccounts(req.query)
    }));

  static adjustPoints = catchAsync(async (req, res) => sendSuccess(res, {
      message: 'Đã điều chỉnh điểm thành viên.',
      data: await LoyaltyService.adjustPoints(req.params.id, req.body, req.user)
    }));
}
