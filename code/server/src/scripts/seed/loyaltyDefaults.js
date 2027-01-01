import { LOYALTY_DEFAULTS, LOYALTY_PROGRAM_ID } from '../../modules/loyalty/loyalty.model.js';

export function demoProgram(now = new Date()) {
  // Use the same local calendar as atOffset() in the sales seed, including on UTC runners.
  const startedAt = new Date(now);
  startedAt.setDate(startedAt.getDate() - 6);
  startedAt.setHours(0, 0, 0, 0);
  const { spendPerPoint, minOrderAmount } = LOYALTY_DEFAULTS;
  return {
    _id: LOYALTY_PROGRAM_ID, enabled: true, spendPerPoint, minOrderAmount, startedAt,
    policies: [{ startedAt, endedAt: null, spendPerPoint, minOrderAmount }]
  };
}

export const demoRewards = [50000, 100000, 250000, 500000, 1000000].map(discountAmount => ({
  name: `Voucher TechOne ${discountAmount.toLocaleString('vi-VN')}đ`,
  description: '',
  discountAmount,
  pointsCost: discountAmount / 500,
  minOrderAmount: discountAmount * 20,
  validityDays: discountAmount === 1000000 ? 60 : discountAmount === 500000 ? 45 : 30,
  enabled: true
}));
