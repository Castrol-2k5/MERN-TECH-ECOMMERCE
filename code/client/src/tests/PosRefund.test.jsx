import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { PosCheckoutPanel } from '../features/pos/components/PosCheckoutPanel.jsx';

test('refund requires an explicit payout choice, separate from sale payment', () => {
  const props = {
    currentShift: {}, tabMode: 'EXCHANGE_RETURN', hasReturnSelected: true,
    amountDue: -86990000, returnCredit: 86990000, needsApproval: true,
    paymentMethod: 'VNPAY', onSelectRefundMethod: vi.fn()
  };
  const { rerender } = render(<PosCheckoutPanel {...props} />);
  const submit = screen.getByRole('button', { name: /GỬI DUYỆT/ });
  expect(submit.disabled).toBe(true);
  expect(screen.queryByText(/VNPAY QR/)).toBeNull();
  expect(screen.queryByText(/Khách đưa/)).toBeNull();
  fireEvent.click(screen.getByText('Chuyển khoản'));
  expect(props.onSelectRefundMethod).toHaveBeenCalledWith('BANK_TRANSFER');
  rerender(<PosCheckoutPanel {...props} refundMethod="BANK_TRANSFER" />);
  expect(submit.disabled).toBe(false);
  rerender(<PosCheckoutPanel {...props} amountDue={0} needsApproval={false} />);
  expect(screen.queryByText('Chuyển khoản')).toBeNull();
  rerender(<PosCheckoutPanel {...props} amountDue={100000} needsApproval={false} paymentMethod="CASH" />);
  expect(screen.getByText(/Khách đưa/)).toBeTruthy();
});
