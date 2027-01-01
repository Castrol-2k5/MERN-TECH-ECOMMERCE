import { act, render, screen } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import ProductCard from '../../features/products/components/ProductCard.jsx';
import { normalizeProduct } from '../../features/products/services/productAdapter.js';
import useCampaigns from '../../features/promotions/hooks/useCampaigns.js';
import { promotionService } from '../../features/promotions/services/promotionService.js';
import { saveSelectedBranch } from '../../utils/selectedBranch.js';

vi.mock('../../features/promotions/services/promotionService.js', () => ({
  promotionService: { campaigns: vi.fn() }
}));

const product = normalizeProduct({
  _id: 'asus', name: 'Zenbook', slug: 'zenbook', categoryId: { _id: 'office' },
  skus: [{ _id: 'sku1', price: 25990000, salePrice: 21990000, stock: 3 }]
});

function Cards() {
  const { cardCampaigns } = useCampaigns();
  return (
    <>
      <ProductCard product={product} campaigns={cardCampaigns} />
      <ProductCard product={{ ...product, categoryId: 'phone' }} campaigns={cardCampaigns} />
    </>
  );
}

it('separates the SKU markdown from scoped checkout offers and tracks branch changes', async () => {
  const offer = {
    _id: 'promo', name: 'Laptop', categoryIds: ['laptop', 'office'], skuIds: ['sku1'], branchIds: ['td'],
    discountType: 'PERCENT', discountValue: 3, minOrderAmount: 15000000, maxDiscountAmount: 1500000
  };
  promotionService.campaigns.mockResolvedValue([offer, { ...offer, _id: 'other', skuIds: ['sku2'], discountValue: 9 }]);
  saveSelectedBranch({ _id: 'td' });
  const store = configureStore({ reducer: (state = { compare: { products: [] } }) => state });
  render(<Provider store={store}><MemoryRouter><Cards /></MemoryRouter></Provider>);
  expect(await screen.findByText('Giảm 3% khi thanh toán')).toBeInTheDocument();
  expect(screen.getByText(/Đơn từ 15\.000\.000.*Tối đa 1\.500\.000/)).toBeInTheDocument();
  expect(screen.queryByText(/Giảm 9%/)).not.toBeInTheDocument();
  act(() => {
    saveSelectedBranch({ _id: 'other' });
    window.dispatchEvent(new Event('techone-branch-changed'));
  });
  expect(screen.queryByText(/Giảm 3%/)).not.toBeInTheDocument();
  expect(screen.getAllByText('-15%')).toHaveLength(2);
  expect(promotionService.campaigns).toHaveBeenCalledTimes(1);
  localStorage.removeItem('techone_selected_branch');
});
