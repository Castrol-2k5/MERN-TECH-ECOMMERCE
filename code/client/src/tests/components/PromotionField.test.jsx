import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import PromotionField from '../../features/promotions/components/PromotionField.jsx';

it('shows both discounts separately and lets the shopper remove only the voucher', () => {
  const setCouponCode = vi.fn();
  const automatic = { name: 'Laptop 3%', trigger: 'AUTOMATIC', amount: 554700 };
  const quote = {
    applied: { ...automatic, amount: 754700, reward: { amount: 200000 } },
    discountAmount: 754700
  };
  const { rerender } = render(<PromotionField couponCode="REWARD-TEST" setCouponCode={setCouponCode} quote={quote} />);
  expect(screen.getByText(/Laptop 3% · Giảm 554\.700/)).toBeInTheDocument();
  expect(screen.getByText(/Voucher đổi điểm · Giảm thêm 200\.000/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Bỏ mã' }));
  expect(setCouponCode).toHaveBeenCalledWith('');
  rerender(<PromotionField couponCode="" setCouponCode={setCouponCode} quote={{ applied: automatic, discountAmount: 554700 }} />);
  expect(screen.queryByText(/Voucher đổi điểm/)).not.toBeInTheDocument();
  expect(screen.getByText(/Laptop 3% · Giảm 554\.700/)).toBeInTheDocument();
});
