import { test, expect } from '@playwright/test';
import { login } from './login.js';

test.describe('E2E: Xác thực & Phân quyền RBAC trên giao diện', () => {
  test('chưa đăng nhập truy cập /portal/pos phải chuyển hướng về /login (ca âm)', async ({ page }) => {
    await page.goto('/portal/pos');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: /Đăng nhập hệ thống/i })).toBeVisible();
  });

  test('tài khoản CUSTOMER đăng nhập thành công và bị chặn khi vào trang HQ Admin (ca âm RBAC)', async ({ page }) => {
    await login(page, 'customer@gmail.com');

    await expect(page).toHaveURL('/');
    await page.goto('/portal/hq/command-center');
    await expect(page).toHaveURL('/');
  });

  test('tài khoản SUPER_ADMIN đăng nhập và truy cập được HQ Command Center (ca dương)', async ({ page }) => {
    await login(page, 'admin@techstore.com');

    await expect(page).toHaveURL(/\/portal\/hq\/command-center/);
  });
});
