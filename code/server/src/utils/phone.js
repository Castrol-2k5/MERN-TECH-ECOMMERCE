export function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '').replace(/^84(?=\d{9}$)/, '0');
}

export function buildPhoneVariants(rawPhone) {
  const cleaned = String(rawPhone || '').replace(/[\s.-]/g, '').trim();
  if (!cleaned) return [];

  const variants = new Set([cleaned]);
  if (cleaned.startsWith('0') && cleaned.length >= 9) {
    const tail = cleaned.slice(1);
    variants.add(`+84${tail}`);
    variants.add(`84${tail}`);
  } else if (cleaned.startsWith('+84') && cleaned.length >= 11) {
    const tail = cleaned.slice(3);
    variants.add(`0${tail}`);
    variants.add(`84${tail}`);
  } else if (cleaned.startsWith('84') && cleaned.length >= 10) {
    const tail = cleaned.slice(2);
    variants.add(`0${tail}`);
    variants.add(`+84${tail}`);
  }

  return Array.from(variants);
}
