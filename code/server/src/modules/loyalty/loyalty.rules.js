export const MAX_ORDER_POINTS = 1000;
export const MONTHLY_LIMIT = 2;

export function orderPoints(paid, policy) {
  return paid < policy.minOrderAmount ? 0
    : Math.min(MAX_ORDER_POINTS, Math.floor(paid / policy.spendPerPoint));
}

export function monthlyUses(entries, rewardId, now) {
  const month = date => new Date(date.getTime() + 7 * 3600000).toISOString().slice(0, 7);
  const current = month(now);
  return entries.filter(e => e.type === 'REDEEM' && String(e.rewardId) === String(rewardId)
    && month(e.createdAt) === current).length;
}

// Spend oldest points first. Returns cancel the matching order's points first.
export function expiredCredits(entries, now) {
  const cutoff = new Date(now);
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);
  if (!entries.some(e => e.type === 'EARN' && e.createdAt <= cutoff)) return [];
  const credits = [];
  let debt = 0;
  for (const entry of entries) {
    if (entry.points > 0) {
      const remaining = entry.points - debt;
      debt = Math.max(0, -remaining);
      if (remaining > 0) credits.push({ entry, remaining });
      continue;
    }
    let debit = -entry.points;
    const consume = credit => {
      const used = Math.min(debit, credit.remaining);
      credit.remaining -= used;
      debit -= used;
    };
    if (entry.orderId) {
      for (const credit of credits) {
        if (String(credit.entry.orderId) === String(entry.orderId)) consume(credit);
      }
    }
    for (const credit of credits) {
      if (!debit) break;
      consume(credit);
    }
    debt += debit;
  }
  return credits.filter(({ entry, remaining }) =>
    remaining && entry.type === 'EARN' && entry.orderId && entry.createdAt <= cutoff);
}
