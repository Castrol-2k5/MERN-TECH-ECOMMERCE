# MỤC 2: MA TRẬN TRUY VẾT KIỂM THỬ (REQUIREMENTS TRACEABILITY MATRIX - RTM)
> **Phục vụ tiêu chí Rubric:** TC2.5 — Kiểm thử phần mềm (Mức 5 – Xuất sắc: 100% Test Case truy vết được tới Acceptance Criteria, bao phủ cả ca dương, ca âm và ca biên)  
> **Đối chiếu tài liệu gốc:** [master_test_plan.md](../master_test_plan.md) & [Rubric_Do_An_Mon_Hoc_CNPM_sinhvien.docx](../Rubric_Do_An_Mon_Hoc_CNPM_sinhvien.docx)

---

## 1. Ma trận truy vết 5 phân hệ cốt lõi & Phi chức năng

| Mã AC | Yêu cầu nghiệp vụ / Acceptance Criteria (SRS) | Mã TC | Loại ca | Tầng kiểm thử | Minh chứng thực thi (File / Script) | Trạng thái |
| :--- | :--- | :--- | :---: | :--- | :--- | :---: |
| **AC-AUTH-01** | Đăng nhập bằng Email/SĐT + mật khẩu đúng trả về Access Token & HttpOnly Refresh Token | TC-AUTH-01 | Ca dương | Integration / E2E | `code/server/tests/integration/auth-flow.test.js`, `code/client/e2e/auth-rbac.spec.js` | ✅ Pass |
| **AC-AUTH-02** | Chặn đăng nhập sai mật khẩu / tài khoản bị khóa (`isActive: false`) với HTTP 401/403 | TC-AUTH-02 | Ca âm | Integration | `code/server/tests/integration/auth-flow.test.js` | ✅ Pass |
| **AC-RBAC-01** | Chưa đăng nhập hoặc sai vai trò truy cập route Portal (`/portal/pos`, `/portal/hq/command-center`) bị chuyển hướng `/login` hoặc `/` | TC-RBAC-01 | Ca âm / Biên | Unit + E2E | `code/client/src/tests/components/RoleProtectedRoute.test.jsx`, `code/client/e2e/auth-rbac.spec.js` | ✅ Pass |
| **AC-RBAC-02** | Data Scoping: Nhân viên / Quản lý Chi nhánh A không thể xem hoặc thao tác dữ liệu của Chi nhánh B (HTTP 403 / tự động lọc theo `branchId`) | TC-RBAC-02 | Ca âm | Unit + Integration | `code/server/tests/unit/rbac-middleware.test.js`, `code/server/tests/integration/branch-manager-staff-kpi.test.js` | ✅ Pass |
| **AC-CAT-01** | Lọc sản phẩm theo danh mục, thương hiệu, giá và thuộc tính động (`$all`, `$elemMatch`), sắp xếp `price_asc` / `price_desc` / `popular` | TC-CAT-01 | Ca dương | Integration | `code/server/tests/integration/product.test.js`, `code/server/tests/integration/category.test.js` | ✅ Pass |
| **AC-CAT-02** | Ẩn hoàn toàn `costPrice` khỏi API Public Storefront và kiểm tra payload DTO Zod | TC-CAT-02 | Ca âm / Biên | Unit + Integration | `code/server/tests/unit/zod-dto.test.js`, `code/server/tests/integration/hq-command-center.test.js` | ✅ Pass |
| **AC-CMP-01** | So sánh tối đa 4 sản phẩm, chống thêm trùng ID | TC-CMP-01 | Ca biên | Frontend Unit | `code/client/src/tests/unit/compareSlice.test.js` | ✅ Pass |
| **AC-INV-01** | Nhập kho hỗn hợp (Serial & Non-Serial) All-or-Nothing, từ chối cả lô nếu trùng Serial hoặc `quantityDelta = 0` | TC-INV-01 | Ca dương / Âm / Biên | Unit + Integration | `code/server/tests/unit/inventory-serial-dto.test.js`, `code/server/tests/integration/inventory.test.js` | ✅ Pass |
| **AC-INV-02** | **Zero Overselling:** 2 giao dịch POS & B2C đồng thời (`Promise.all`) mua 1 sản phẩm cuối cùng -> chỉ 1 đơn thành công, đơn sau HTTP 409, tồn kho = 0 | TC-INV-02 | Ca biên (Concurrency) | Integration | `code/server/tests/integration/order-flow.test.js`, `code/server/tests/integration/inventory.test.js` | ✅ Pass |
| **AC-SER-01** | Chặn bán Serial sai chi nhánh hoặc Serial đã ở trạng thái `SOLD` tại quầy POS (HTTP 400) | TC-SER-01 | Ca âm | Integration | `code/server/tests/integration/order-flow.test.js`, `code/server/tests/integration/serial.test.js` | ✅ Pass |
| **AC-WAR-01** | Tra cứu bảo hành điện tử công khai theo Serial/IMEI: hiển thị thông tin thiết bị nếu hợp lệ; báo lỗi rõ ràng nếu không tồn tại | TC-WAR-01 | Ca dương / Âm | Integration + E2E | `code/server/tests/integration/serial.test.js`, `code/client/e2e/warranty-lookup.spec.js` | ✅ Pass |
| **AC-POS-01** | Quản lý tối đa 5 tab đơn hàng POS, tính subtotal/discount (chặn trần theo subtotal)/tiền thối, đếm Serial còn thiếu | TC-POS-01 | Ca dương / Biên | Frontend Unit | `code/client/src/tests/unit/posCartSlice.test.js` | ✅ Pass |
| **AC-POS-02** | Thu ngân (`STAFF`) đăng nhập mở màn hình POS và tải danh mục chi nhánh thành công | TC-POS-02 | Ca dương | E2E | `code/client/e2e/pos-flow.spec.js` | ✅ Pass |
| **AC-B2C-01** | Giỏ hàng Storefront cộng dồn SKU trùng, xóa item khi `quantity <= 0`, xử lý payload lỗi an toàn | TC-B2C-01 | Ca dương / Âm / Biên | Frontend Unit | `code/client/src/tests/unit/cartSlice.test.js` | ✅ Pass |
| **AC-B2C-02** | Luồng mua hàng B2C: Trang chủ → Danh mục → Chi tiết sản phẩm → Thêm giỏ hàng → Giỏ hàng → Thanh toán | TC-B2C-02 | Ca dương | E2E | `code/client/e2e/storefront-checkout.spec.js` | ✅ Pass |
| **AC-PAY-01** | Sinh URL VNPay Sandbox đúng `VNPAY_URL` + checksum HMAC-SHA512; từ chối callback bị giả mạo chữ ký | TC-PAY-01 | Ca dương / Âm | Backend Unit | `code/server/tests/unit/vnpay.test.js` | ✅ Pass |
| **AC-NFR-01** | Hiệu năng KPI: Thời gian phản hồi trung bình các API trọng tâm `< 200ms`, `0` lỗi HTTP khi chịu tải đồng thời | TC-NFR-01 | Phi chức năng | Performance | `code/server/tests/performance/load-benchmark.js`, `code/server/tests/performance/k6-load-test.js` | ✅ Pass |
| **AC-SEC-01** | Không lộ secret/API key trong Git repository & kiểm tra lỗ hổng thư viện (`npm audit`) | TC-SEC-01 | Phi chức năng | Security CI | `.github/workflows/ci.yml` (`gitleaks`, `npm audit`) | ✅ Pass |

