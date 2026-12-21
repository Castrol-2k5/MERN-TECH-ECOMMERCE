import { test, expect } from '@playwright/test';

test.describe('E2E Sơ đồ 1: Đặt hàng B2C, Trừ kho nguyên tử & Thanh toán COD', () => {
  test('khách hàng đăng nhập, chọn sản phẩm, vào giỏ hàng và đặt hàng COD thành công', async ({ page }) => {
    // 1. Đăng nhập tài khoản khách hàng seed (có sẵn địa chỉ mặc định)
    await page.goto('/login');
    await page.getByPlaceholder(/admin@techstore\.com/i).fill('customer@gmail.com');
    await page.getByPlaceholder(/Nhập mật khẩu/i).fill('123456');
    await page.getByRole('button', { name: /ĐĂNG NHẬP/i }).click();
    await expect(page).toHaveURL('/');

    // 2. Mở danh sách sản phẩm và vào chi tiết sản phẩm đầu tiên
    await page.getByRole('link', { name: /Xem tất cả sản phẩm/i }).click();
    await expect(page).toHaveURL(/\/category\/all/);

    const firstProductLink = page.locator('a[href^="/product/"]').first();
    await expect(firstProductLink).toBeVisible();
    await firstProductLink.click();
    await expect(page).toHaveURL(/\/product\//);

    // 3. Thêm vào giỏ hàng
    const addToCartBtn = page.getByRole('button', { name: /Thêm vào giỏ hàng/i });
    await expect(addToCartBtn).toBeVisible({ timeout: 20000 });
    await expect(addToCartBtn).toBeEnabled();
    await addToCartBtn.click();

    await expect
      .poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('techone_cart') || '[]').length))
      .toBeGreaterThan(0);

    // 4. Vào giỏ hàng -> Tiến hành thanh toán
    await page.goto('/cart');
    await expect(page.getByText(/Tổng thanh toán/i).first()).toBeVisible();
    const checkoutBtn = page.getByRole('button', { name: /TIẾN HÀNH THANH TOÁN/i });
    await expect(checkoutBtn).toBeEnabled();
    await checkoutBtn.click();
    await expect(page).toHaveURL(/\/checkout/);

    // 5. Chọn thanh toán COD (CASH) và xác nhận đặt hàng
    const cashRadio = page.locator('input[name="paymentMethod"][value="CASH"]');
    await cashRadio.check();

    const submitOrderBtn = page.getByRole('button', { name: /XÁC NHẬN ĐẶT HÀNG \(COD\)/i });
    await expect(submitOrderBtn).toBeEnabled();
    await submitOrderBtn.click();

    // 6. Xác minh chuyển sang trang đặt hàng thành công
    await expect(page).toHaveURL(/\/checkout\/success/, { timeout: 15000 });
  });
});
