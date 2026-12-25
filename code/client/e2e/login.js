export async function login(page, email) {
  await page.goto('/login');
  await page.getByLabel('Email hoặc Số điện thoại').fill(email);
  await page.getByLabel('Mật khẩu').fill('123456');
  await page.getByRole('button', { name: /ĐĂNG NHẬP/i }).click();
}
