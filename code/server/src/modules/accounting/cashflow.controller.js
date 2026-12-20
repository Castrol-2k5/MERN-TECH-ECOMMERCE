import { catchAsync } from '../../utils/catchAsync.js';
import { sendSuccess } from '../../utils/response.js';
import { createSafeDeposit, getBranchCashflow } from './cashflow.service.js';

export class CashflowController {
  static getBranchCashflow = catchAsync(async (req, res) =>
      sendSuccess(res, { data: await getBranchCashflow(req.query, req.user) })
    );

  static createSafeDeposit = catchAsync(async (req, res) =>
      sendSuccess(res, {
        statusCode: 201,
        message: 'Đã ghi nhận phiếu nộp tiền từ két sắt ra ngân hàng.',
        data: { deposit: await createSafeDeposit(req.body, req.user) }
      })
    );
}
