import { describe, it, expect } from 'vitest';
import posCartReducer, {
  createOrderTab,
  switchOrderTab,
  addItem,
  setDiscount,
  setCustomerPaid,
  clearCart,
  selectPosCartTotals,
  selectMissingSerialsCount,
} from '../../store/slices/posCartSlice.js';

describe('posCartSlice reducer & selectors', () => {
  it('quản lý tối đa 5 tab đơn hàng POS và chuyển đổi tab chính xác (ca biên)', () => {
    let state = posCartReducer(undefined, { type: '@@INIT' });
    expect(state.orders).toHaveLength(1);

    for (let i = 0; i < 6; i += 1) {
      state = posCartReducer(state, createOrderTab());
    }
    expect(state.orders).toHaveLength(5);

    state = posCartReducer(state, switchOrderTab('order-1'));
    expect(state.activeOrderId).toBe('order-1');
  });

  it('tính toán subtotal, discount bị chặn trần theo subtotal, amountDue và tiền thối (ca dương & ca biên)', () => {
    let state = posCartReducer(undefined, { type: '@@INIT' });
    state = posCartReducer(
      state,
      addItem({
        productId: 'prod-1',
        productSkuId: 'sku-1',
        name: 'Laptop Dell XPS',
        price: 20000000,
        quantity: 1,
        hasSerial: true,
        serialsAssigned: [],
      })
    );

    // Giảm giá vượt quá tổng tiền phải được chặn ở mức 20.000.000 (ca biên)
    state = posCartReducer(state, setDiscount(50000000));
    let totals = selectPosCartTotals({ posCart: state });
    expect(totals.subtotal).toBe(20000000);
    expect(totals.discount).toBe(20000000);
    expect(totals.amountDue).toBe(0);

    // Giảm 1.000.000, khách đưa 20.000.000 -> tiền thối 1.000.000
    state = posCartReducer(state, setDiscount(1000000));
    state = posCartReducer(state, setCustomerPaid(20000000));
    totals = selectPosCartTotals({ posCart: state });
    expect(totals.amountDue).toBe(19000000);
    expect(totals.change).toBe(1000000);

    // Kiểm tra đếm serial còn thiếu
    expect(selectMissingSerialsCount({ posCart: state })).toBe(1);

    // Clear cart đặt lại tab hiện tại
    state = posCartReducer(state, clearCart());
    totals = selectPosCartTotals({ posCart: state });
    expect(totals.subtotal).toBe(0);
    expect(totals.amountDue).toBe(0);
  });
});
