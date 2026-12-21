import { test, expect } from '@playwright/test';

test.describe('E2E Sơ đồ 3, 4, 5: Vận hành Giao vận COD, Dual-Control & Điều chuyển Kho', () => {
  test('Sơ đồ 3: SHIPPER đăng nhập và tải danh sách vận đơn COD tại /portal/delivery', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder(/admin@techstore\.com/i).fill('shipper.q1@techstore.com');
    await page.getByPlaceholder(/Nhập mật khẩu/i).fill('123456');
    await page.getByRole('button', { name: /ĐĂNG NHẬP/i }).click();

    await expect(page).toHaveURL(/\/portal\/delivery/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('Sơ đồ 4a: BRANCH_MANAGER mở Phê duyệt Hai cấp (/portal/manager/approvals)', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder(/admin@techstore\.com/i).fill('manager.q1@techstore.com');
    await page.getByPlaceholder(/Nhập mật khẩu/i).fill('123456');
    await page.getByRole('button', { name: /ĐĂNG NHẬP/i }).click();
    await expect(page).toHaveURL(/\/portal\/pos/);

    await page.goto('/portal/manager/approvals');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('Sơ đồ 4b: BRANCH_MANAGER mở Dòng tiền chi nhánh SAFE->BANK (/portal/cashflow)', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder(/admin@techstore\.com/i).fill('manager.q1@techstore.com');
    await page.getByPlaceholder(/Nhập mật khẩu/i).fill('123456');
    await page.getByRole('button', { name: /ĐĂNG NHẬP/i }).click();
    await expect(page).toHaveURL(/\/portal\/pos/);

    await page.goto('/portal/cashflow');
    await expect(page.getByRole('heading', { name: /Dòng tiền chi nhánh/i })).toBeVisible();
  });

  test('Sơ đồ 5: BRANCH_MANAGER mở Quản lý Tồn kho & Điều chuyển Serial tại chi nhánh', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder(/admin@techstore\.com/i).fill('manager.q1@techstore.com');
    await page.getByPlaceholder(/Nhập mật khẩu/i).fill('123456');
    await page.getByRole('button', { name: /ĐĂNG NHẬP/i }).click();
    await expect(page).toHaveURL(/\/portal\/pos/);

    await page.goto('/portal/inventory?tab=transfers');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});
