import { describe, it, expect } from 'vitest';
import compareReducer, {
  addToCompare,
  removeFromCompare,
  toggleHighlightDifferences,
  clearCompare,
} from '../../store/slices/compareSlice.js';

describe('compareSlice reducer', () => {
  const initialState = { products: [], highlightDifferences: false };

  it('thêm sản phẩm so sánh, chống trùng lặp và giới hạn tối đa 4 sản phẩm (ca biên)', () => {
    let state = initialState;
    for (let i = 1; i <= 5; i += 1) {
      state = compareReducer(state, addToCompare({ _id: `p-${i}`, name: `SP ${i}` }));
    }
    expect(state.products).toHaveLength(4);

    // Thêm trùng ID không làm tăng danh sách (ca âm)
    state = compareReducer(state, addToCompare({ _id: 'p-1', name: 'SP 1' }));
    expect(state.products).toHaveLength(4);
  });

  it('xóa sản phẩm, bật/tắt highlight và clearCompare hoạt động đúng', () => {
    let state = compareReducer(initialState, addToCompare({ _id: 'p-1', name: 'SP 1' }));
    state = compareReducer(state, toggleHighlightDifferences());
    expect(state.highlightDifferences).toBe(true);

    state = compareReducer(state, removeFromCompare('p-1'));
    expect(state.products).toHaveLength(0);

    state = compareReducer(state, addToCompare({ _id: 'p-2', name: 'SP 2' }));
    state = compareReducer(state, clearCompare());
    expect(state.products).toEqual([]);
  });
});
