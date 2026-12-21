import { test, expect } from '@playwright/test';

test.describe('E2E Sơ đồ 2: Quầy thu ngân POS (Staff Portal)', () => {
  test('STAFF đăng nhập vào POS, tải danh mục sản phẩm tại chi nhánh và hiển thị tab đơn hàng', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder(/admin@techstore\.com/i).fill('staff.q1@techstore.com');
    await page.getByPlaceholder(/Nhập mật khẩu/i).fill('123456');
    await page.getByRole('button', { name: /ĐĂNG NHẬP/i }).click();

    await expect(page).toHaveURL(/\/portal\/pos/);
    await expect(page.getByText(/Đơn #1/i).first()).toBeVisible();
    await expect(page.locator('input').first()).toBeVisible();
  });
});
