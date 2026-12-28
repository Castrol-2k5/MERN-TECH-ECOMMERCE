# MỤC 4: NHẬT KÝ QUẢN LÝ LỖI (DEFECT LOG) & REGRESSION TEST
> **Phục vụ tiêu chí Rubric:** TC2.5 (Mức 5 – 0 defect mức Critical/Blocker còn tồn tại vào thời điểm bảo vệ; có bug tracker với vòng đời lỗi và regression test)  
> **Đồng bộ:** Khớp 100% với Bảng F.6 trong `Phụ lục F - Hồ sơ kiểm thử.docx` và lịch sử Git thực tế đến ngày **25/12/2026**.

---

## 1. Quy trình vòng đời lỗi (Defect Lifecycle)
Nhóm quản lý lỗi gắn trực tiếp với lịch sử Git (nhánh `fix/*`, commit `fix(...)` và Pull Request) theo vòng đời 5 bước khép kín:
`New (Phát hiện qua Test/Review)` → `Triaged (Phân loại mức độ)` → `In Progress (Commit sửa lỗi)` → `Verified (Chạy Regression Test)` → `Closed (Merge PR & Đóng lỗi)`.

* **Phân loại mức độ:**
  * `Critical`: Lỗi bảo mật, rò rỉ dữ liệu nhạy cảm, sai lệch số dư/kho/tiền tệ khi thao tác đồng thời.
  * `Major`: Lỗi crash màn hình, sai hiển thị dữ liệu, lỗi cấu hình CI/CD hoặc fail test tự động.
  * `Minor`: Cảnh báo linter / coding convention không ảnh hưởng build production.

---

## 2. Bảng theo dõi Defect & Regression Test (Truy vết từ Git — đến 25/12/2026)

| Mã Defect | Mô tả lỗi phát hiện | Mức độ | Giải pháp khắc phục & Commit / Regression Test đối chiếu | Trạng thái |
| :--- | :--- | :---: | :--- | :---: |
| **DEF-01** | Lỗ hổng xác thực trên luồng duyệt bảo hành công khai & lộ `devicePassword` khi tra cứu public | Critical | Bắt buộc xác thực SĐT chủ sở hữu và ẩn `devicePassword` (commit `90433a9`, 15/12/2026); kiểm chứng bằng `warranty.test.js` & `warranty-lookup.spec.js`. | ✅ Closed |
| **DEF-02** | Cập nhật số dư ca két `PosShift` và tính P&L/hoa hồng có nguy cơ lệch số khi thao tác đồng thời | Critical | Chuẩn hóa cập nhật nguyên tử (atomic) trên `PosShift` và tinh chỉnh logic P&L (commit `b61fd5d`, 16/12/2026 – PR #15); kiểm chứng bằng bộ test `cashflow` / `pos-shift-settlement.test.js`. | ✅ Closed |
| **DEF-03** | Màn hình Web POS bị crash runtime `TDZ ReferenceError` khi khởi tạo | Major | Đưa khai báo `activeBranchId` lên trước hook `useEffect` (commit `24c80bd`, 09/11/2026); kiểm chứng bằng `pos-flow.spec.js`. | ✅ Closed |
| **DEF-04** | Giao diện tra cứu bảo hành hiển thị `Invalid Date` | Major | Loại bỏ double date formatting trên UI bảo hành (commit `6c45234`, 15/12/2026); kiểm chứng bằng `warranty-lookup.spec.js` (2/2 pass). | ✅ Closed |
| **DEF-05** | Một số ca biên trong luồng bán hàng, tồn kho, storefront và POS cần gia cố toàn vẹn dữ liệu | Major | Hardening luồng commerce backend và ổn định storefront/portal/POS (commits `3b08c2e`, `2bdf0cc`, 20/12/2026 – PR #19, #20); chạy lại full Jest (46/46) & Playwright (12/12). | ✅ Closed |
| **DEF-06** | ESLint báo lỗi `no-useless-assignment` và lệch kịch bản test dispatch/HQ checkout trên CI | Major | Dọn ESLint và đồng bộ test dispatch/HQ checkout (commit `8b2c7f7`, 04/12/2026); kiểm chứng trên CI. | ✅ Closed |
| **DEF-07** | Pipeline CI lỗi cú pháp allowlist Gitleaks v8 và bước quét Trivy thiếu xác thực GHCR | Major | Chuẩn hóa `[allowlist]` Gitleaks và bổ sung GHCR credentials + tag `trivy-action@v0.36.0` (commits `5fff36b`, `cacaecf`, `db543a3`, 17–20/12/2026 – PR #22, #24). | ✅ Closed |
| **DEF-08** | Một số trang cũ trên `code/client` còn cảnh báo quy tắc mới `react-hooks/set-state-in-effect` (ESLint React 19) | Minor | Đã xử lý phần trang đơn hàng (commit `270253e`, 16/12/2026), sau đó dọn sạch toàn bộ ESLint Client và bật **strict lint check trên CI** (commit `7c75c33`, 22/12/2026). `npm run lint` & `vite build` đạt 0 lỗi. | ✅ Closed |

---

## 3. Tổng kết chất lượng tại thời điểm nghiệm thu (25/12/2026)
* **Số Defect mức Critical / Blocker còn tồn:** **0** *(Đạt điều kiện Mức 5 – TC2.5)*.
* **Số Defect mức Major còn tồn:** **0**.
* **Số Defect mức Minor còn tồn:** **0** *(Đã đóng hoàn toàn `DEF-08` tại commit `7c75c33` ngày 22/12/2026)*.
