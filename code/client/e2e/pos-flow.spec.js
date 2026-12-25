import { test, expect } from '@playwright/test';
import { login } from './login.js';

test.describe('E2E Sơ đồ 2: Quầy thu ngân POS (Staff Portal)', () => {
  test('STAFF đăng nhập vào POS, tải danh mục sản phẩm tại chi nhánh và hiển thị tab đơn hàng', async ({ page }) => {
    await login(page, 'staff.q1@techstore.com');

    await expect(page).toHaveURL(/\/portal\/pos/);
    await expect(page.getByText(/Đơn #1/i).first()).toBeVisible();
    await expect(page.locator('input').first()).toBeVisible();
  });
});
