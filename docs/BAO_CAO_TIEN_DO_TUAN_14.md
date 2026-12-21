# BÁO CÁO TIẾN ĐỘ TUẦN 14 (14/12/2026 – 20/12/2026)

**Tên đề tài:** Nghiên cứu công nghệ MERN Stack và xây dựng website thương mại điện tử cho chuỗi cửa hàng thiết bị công nghệ.  
**Mô hình triển khai:** Nền tảng bán lẻ đa kênh Omnichannel Retail Platform (Storefront B2C, Web POS, Branch Portal, Shipper Delivery, HQ Admin) theo kiến trúc Modular Monolith (Backend) và Feature-based Architecture (Frontend).  
**Nhóm thực hiện:**
- Nguyễn Quốc Bảo – 23110182
- Trần Nguyễn Castrol – 23110185

**Giảng viên hướng dẫn:** Nguyễn Hữu Trung  
**Link GitHub Repository:** [https://github.com/Castrol-2k5/MERN-TECH-ECOMMERCE.git](https://github.com/Castrol-2k5/MERN-TECH-ECOMMERCE.git)

---

## I. MỤC TIÊU TUẦN 14 & TỔNG QUAN CÔNG VIỆC

### 1. Mục tiêu trọng tâm Tuần 14 (14/12/2026 – 20/12/2026)
- **Chuẩn hóa UI/UX toàn hệ thống Portal & Storefront:** Đồng bộ phân trang, thẻ KPI, bộ lọc/tìm kiếm, bỏ viết tắt khó hiểu và hỗ trợ click ra ngoài để tự động đóng mọi modal/drawer.
- **Tái cấu trúc Seed dữ liệu 6 tầng & Hoàn thiện luồng Khách hàng – Bảo mật – Email:** Xây dựng bộ seed chuẩn hóa có kiểm định ràng buộc toàn vẹn (`verifySeedIntegrity.js`), bổ sung xác thực Email OTP 2 bước, email xác nhận đơn/khôi phục mật khẩu, tự hủy/sửa địa chỉ đơn `PENDING` và bảo mật tra cứu bảo hành công khai.
- **Hợp nhất & Kiểm định 5 phân hệ mở rộng trên `develop` (PR #14 & PR #15):** Tích hợp hoàn chỉnh *Audit 5W1H nâng cao*, *Khuyến mãi & Mã giảm giá*, *Ví điểm Loyalty 2A+2C*, *Giao hàng nội bộ Shipper & COD* và *Dòng tiền chi nhánh (`SAFE -> BANK` & hạch toán VNPay `1A`)*.
- **Hoàn thiện trọn bộ 6 tài liệu Đặc tả Use Case (.docx):** Rà soát, tách gọn các Use Case bị gộp và đối chiếu 100% với mã nguồn thực tế cho cả 6 tác nhân (**86 Use Case**).

### 2. Những việc ĐÃ HOÀN THÀNH (100% Đạt mục tiêu Tuần 14)

#### A. Chuẩn hóa UI/UX Portal, Seed 6 tầng & Tài liệu Nghiệp vụ Super Admin (`d88bd92`, `83817e4`, `d5e1648`)
- **Tinh gọn Portal Navigation & UX (`d88bd92`, `83817e4`):** Gộp quản lý chi phí OPEX vào tab trong `PosShiftReportPage`, loại bỏ trùng lặp sidebar của `SUPER_ADMIN`, đồng bộ phân trang `DataTablePagination`, chuẩn hóa KPI cards, sửa bộ lọc tìm kiếm (kể cả `AuditTrailPage`), bỏ từ viết tắt và bổ sung click-outside đóng mọi modal/drawer.
- **Kiến trúc Seed dữ liệu 6 tầng + 12 bất biến (`d5e1648`):** Tái cấu trúc `seed.js` và `verifySeedIntegrity.js` đảm bảo toàn vẹn khóa ngoại, tồn kho – Serial – đơn hàng – ca POS – đối soát – bảo hành; đồng thời hoàn thiện tài liệu [QUY_TRINH_NGHIEP_VU_ROLE_SUPER_ADMIN.md](file:///F:/TLCN/MERN-TECH-ECOMMERCE/docs/QUY_TRINH_NGHIEP_VU_ROLE_SUPER_ADMIN.md).

#### B. Hoàn thiện Luồng Khách hàng (`CUSTOMER`), Email OTP & Bảo mật Bảo hành (`5243100`, `90433a9`, `6c45234`, `902a844`, `ac2ee59`)
- **Email & Xác thực tài khoản (`5243100`, `902a844`):** Tích hợp `nodemailer` gửi email khôi phục mật khẩu (`/forgot-password`), email xác nhận đơn B2C và **đăng ký tài khoản 2 bước qua Email OTP** (`/api/v1/auth/register/send-otp` -> `/verify-otp`, tối đa 5 lần sai, hiệu lực 10 phút).
- **Trải nghiệm Khách hàng & Quyền riêng tư (`5243100`, `ac2ee59`):**
  - Cho phép khách tự hủy đơn `PENDING` (`PATCH /my-orders/:id/cancel`) và cập nhật địa chỉ giao hàng khi đơn ở trạng thái `PENDING`/`PROCESSING` (`PATCH /my-orders/:id/shipping-address`).
  - Xóa bỏ lưu đơn hàng vào `localStorage` của khách vãng lai, thay bằng hộp thoại xác nhận đã lưu mã đơn + SĐT khi rời `/checkout/success`; nâng cấp `CartPage.jsx` xem trước tồn kho toàn chuỗi.
  - Hiển thị ngày kích hoạt & hết hạn bảo hành thật từ bảng `Serial` trên `ProfilePage`, bổ sung thông báo Toast góc phải, tìm kiếm/lọc/phân trang cho tab Thiết bị & Khiếu nại, và khóa chỉnh sửa khiếu nại đã `CLOSED`.
- **Vá lỗi & Bảo mật Bảo hành (`90433a9`, `6c45234`):** Sửa lỗi `Invalid Date` trên `WarrantyResultCard.jsx`, ẩn `devicePassword` khỏi API tra cứu công khai `verifySerial`, và bắt buộc xác minh SĐT khi duyệt báo giá công khai (`customerApprovePublic`).

#### C. Hợp nhất 5 Phân hệ Nghiệp vụ Mở rộng (PR #15 – `88a0a59`)
- **Kiểm toán 5W1H mở rộng (`c749db7` – `b71606f`):** Bổ sung `auditMutation.middleware.js` tự động ghi nhận thay đổi API và truy vết lỗi `401/403`, khóa lọc chi nhánh cho `BRANCH_MANAGER`, hiển thị timeline lịch sử thực thể trong `AuditDiffModal` và xuất CSV đa trang.
- **Khuyến mãi & Mã giảm giá (`a0c945b` – `39bca9a`):** Xây dựng `Promotion` & `PromotionRedemption` (`quote`, `reserve`, `commit`, `release`, `deleteDraft`), màn hình `AdminPromotionsPage`, tích hợp áp dụng đồng bộ trên `CheckoutPage` và `POSPage`.
- **Ví điểm Loyalty 2A+2C (`f31ff22` – `a52af0c`):** Xây dựng `LoyaltyProgram`, `LoyaltyReward`, `LoyaltyAccount`, tích điểm tự động khi hoàn tất đơn, đổi voucher thành viên (`LoyaltyPage`, `LoyaltyAdminPage`) và cơ chế **2A + 2C** thu hồi/khấu trừ điểm khi trả hàng hoặc hủy đơn.
- **Giao hàng nội bộ Shipper & COD (`294a273` – `b40d251`):** Bổ sung vai trò `SHIPPER`, vòng đời vận đơn (`ASSIGNED -> IN_TRANSIT -> DELIVERED / FAILED -> RETURNED`), kiểm tra khớp tiền thu hộ (`DELIVERY_COD_MISMATCH`), xác nhận nộp tiền COD (`remit`), nhận hoàn kho `INTACT`/`DAMAGED` và mixed-SKU packing.
- **Dòng tiền Chi nhánh (`SAFE -> BANK`) & VNPay HQ `1A` (`90b99f8` – `719db33`):** Tạo model `BranchCashDeposit` nộp két `SAFE -> BANK` tại `/portal/cashflow`, hạch toán doanh thu VNPay B2C về HQ (`1A`) không đếm trùng chi nhánh, dùng `$inc` nguyên tử trên `PosShift`, kèm bộ `seedOperations.js` và `startDemo.js` (`npm run dev:demo`).

#### D. Chuẩn hóa Trọn bộ 6 Bộ Đặc tả Use Case (.docx) — 86 Use Case
- Rà soát, tách gọn các Use Case bị gộp nặng (`UC-POS08`/`UC-POS09`, `UC-BM11`/`12`, `UC-BM13`/`14`, `UC-BM17`/`18`), bổ sung `UC-HQ24` (*Phê duyệt cấp điều hành `EXECUTIVE`*) và đối chiếu 100% với code thực tế cho cả 6 tác nhân:
  - **Khách vãng lai:** 12 Use Case (`UC-G01` – `UC-G12`)
  - **Khách hàng đã đăng nhập:** 10 Use Case (`UC-C01` – `UC-C10`)
  - **Nhân viên thu ngân:** 16 Use Case (`UC-POS01` – `UC-POS16`)
  - **Quản lý chi nhánh:** 19 Use Case (`UC-BM01` – `UC-BM19`)
  - **Nhân viên giao hàng (`SHIPPER`):** 5 Use Case (`UC-SH01` – `UC-SH05`)
  - **Quản trị chuỗi (`SUPER_ADMIN`):** 24 Use Case (`UC-HQ01` – `UC-HQ24`)

### 3. Những việc CẦN LÀM TIẾP THEO
- Cấu hình key VNPay Sandbox thật (`VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`) và SMTP Gmail vào `code/server/.env` trên môi trường trình diễn.
- Hoàn thiện ghép chương & hình ảnh minh chứng vào báo cáo tổng kết đồ án (`BaoCaoTLCN.docx`) chuẩn bị bảo vệ.

---

## II. KẾT QUẢ THỰC HIỆN CHI TIẾT & MINH CHỨNG (ATTACH EVIDENCE)

### 1. Các mốc Commit & Pull Request tiêu biểu trong Tuần 14 (Nhánh `develop`)

| Mã Commit | Nội dung Công việc (Commit Message) | Phạm vi Tác động |
|---|---|---|
| `d88bd92` / `83817e4` | `refactor(ui): standardize portal navigation, titles, tables, KPI cards, pagination, search/filters, and modal backdrop-close` | Chuẩn hóa UI/UX & OPEX tab |
| `d5e1648` | `feat(seed,docs): 6-layer normalized seed with 12 invariants and Super Admin workflow docs` | Seed 6 tầng & Tài liệu Super Admin |
| `5243100` / `902a844` | `feat(customer,auth): add nodemailer reset/order emails, self-cancel/address edit, real serial warranty & 2-step email OTP` | Khách hàng, Email & OTP 2 bước |
| `90433a9` / `ac2ee59` | `fix(security): enforce phone verification on public warranty approval...` & `feat(support,account): ...` | Bảo mật RMA & UX Thiết bị/Khiếu nại |
| `5b48bd2` | `Merge pull request #14 from Castrol-2k5/feat/super-admin-audit` | Hợp nhất PR #14 vào `develop` |
| `64a30ef` / `17b7fbd` | `feat(cashflow): implement HQ VNPay attribution (1A), safe deposits, and COD filters` | Dòng tiền `SAFE -> BANK` & `1A` |
| `4e27fa3` / `1edbf1d` | `feat(delivery): implement assign, IN_TRANSIT recovery, DAMAGED return, COD remit, and shipper guards` | Phân hệ Giao vận & `SHIPPER` |
| `d5ba57b` / `06448b1` | `feat(promotions)` & `feat(loyalty): implement earn, redeem, 2A unused revoke, and 2C refund clawback` | Khuyến mãi & Loyalty 2A+2C |
| `88a0a59` | `Merge pull request #15 from Castrol-2k5/feat/branch-cashflow-1a-and-finance` | Hợp nhất PR #15 vào `develop` |

### 2. Kết quả Kiểm thử Tự động, Lint & Production Build sau Hợp nhất (`develop` `88a0a59`)
- **Backend Integration & Unit Tests (`npm test`):** **45 / 45 test suites passed**, **313 / 313 tests passed** (thời gian chạy `287.52 s`), bao gồm đầy đủ các suite mới (`delivery.test.js`, `promotion-lifecycle.test.js`, `loyalty.test.js`, `loyalty-checkout.test.js`, `cashflow.test.js`, `register-otp.test.js`, `audit-trail.test.js`, `order-flow.test.js`, `seed-script.test.js`...).
- **Backend ESLint (`npm run lint`):** **0 errors** (19 warnings `no-unused-vars` không ảnh hưởng thực thi).
- **Frontend Production Build (`npm run build`):** Thành công (`vite v8.3.0`, `2695 modules transformed`, `✓ built in 1.48s`, 0 lỗi biên dịch).

---

## III. 🤖 NHẬT KÝ LÀM CHỦ AI (AI USAGE LOG - TC2.3)

### 📌 Trường hợp 1: Phát hiện lỗi rò rỉ dữ liệu & thiếu xác minh SĐT trên API tra cứu bảo hành công khai
- **Bối cảnh:** Khi kiểm tra các endpoint công khai cho khách vãng lai (`GET /api/v1/serials/verify/:serialNumber` và `PATCH /api/v1/warranty/track/:ticketCode/approve`), nhận thấy phản hồi có thể kèm trường `devicePassword` nội bộ và nút duyệt báo giá online chưa đối chiếu số điện thoại chủ phiếu.
- **Khắc phục & Kiểm soát:** Chỉnh sửa projection loại bỏ hoàn toàn `devicePassword` khỏi kết quả tra cứu công khai, bắt buộc kiểm tra khớp `phone` trong `customerApprovePublic` và bổ sung test kiểm chứng trước khi hợp nhất PR #14.

### 📌 Trường hợp 2: Chuẩn hóa tính nhất quán giữa Đặc tả Use Case (.docx) và Hệ thống thực tế
- **Bối cảnh:** Sau khi hợp nhất PR #14 và PR #15, một số Use Case trong tài liệu Word cũ vẫn còn dùng tên endpoint cũ (`POST /orders/pos/:id/exchange`, `GET /inventory`), nhầm điều kiện mở ca POS (chỉ ghi cho tiền mặt), gộp nhiều nghiệp vụ khác màn hình vào một bảng (`UC-BM11/12/15`, `UC-POS08`) hoặc chưa cập nhật luồng OTP 2 bước và phê duyệt `EXECUTIVE`.
- **Khắc phục & Kiểm soát:** Đối chiếu trực tiếp từng dòng code route/DTO/service và giao diện React trên `develop`, tách nhỏ các Use Case bị gộp, cập nhật chính xác từng bảng đặc tả và bảng tổng hợp cho cả 6 tác nhân (**86 Use Case**).
