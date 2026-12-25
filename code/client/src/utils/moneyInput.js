const vnd = new Intl.NumberFormat('vi-VN');

export function displayAmount(value) {
  return value == null || value === '' ? '' : vnd.format(value);
}

// Keep the same number of digits to the right of the caret after regrouping.
export function editAmount(previous, text, caret, inputType) {
  let digits = text.replace(/\D/g, '');
  let right = text.slice(caret).replace(/\D/g, '').length;
  const old = previous.replace(/\D/g, '');
  if (digits === old && previous.length === text.length + 1 && previous[caret] === '.') {
    const backward = inputType === 'deleteContentBackward';
    if (backward || inputType === 'deleteContentForward') {
      const index = digits.length - right - Number(backward);
      digits = digits.slice(0, index) + digits.slice(index + 1);
      if (!backward) right--;
    }
  }
  digits = digits.replace(/^0+(?=\d)/, '');
  if (!Number.isSafeInteger(Number(digits))) return null;
  const formatted = displayAmount(digits);
  let position = formatted.length;
  while (position > 0 && right > 0) {
    if (formatted[--position] !== '.') right--;
  }
  if (formatted[position - 1] === '.') position--;
  return { digits, formatted, position };
}

export function amountError(value, min, max, step) {
  if (value == null || value === '') return '';
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 0) return 'Vui lòng nhập số tiền nguyên không âm.';
  if (n < Number(min)) return `Số tiền tối thiểu là ${displayAmount(min)} ₫.`;
  if (max != null && max !== '' && n > Number(max)) return `Số tiền tối đa là ${displayAmount(max)} ₫.`;
  if (Number(step) > 1 && (n - Number(min || 0)) % Number(step)) {
    return `Số tiền phải tăng theo bước ${displayAmount(step)} ₫ từ ${displayAmount(min || 0)} ₫.`;
  }
  return '';
}
