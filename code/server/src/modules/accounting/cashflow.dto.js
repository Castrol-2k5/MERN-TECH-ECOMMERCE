import { z } from 'zod';

const date = z.string().date().optional();
export const querySchema = z.object({
  branchId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  from: date,
  to: date,
  account: z.enum(['DRAWER', 'BANK', 'GATEWAY', 'SAFE', 'SHIPPER', 'UNSPECIFIED', 'EXPENSE_REGISTER']).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25)
});

export const safeDepositSchema = z.object({
  branchId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  amount: z.coerce.number().int().min(1, 'Số tiền nộp ngân hàng phải lớn hơn 0'),
  bankReference: z.string().trim().min(3, 'Vui lòng nhập mã chứng từ/giấy nộp tiền ngân hàng').max(80),
  note: z.string().trim().max(300).optional(),
  depositedAt: z.string().datetime().optional()
});
