export function countBanknotes(amount, denominations) {
  let remaining = Math.max(0, Math.floor(amount));
  const counts = {};
  for (const value of [...denominations].sort((a, b) => b - a)) {
    counts[value] = Math.floor(remaining / value);
    remaining %= value;
  }
  return counts;
}
