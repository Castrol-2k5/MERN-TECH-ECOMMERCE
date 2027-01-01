import { useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { amountError, displayAmount, editAmount } from '../../utils/moneyInput.js';

// Form state always receives an ungrouped string, including '' for an empty field.
export default function MoneyInput({ ref, value, onValueChange, min, max, step, ...props }) {
  const input = useRef(null);
  useImperativeHandle(ref, () => input.current, []);
  useLayoutEffect(() => {
    input.current.setCustomValidity(amountError(value, min, max, step));
  }, [value, min, max, step]);

  const display = displayAmount(value);
  function handleChange(event) {
    const field = event.currentTarget;
    const edit = editAmount(display, field.value, field.selectionStart, event.nativeEvent.inputType);
    if (!edit) return;
    field.value = edit.formatted;
    field.setSelectionRange(edit.position, edit.position);
    onValueChange(edit.digits);
  }

  function handlePaste(event) {
    const text = event.clipboardData.getData('text').trim();
    // Reject negatives and decimal fractions instead of silently changing the amount.
    if (!/^(?:\d+|\d{1,3}(?:[.,\s]\d{3})+)\s*(?:đ|₫|VND)?$/i.test(text)) {
      event.preventDefault();
    }
  }

  return <input {...props} ref={input} type="text" inputMode="numeric" value={display}
    onChange={handleChange} onPaste={handlePaste} />;
}
