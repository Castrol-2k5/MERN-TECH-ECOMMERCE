import assert from 'node:assert/strict';
import test from 'node:test';
import { confirmAction, subscribe } from '../src/components/common/confirm.js';
import { countBanknotes } from '../src/features/pos/utils/cash.js';
import { defaultSku } from '../src/features/products/utils/defaultSku.js';
import reducer, { addItem, createOrderTab, resetAllPosOrders } from '../src/store/slices/posCartSlice.js';

test('POS giữ đủ serial, bỏ qua lần quét trùng và xóa toàn bộ tab khi đăng xuất', () => {
  const scan = serialNumber => addItem({ productSkuId: 'sku1', serialNumber, serialsAssigned: [], hasSerial: true });
  const state = [scan('A'), scan('B'), scan('B')].reduce(reducer, undefined);
  assert.equal(state.orders[0].items[0].quantity, 2);
  assert.deepEqual(state.orders[0].items[0].serialsAssigned, ['A', 'B']);
  const multiple = reducer(reducer(state, createOrderTab()), scan('C'));
  assert.equal(multiple.orders.length, 2);
  assert.deepEqual(reducer(multiple, resetAllPosOrders()), reducer(undefined, { type: 'init' }));
});

test('Ca POS khớp 900.000 đồng theo số tiền còn lại ở mỗi mệnh giá', () => {
  assert.deepEqual(countBanknotes(900000, [100000, 200000, 500000]), { 500000: 1, 200000: 2, 100000: 0 });
});

test('Bỏ qua SKU ngừng bán kể cả khi là mặc định', () => {
  const disabled = { isDefault: true, isActive: false };
  const active = { isDefault: true, isActive: true };
  assert.equal(defaultSku([disabled, {}, active]), active);
  assert.equal(defaultSku([disabled]), undefined);
});

test('Hộp thoại xác nhận giải quyết tuần tự, bỏ qua thao tác lặp', async () => {
  let current;
  const unsubscribe = subscribe(request => { current = request; });
  try {
    const first = confirmAction('Hủy đơn?');
    const stored = current;
    const second = confirmAction('Mã chứng từ', 'reference');
    stored.finish(null);
    stored.finish(true);
    assert.equal(await first, null);
    assert.equal(current.mode, 'reference');
    current.finish('REF123');
    assert.equal(await second, 'REF123');
    assert.equal(current, null);
  } finally {
    unsubscribe();
  }
});
