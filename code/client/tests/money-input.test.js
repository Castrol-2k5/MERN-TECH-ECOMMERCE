import test from 'node:test';
import assert from 'node:assert/strict';
import { amountError, displayAmount, editAmount } from '../src/utils/moneyInput.js';

test('groups VND while keeping the exact unformatted amount', () => {
  assert.equal(displayAmount(0), '0');
  assert.equal(displayAmount(''), '');
  assert.equal(displayAmount(1000000), '1.000.000');
  for (const text of ['6790000', '6.790.000 ₫', '6,790,000', '6 790 000']) {
    assert.deepEqual(editAmount('', text, text.length, 'insertFromPaste'),
      { digits: '6790000', formatted: '6.790.000', position: 9 });
  }
  assert.equal(editAmount('1.000', '', 0, 'deleteContentBackward').digits, '');
  assert.equal(editAmount('', '9007199254740992', 16, 'insertFromPaste'), null);
});

test('caret follows edited digits, including deletion next to a separator', () => {
  assert.deepEqual(editAmount('1.000', '1.2000', 3, 'insertText'),
    { digits: '12000', formatted: '12.000', position: 2 });
  assert.equal(editAmount('12.345', '12345', 2, 'deleteContentBackward').formatted, '1.345');
  assert.equal(editAmount('12.345', '12345', 2, 'deleteContentForward').formatted, '1.245');
});

test('checks limits on raw VND and leaves required to the browser', () => {
  assert.equal(amountError('', 1000), '');
  assert.equal(amountError(4000000, 1000, 6000000, 1), '');
  assert.match(amountError(999, 1000), /1\.000/);
  assert.match(amountError(6000001, 1000, 6000000), /6\.000\.000/);
  assert.match(amountError(1001, 0, undefined, 1000), /1\.000/);
});
