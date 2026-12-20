export const CENTRALIZED_PAYMENT_METHODS = new Set(['VNPAY', 'STRIPE', 'BANK_TRANSFER']);

export const REVENUE_MATCH = {
  $or: [
    { orderStatus: { $in: ['COMPLETED', 'PARTIALLY_RETURNED'] } },
    { paymentStatus: 'PAID', orderStatus: { $nin: ['CANCELLED', 'RETURNED'] } }
  ]
};

export const UNIT_COST = { $cond: [
  { $gt: ['$items.costPrice', 0] }, '$items.costPrice',
  { $floor: { $add: [0.5, { $multiply: [{ $ifNull: ['$items.unitPrice', 0] }, 0.78] }] } }
] };

export function allocatedExpense(expense, start, end) {
  if (!start || !end) return Number(expense.amount);
  const [year, month] = expense.monthKey.split('-').map(Number);
  const first = Date.UTC(year, month - 1, 1, -7);
  const next = Date.UTC(year, month, 1, -7);
  const overlap = Math.max(0, Math.min(+end + 1, next) - Math.max(+start, first));
  return Math.round(expense.amount * overlap / (next - first));
}