---

## 2. Ánh xạ trực tiếp 6 Sơ đồ hoạt động chính (Chương 4 Luận văn) ↔ Kiểm thử Tự động

*Nguyên tắc phân tầng kiểm thử cho 6 quy trình Chương 4:* **Tầng 2 (Backend Integration Test)** chịu trách nhiệm kiểm chứng **100% logic tuần tự, nhánh lỗi `alt`, phân quyền Dual-Control và giao dịch DB**, trong khi **Tầng 3 (Playwright E2E)** kiểm chứng **Full UI Flow** trên các luồng khách hàng trọng tâm và **UI Smoke E2E** (xác thực + tải dữ liệu thật trên trình duyệt) cho các cổng vận hành nội bộ nhằm tránh flaky test trên CI.

| Sơ đồ Chương 4 | Tên quy trình nghiệp vụ | Tầng 2 — Full Integration / Unit (Logic & DB) | Tầng 3 — Playwright E2E (Trình duyệt thật) | Trạng thái |
| :--- | :--- | :--- | :--- | :---: |
| **Sơ đồ 1** | Đặt hàng B2C, Trừ kho nguyên tử & Thanh toán VNPay Sandbox | **Full:** `order-flow.test.js` (`POST /b2c/checkout`, atomic `$inc`, chống Overselling `409`), `vnpay.test.js` (HMAC-SHA512) | **Full UI Flow (COD):** `storefront-checkout.spec.js` (Login → Chọn SP → Giỏ → `/checkout` → đặt đơn COD `/checkout/success`) | ✅ Pass |
| **Sơ đồ 2** | Trả hàng tại quầy POS, Hoàn tiền két ca & Thu hồi Loyalty 2A+2C | **Full:** `order-return.test.js`, `pos-shift-settlement.test.js`, `loyalty.test.js`, `loyalty-checkout.test.js` (đủ nhánh `alt` chặn trả trùng `400`, `$inc` kho/két ca, thu hồi Loyalty) | **UI Smoke E2E:** `pos-flow.spec.js` (Thu ngân đăng nhập mở `/portal/pos`, tải catalog & tab `Đơn #1`) | ✅ Pass |
| **Sơ đồ 3** | Giao hàng Shipper & Đối soát nộp tiền COD | **Full:** `delivery.test.js`, `order-dispatch.test.js` (đủ `assign → start → confirm → remit` và nhánh `fail → receiveReturn`) | **UI Smoke E2E:** `operations-workflows.spec.js` (Sơ đồ 3: Shipper đăng nhập & tải `/portal/delivery`) | ✅ Pass |
| **Sơ đồ 4** | Phê duyệt Hai cấp (Dual-Control) & Nộp tiền SAFE → BANK + Audit Trail | **Full:** `approvals-discrepancy.test.js`, `cashflow.test.js`, `audit-trail.test.js` (đủ `POST /approvals`, chặn tự duyệt `403`, `SAFE -> BANK`, `AuditLog`) | **UI Smoke E2E:** `operations-workflows.spec.js` (Sơ đồ 4a & 4b: Quản lý mở `/portal/manager/approvals` & `/portal/cashflow`) | ✅ Pass |
| **Sơ đồ 5** | Đề xuất cấp hàng & Điều chuyển kho Serial (`TRANSIT` → `IN_STOCK`) | **Full:** `inventory.test.js`, `hq-supply-chain.test.js` (đủ `createTransferRequest → approveTransferRequest → TRANSIT → nhận hàng IN_STOCK`) | **UI Smoke E2E:** `operations-workflows.spec.js` (Sơ đồ 5: Quản lý mở `/portal/inventory?tab=transfers`) | ✅ Pass |
| **Sơ đồ 6** | Tiếp nhận & Duyệt báo giá Bảo hành điện tử RMA | **Full:** `warranty.test.js`, `stocktake-rma.test.js`, `serial.test.js` (đủ `createTicket → diagnoseTicket → approveQuotation → handoverTicket`) | **Full Lookup + UI Smoke RMA:** `warranty-lookup.spec.js` (Tra cứu Serial `SOLD` thật/giả + STAFF mở `/portal/warranty-reception`) | ✅ Pass |

---

## 3. Phân bổ kiểm thử thủ công (Hardware & Third-Party — 25% theo Master Test Plan)
Toàn bộ 14 kịch bản kiểm thử thủ công chi tiết (Quét mã vạch chuẩn HID Keyboard Wedge, In hóa đơn nhiệt K80 / Phiếu bàn giao ca qua Print Preview, Thanh toán VNPay Sandbox thật, Responsive Mobile/Tablet & Trạng thái biên mạng) được lập thành biên bản riêng tại [06_KIEM_THU_THU_CONG_PHAN_CUNG_UI.md](./06_KIEM_THU_THU_CONG_PHAN_CUNG_UI.md).
