# MỤC 4: NHẬT KÝ QUẢN LÝ LỖI (DEFECT LOG) & REGRESSION TEST
> **Phục vụ tiêu chí Rubric:** TC2.5 (Mức 5 – 0 defect mức Critical/Blocker còn tồn tại vào thời điểm bảo vệ; có theo dõi lỗi kèm vòng đời và regression test)

---

## 1. Quy trình xử lý lỗi thực tế của nhóm (Git-Integrated Defect Tracking)
Do quy mô nhóm gồm 2 thành viên phát triển nhanh theo chu kỳ Sprint 1 tuần, nhóm không dùng GitHub Issues rời mà theo dõi và xử lý lỗi trực tiếp theo quy trình khép kín gắn liền với **lịch sử Git (`fix/*` branch, Conventional Commit `fix(...)`, Pull Request)** và **Nhật ký QA (`04_NHAT_KY_DEFECT_VA_REGRESSION.md`)**:
`Phát hiện (Test/Review) → Phân loại mức độ → Mở nhánh/Commit fix(...) → Viết & chạy Regression Test (Jest/Playwright/CI) → Merge PR & Đóng lỗi (Closed)`.

* **Phân loại mức độ:**
  * `Critical / Blocker`: Làm sập hệ thống, sai lệch tồn kho/dòng tiền, lọt phân quyền/xác thực hoặc lộ dữ liệu nhạy cảm.
  * `Major`: Lỗi runtime giao diện, sai định dạng hiển thị, lỗi luồng nghiệp vụ hoặc lỗi cấu hình pipeline CI/CD.
  * `Minor`: Cảnh báo linter ở các trang cũ hoặc nợ kỹ thuật không ảnh hưởng vận hành/build.

---

## 2. Bảng theo dõi Defect & Regression Test (Truy vết trực tiếp theo Commit Git đến 20/12/2026)

| Mã Defect | Mô tả lỗi phát hiện | Mức độ | Nguyên nhân gốc rễ | Giải pháp khắc phục & Commit Git đối chiếu | Regression Test kiểm chứng | Trạng thái |
| :--- | :--- | :---: | :--- | :--- | :--- | :---: |
| **DEF-01** | Lỗ hổng xác thực trên luồng duyệt bảo hành công khai & lộ `devicePassword` khi tra cứu public | Critical | Thiếu kiểm tra SĐT xác thực chủ sở hữu và chưa loại bỏ trường `devicePassword` ở response public | Bắt buộc xác thực SĐT khi duyệt bảo hành công khai và ẩn `devicePassword` (`commit 90433a9`, 15/12/2026) | `code/server/tests/integration/warranty.test.js` & `warranty-lookup.spec.js` | ✅ Closed |
| **DEF-02** | Cập nhật số dư ca két `PosShift` và tính P&L/hoa hồng có nguy cơ lệch số khi thao tác đồng thời | Critical | Cập nhật `PosShift` chưa hoàn toàn nguyên tử và công thức P&L/commission cần chuẩn hóa | Chuẩn hóa cập nhật nguyên tử (atomic) trên `PosShift` và tinh chỉnh logic P&L (`commit b61fd5d`, 16/12/2026 – `PR #15`) | `code/server/tests/integration/cashflow*.test.js` & `shift*.test.js` | ✅ Closed |
| **DEF-03** | Màn hình Web POS bị crash runtime `TDZ ReferenceError` khi khởi tạo | Major | Khai báo biến `activeBranchId` nằm sau hook `useEffect` tham chiếu tới nó | Đưa khai báo `activeBranchId` lên trước `useEffect` (`commit 24c80bd`, 09/11/2026) | `code/client/e2e/pos-flow.spec.js` & kiểm thử thủ công POS | ✅ Closed |
| **DEF-04** | Giao diện tra cứu bảo hành hiển thị `Invalid Date` | Major | Gọi hàm định dạng ngày hai lần liên tiếp (double date formatting) | Loại bỏ bước format trùng lặp trên UI bảo hành (`commit 6c45234`, 15/12/2026) | `code/client/e2e/warranty-lookup.spec.js` (2/2 pass) | ✅ Closed |
| **DEF-05** | Một số ca biên trong luồng bán hàng, tồn kho, storefront và POS cần gia cố toàn vẹn dữ liệu | Major | Thiếu kiểm tra biên và xử lý đồng bộ ở một số luồng commerce BE/FE | Hardening luồng commerce backend và ổn định storefront/portal/POS (`commits 3b08c2e`, `2bdf0cc`, 20/12/2026 – `PR #19, #20`) | Full suite Jest (46/46 suites) + Playwright E2E (12/12) | ✅ Closed |
| **DEF-06** | ESLint báo lỗi `no-useless-assignment` và test dispatch/HQ checkout bị lệch trên CI | Major | Biến gán thừa và assertion test chưa đồng bộ logic điều phối mới | Dọn ESLint và cập nhật test dispatch/HQ checkout (`commit 8b2c7f7`, 04/12/2026) | `npm run lint` (server) & `npm run test:coverage` trên CI | ✅ Closed |
| **DEF-07** | Pipeline CI lỗi cú pháp allowlist Gitleaks v8 và bước quét Trivy thiếu thông tin xác thực GHCR | Major | `.gitleaks.toml` thiếu bảng `[allowlist]` chuẩn v8 và job Trivy chưa truyền GHCR credentials | Chuẩn hóa `[allowlist]` Gitleaks và bổ sung GHCR credentials + tag `trivy-action@v0.36.0` (`commits 5fff36b`, `cacaecf`, `db543a3`, 17–20/12/2026 – `PR #22, #24`) | GitHub Actions `secret-scan` & `docker-package` xanh | ✅ Closed |
| **DEF-08** | Một số trang cũ trên `code/client` còn cảnh báo quy tắc mới `react-hooks/set-state-in-effect` (ESLint React 19) | Minor | Quy tắc chặt của `eslint-plugin-react-hooks` v7; đã xử lý phần trang đơn hàng (`commit 270253e`, 16/12/2026) | Ghi nhận nợ kỹ thuật Minor cho các trang cũ còn lại, chạy CI lint ở chế độ report (`continue-on-error: true`), bảo đảm `vite build` & Vitest 0 lỗi | `npm run build` & `npm run test:coverage` tại `code/client` | 🟡 Tracked (Minor) |

---

## 3. Tổng kết chất lượng tại thời điểm nghiệm thu
* **Số Defect mức Critical / Blocker còn tồn:** **0** *(Đạt điều kiện Mức 5 – TC2.5)*.
* **Số Defect mức Major còn tồn:** **0**.
* **Nợ kỹ thuật Minor:** 1 mục (`DEF-08` — refactor quy tắc `set-state-in-effect` ở các trang cũ React 19, không ảnh hưởng chức năng và production build).
