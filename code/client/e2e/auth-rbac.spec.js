import { test, expect } from '@playwright/test';

test.describe('E2E: Xác thực & Phân quyền RBAC trên giao diện', () => {
  test('chưa đăng nhập truy cập /portal/pos phải chuyển hướng về /login (ca âm)', async ({ page }) => {
    await page.goto('/portal/pos');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: /Đăng nhập hệ thống/i })).toBeVisible();
  });

  test('tài khoản CUSTOMER đăng nhập thành công và bị chặn khi vào trang HQ Admin (ca âm RBAC)', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder(/admin@techstore\.com/i).fill('customer@gmail.com');
    await page.getByPlaceholder(/Nhập mật khẩu/i).fill('123456');
    await page.getByRole('button', { name: /ĐĂNG NHẬP/i }).click();

    await expect(page).toHaveURL('/');
    await page.goto('/portal/hq/command-center');
    await expect(page).toHaveURL('/');
  });

  test('tài khoản SUPER_ADMIN đăng nhập và truy cập được HQ Command Center (ca dương)', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder(/admin@techstore\.com/i).fill('admin@techstore.com');
    await page.getByPlaceholder(/Nhập mật khẩu/i).fill('123456');
    await page.getByRole('button', { name: /ĐĂNG NHẬP/i }).click();

    await expect(page).toHaveURL(/\/portal\/hq\/command-center/);
  });
});
