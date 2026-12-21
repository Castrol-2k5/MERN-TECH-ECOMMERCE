import { describe, it, expect, beforeEach } from 'vitest';
import cartReducer, {
  addToCart,
  removeFromCart,
  updateQuantity,
  clearCart,
  setCartItems,
} from '../../store/slices/cartSlice.js';

describe('cartSlice reducer', () => {
  const emptyState = { items: [], totalQuantity: 0, totalAmount: 0 };

  beforeEach(() => {
    localStorage.clear();
  });

  it('thêm sản phẩm mới và cộng dồn số lượng nếu trùng SKU (ca dương)', () => {
    let state = cartReducer(
      emptyState,
      addToCart({ productSkuId: 'sku-1', name: 'MacBook Air M3', price: 25000000, quantity: 1 })
    );
    expect(state.items).toHaveLength(1);
    expect(state.totalQuantity).toBe(1);
    expect(state.totalAmount).toBe(25000000);

    state = cartReducer(
      state,
      addToCart({ productSkuId: 'sku-1', name: 'MacBook Air M3', price: 25000000, quantity: 2 })
    );
    expect(state.items).toHaveLength(1);
    expect(state.totalQuantity).toBe(3);
    expect(state.totalAmount).toBe(75000000);
  });

  it('cập nhật số lượng về <= 0 sẽ tự động xóa sản phẩm khỏi giỏ (ca biên)', () => {
    let state = cartReducer(
      emptyState,
      addToCart({ productSkuId: 'sku-1', name: 'Chuột Logitech', price: 500000, quantity: 2 })
    );
    state = cartReducer(state, updateQuantity({ productSkuId: 'sku-1', quantity: 0 }));

    expect(state.items).toHaveLength(0);
    expect(state.totalQuantity).toBe(0);
    expect(state.totalAmount).toBe(0);
  });

  it('xóa sản phẩm theo SKU, setCartItems và clearCart đồng bộ localStorage', () => {
    let state = cartReducer(
      emptyState,
      setCartItems([
        { productSkuId: 'sku-1', unitPrice: 1000000, quantity: 2 },
        { productSkuId: 'sku-2', price: 500000, quantity: 1 },
      ])
    );
    expect(state.totalQuantity).toBe(3);
    expect(state.totalAmount).toBe(2500000);

    state = cartReducer(state, removeFromCart('sku-1'));
    expect(state.items).toHaveLength(1);
    expect(state.totalAmount).toBe(500000);

    state = cartReducer(state, clearCart());
    expect(state).toEqual(emptyState);
    expect(JSON.parse(localStorage.getItem('techone_cart'))).toEqual([]);
  });

  it('xử lý an toàn khi setCartItems nhận payload không phải mảng (ca âm)', () => {
    const state = cartReducer(emptyState, setCartItems(null));
    expect(state).toEqual(emptyState);
  });
});
