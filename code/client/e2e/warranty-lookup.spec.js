import { test, expect } from '@playwright/test';

const API_BASE = process.env.E2E_API_URL || 'http://localhost:5000/api/v1';

test.describe('E2E Sơ đồ 6: Tra cứu Bảo hành điện tử & Tiếp nhận RMA', () => {
  test('tra cứu thành công mã Serial SOLD thật từ hệ thống (ca dương)', async ({ page, request }) => {
    const loginRes = await request.post(`${API_BASE}/auth/login`, {
      data: { identifier: 'admin@techstore.com', password: '123456' },
    });
    expect(loginRes.ok()).toBeTruthy();
    const loginJson = await loginRes.json();
    const accessToken = loginJson?.data?.accessToken || loginJson?.accessToken;
    expect(accessToken).toBeTruthy();

    const serialRes = await request.get(`${API_BASE}/serials?status=SOLD&limit=1`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(serialRes.ok()).toBeTruthy();
    const serialJson = await serialRes.json();
    const validSerial =
      serialJson?.data?.items?.[0]?.serialNumber ||
      serialJson?.data?.serials?.[0]?.serialNumber ||
      serialJson?.data?.[0]?.serialNumber ||
      serialJson?.serials?.[0]?.serialNumber;
    expect(validSerial).toBeTruthy();

    await page.goto('/warranty-check');
    await expect(page.getByRole('heading', { name: /Tra Cứu Bảo Hành/i })).toBeVisible();

    const input = page.getByPlaceholder(/Nhập mã Serial \/ IMEI/i);
    await input.fill(validSerial);
    await page.getByRole('button', { name: /TRA CỨU/i }).click();

    await expect(page.getByText(validSerial).first()).toBeVisible();
    await expect(page.getByText(/Tra cứu thành công/i).first()).toBeVisible();
  });

  test('hiển thị thông báo lỗi khi tra cứu Serial không tồn tại (ca âm)', async ({ page }) => {
    await page.goto('/warranty-check');

    const input = page.getByPlaceholder(/Nhập mã Serial \/ IMEI/i);
    await input.fill('INVALID-SERIAL-999999');
    await page.getByRole('button', { name: /TRA CỨU/i }).click();

    await expect(page.getByText(/Không tìm thấy/i).first()).toBeVisible();
  });

  test('STAFF mở cổng Tiếp Nhận Bảo Hành RMA tại quầy và tải dữ liệu phiếu bảo hành', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder(/admin@techstore\.com/i).fill('staff.q1@techstore.com');
    await page.getByPlaceholder(/Nhập mật khẩu/i).fill('123456');
    await page.getByRole('button', { name: /ĐĂNG NHẬP/i }).click();
    await expect(page).toHaveURL(/\/portal\/pos/);

    await page.goto('/portal/warranty-reception');
    await expect(page.getByRole('heading', { name: /Tiếp Nhận Bảo Hành/i })).toBeVisible();
  });
});
