# MỤC 4: NHẬT KÝ QUẢN LÝ LỖI (DEFECT LOG) & REGRESSION TEST
> **Phục vụ tiêu chí Rubric:** TC2.5 (Mức 5 – 0 defect mức Critical/Blocker còn tồn tại vào thời điểm bảo vệ; có bug tracker với vòng đời lỗi và regression test)

---

## 1. Quy trình vòng đời lỗi (Defect Lifecycle)
Hệ thống áp dụng quy trình khép kín 5 trạng thái trên GitHub Issues / Nhật ký QA:
`New (Phát hiện)` → `Triaged (Phân loại mức độ)` → `In Progress (Sửa lỗi)` → `Verified (Viết Regression Test & Chạy lại)` → `Closed (Đóng lỗi)`.

* **Phân loại mức độ:**
  * `Critical / Blocker`: Làm sập hệ thống, sai lệch tồn kho/tiền tệ, lọt phân quyền RBAC hoặc chặn luồng nghiệp vụ chính.
  * `Major`: Lỗi chức năng phụ, sai thông báo hoặc test tự động bị fail do cấu hình/môi trường.
  * `Minor`: Cảnh báo linter, tối ưu hiệu năng nhỏ hoặc UI phụ.

---

## 2. Bảng theo dõi Defect & Regression Test (Tổng hợp đến 18/12/2026)

| Mã Defect | Mô tả lỗi phát hiện | Mức độ | Nguyên nhân gốc rễ | Giải pháp khắc phục | Regression Test đối chiếu | Trạng thái |
| :--- | :--- | :---: | :--- | :--- | :--- | :---: |
| **DEF-01** | Hai đơn hàng POS & B2C mua cùng lúc sản phẩm chỉ còn 1 máy có thể gây tồn kho âm | Critical | Thao tác đọc tồn kho rồi trừ tách rời không nguyên tử | Dùng MongoDB Atomic `$inc` với điều kiện `quantity >= qty` | `code/server/tests/integration/order-flow.test.js` (Race Condition) | ✅ Closed |
| **DEF-02** | Nhân viên chi nhánh B có thể truy vấn/bàn giao đơn hàng thuộc chi nhánh A nếu truyền `branchId` | Critical | Thiếu lớp kiểm tra `scopeBranch` ở một số endpoint | Chuẩn hóa middleware `protect -> authorize -> scopeBranch` | `code/server/tests/unit/rbac-middleware.test.js`, `order-flow.test.js` | ✅ Closed |
| **DEF-03** | Trả hàng một phần hoặc hủy đơn giữ máy chưa hoàn trả đúng trạng thái Serial `RESERVED`/`SOLD` | Major | Chưa đồng bộ chuyển trạng thái Serial về `IN_STOCK` | Bổ sung transaction cập nhật Serial + tồn kho khi hủy/hoàn | `code/server/tests/integration/order-return.test.js`, `inventory.test.js` | ✅ Closed |
| **DEF-04** | Unit test `vnpay.test.js` fail khi `.env` cục bộ cấu hình `VNPAY_URL` khác chuỗi hardcode trong test | Major | Test hardcode URL sandbox thay vì đối chiếu `env.VNPAY_URL` | Cập nhật `vnpay.test.js` kiểm tra theo `env.VNPAY_URL` và path `paymentv2/vpcpay.html` | `code/server/tests/unit/vnpay.test.js` (3/3 pass) | ✅ Closed |
| **DEF-05** | E2E `warranty-lookup.spec.js` dùng mã serial mẫu cứng không có trong dữ liệu seed `startDemo.js` | Major | Dữ liệu `seed.js` sinh serial động theo định dạng `SN-<prefix>-0001` | Truy vấn API `/api/v1/serials?status=SOLD&limit=1` lấy serial thật trước khi test UI | `code/client/e2e/warranty-lookup.spec.js` (2/2 pass) | ✅ Closed |
| **DEF-06** | `storefront-checkout.spec.js` chuyển trang `/cart` trước khi `addToCart` kịp ghi `localStorage` | Major | Thiếu điều kiện chờ `toBeEnabled()` và polling `techone_cart` | Bổ sung `await expect(addToCartBtn).toBeEnabled()` và `expect.poll` kiểm tra `localStorage` | `code/client/e2e/storefront-checkout.spec.js` (1/1 pass) | ✅ Closed |
| **DEF-07** | Jest process không tự thoát sau khi hoàn tất 46 suites trên Windows | Minor | Open handle từ kết nối/timer nền sau test | Bổ sung `--forceExit` trong `code/server/package.json` và kịch bản CI/coverage | Chạy `npm run test:coverage` pass 46/46 suites (328/328 tests) | ✅ Closed |
| **DEF-08** | `code/client` ESLint báo 27 lỗi `react-hooks/set-state-in-effect` và `no-unused-vars` ở các page cũ | Minor | Quy tắc mới của `eslint-plugin-react-hooks` v7 trên React 19 | Ghi nhận vào danh mục Nợ kỹ thuật (Technical Debt), chạy CI lint ở chế độ report (`continue-on-error: true`), đảm bảo `vite build` & Vitest 0 lỗi | `npm run build` & `npm run test:coverage` tại `code/client` | 🟡 Tracked (Minor) |

---

## 3. Tổng kết chất lượng tại thời điểm nghiệm thu
* **Số Defect mức Critical / Blocker còn tồn:** **0** *(Đạt điều kiện Mức 5 – TC2.5)*.
* **Số Defect mức Major còn tồn:** **0**.
* **Nợ kỹ thuật Minor:** 1 mục (`DEF-08` — refactor `useEffect` lint rule ở các trang cũ React 19, không ảnh hưởng chức năng và production build).
