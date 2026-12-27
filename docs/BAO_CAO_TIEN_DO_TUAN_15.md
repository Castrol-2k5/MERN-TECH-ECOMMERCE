# BÁO CÁO TIẾN ĐỘ TUẦN 15 (21/12/2026 – 27/12/2026)

**Tên đề tài:** Nghiên cứu công nghệ MERN Stack và xây dựng website thương mại điện tử cho chuỗi cửa hàng thiết bị công nghệ.  
**Mô hình triển khai:** Nền tảng bán lẻ đa kênh Omnichannel Retail Platform (Storefront B2C, Web POS, Branch Portal, Shipper Delivery, HQ Admin) theo kiến trúc Modular Monolith (Backend) và Feature-based Architecture (Frontend).  
**Nhóm thực hiện:**
- Nguyễn Quốc Bảo – 23110182
- Trần Nguyễn Castrol – 23110185

**Giảng viên hướng dẫn:** Nguyễn Hữu Trung  
**Link GitHub Repository:** [https://github.com/Castrol-2k5/MERN-TECH-ECOMMERCE.git](https://github.com/Castrol-2k5/MERN-TECH-ECOMMERCE.git)

---

## I. MỤC TIÊU TUẦN 15 & TỔNG QUAN CÔNG VIỆC

### 1. Mục tiêu trọng tâm Tuần 15 (21/12/2026 – 27/12/2026)
- **Hoàn thiện nghiệp vụ thương mại điện tử & kiểm thử hệ thống:** Bổ sung biến thể dung lượng sản phẩm, đánh giá sản phẩm từ đơn đã mua (`verified reviews`), thanh toán lại VNPay, xếp chồng giảm giá tự động & voucher Loyalty, đồng bộ tài liệu kiểm thử Chương 6 và `master_test_plan.md`.
- **Siết chặt chất lượng CI/CD Fullstack:** Xử lý triệt để cảnh báo ESLint Frontend, sửa lỗi lệch múi giờ trong test tự động (`Asia/Ho_Chi_Minh`) và đảm bảo pipeline GitHub Actions xanh ổn định.
- **Tái thiết kế giao diện UI/UX chuẩn thương mại (`feat/ui-ux-redesign`):** Chuẩn hóa Design System `Tech Blue-Slate` dùng chung, đồng bộ bảng biểu – huy hiệu – nút bấm – phân trang trên Portal/Storefront/POS, nâng cấp hiển thị giá & khám phá khuyến mãi tại quầy POS, và khóa quyền đặt đơn B2C đối với tài khoản nội bộ.
- **Phát triển gói giao diện mùa vụ tùy chọn (`feat/seasonal-themes`):** Xây dựng bộ giao diện **Mặc định / Giáng Sinh (Noel) / Tết Nguyên Đán** tải động (`React.lazy`) không làm tăng initial bundle, kết nối trực tiếp dữ liệu CTKM thật vào sa bàn tương tác 3D.

### 2. Những việc ĐÃ HOÀN THÀNH (100% Đạt mục tiêu Tuần 15)

#### A. Hoàn thiện Thương mại Điện tử, Biến thể Sản phẩm & Đánh giá Xác thực (PR #26 – #32)
- **Chuẩn hóa Seed, VNPay Retry & Khả năng chống chịu mất mạng (`045f696`, `dd873a0`):** Đồng bộ bộ seed 6 tầng, dọn dẹp luồng `StockTransfer`, bổ sung luồng **thanh toán lại VNPay** khi khách hủy giao dịch và cải thiện `ErrorBoundary` hiển thị thân thiện khi mất mạng hoặc lỗi tải dynamic module.
- **Biến thể dung lượng & Đánh giá sản phẩm đã mua (`5011baf`, `547e34c`, `c218e30`):** Mở rộng catalog demo với các biến thể dung lượng lưu trữ (`storage variants`), gỡ bỏ nút đăng nhập nhanh tài khoản demo khỏi màn hình `/login`, triển khai xuất bản đánh giá sản phẩm xác thực từ đơn hàng và hiển thị đầy đủ tên người đánh giá.
- **Xếp chồng Khuyến mãi & Hoàn thiện Luồng Giao vận (`89607dc`, `82ba983`, `af95167`, `8313a72`):** Cập nhật điều kiện áp dụng khuyến mãi, phần thưởng tại checkout, hiển thị chiến dịch ưu đãi trên Storefront, kiểm chứng xếp chồng giảm giá tự động với voucher Loyalty trong luồng COD giao hàng và chuẩn hóa nhãn truy cập (`accessible login labels`) trên Playwright.

#### B. Củng cố CI/CD, Kiểm thử Tự động & Tài liệu Chương 6 (`55058d8`, `9d1ff56`, `7c75c33`, `00c632b`)
- **Đồng bộ Tài liệu Kiểm thử & Pipeline (`55058d8`, `9d1ff56`):** Hoàn thiện báo cáo kiểm thử Chương 6, Phụ lục F kèm ảnh minh chứng và cập nhật `master_test_plan.md` v2.
- **Siết chặt ESLint & Vá lỗi múi giờ (`7c75c33`, `00c632b`):** Dọn sạch cảnh báo lint Frontend để bật kiểm tra lint nghiêm ngặt trong CI; sửa lỗi lệch ngày UTC trong `roster-attendance.test.js` bằng múi giờ chuẩn `Asia/Ho_Chi_Minh`.

#### C. Tái thiết kế UI/UX Chuẩn Thương mại & Siết chặt RBAC Checkout (Nhánh `feat/ui-ux-redesign`)
- **Design System & Bộ Component dùng chung (`ccfb215`):** Thiết lập bảng màu `Tech Blue-Slate` thống nhất và gom các thành phần giao diện dùng chung (bảng, phân trang, huy hiệu trạng thái, modal, nút bấm) về thư mục chung.
- **Đồng bộ Portal Quản trị & Kho tổng (`9fd29be`):** Tái thiết kế `Admin`, `Branch`, và đặc biệt **bảng phiếu nhập kho (`PurchaseOrdersTab.jsx`) + modal chi tiết (`PurchaseDetailModal.jsx`)** — tóm tắt 2 dòng cố định chiều cao chống vỡ giao diện khi đơn nhiều SKU, huy hiệu tiếng Việt, modal `size="xl"`, bảng có tìm kiếm và chip Serial thu gọn/mở rộng.
- **Đồng bộ Storefront (`b2a87ea`):** Làm mới giao diện trang chủ, danh mục, chi tiết sản phẩm, giỏ hàng, thanh toán, tài khoản, tra cứu bảo hành và xác thực.
- **Nâng cấp Quầy Thu ngân POS & API Ưu đãi (`4e8df8b`, `d983ccb`):**
  - Mở API `GET /api/v1/promotions/pos-offers` và bổ sung `loyaltyBalance` trong `customerLookup.service.js`.
  - Thiết kế lại thẻ giỏ hàng POS 2 tầng gọn gàng, bổ sung `PosPromotionsModal.jsx` + `posOfferEvaluator.js` giúp thu ngân xem trực tiếp CTKM đang chạy, sắp xếp lại `PosCheckoutPanel` thành 4 vùng rõ ràng, vô hiệu hóa VNPAY QR (hiển thị `"Sắp hỗ trợ"`).
  - Đồng bộ hiển thị khoảng giá gốc `originalPrice` cho sản phẩm nhiều SKU với định dạng gạch ngang dễ đọc (`12px`) và huy hiệu `-%` bên dưới giá bán trên cả 4 góc nhìn POS; sửa lỗi thanh cuộn ngang tối trong `.portal-theme`.
- **Sửa xung đột E2E Playwright & Chặn tài khoản nội bộ mua hàng B2C (`be0cab3`, `29959f4`):**
  - Đổi `aria-label` nút ẩn/hiện mật khẩu từ `'Hiện mật khẩu'`/`'Ẩn mật khẩu'` sang `'Hiện ký tự'`/`'Ẩn ký tự'` tránh đụng selector `page.getByLabel('Mật khẩu')` của Playwright.
  - Bổ sung chặn quyền ở cả Backend (`403 INTERNAL_ROLE_B2C_FORBIDDEN` trong `orderCheckout.service.js`) và Frontend (`ProductCard`, `ProductDetailPage`, `CartPage`, `CheckoutPage`) ngăn nhân viên/quản lý/admin đặt đơn online B2C ảnh hưởng tồn kho thật, kèm unit/integration test.

#### D. Bộ Giao diện Mùa vụ Tùy chọn: `Mặc định / Giáng Sinh (Noel) / Tết Nguyên Đán` (Nhánh `feat/seasonal-themes`)
- **Kiến trúc tải động `React.lazy` & Phân tầng 3 mức UX (`f1d4523`):**
  - Mặc định mở web ở chế độ `Tech Blue-Slate` (**0 byte CSS/JS mùa vụ tải thêm**); nút đổi mùa gọn ngay trên Topbar (`✨ Mặc định` / `❄️ Noel` / `🧧 Tết`) kèm tắt/bật hiệu ứng rơi và đổi `Mai Vàng / Đào Hồng`, lưu vào `localStorage` và tự dọn sạch khi sang `/portal` hoặc `/portal/pos`.
  - **Trang chủ (`/`):** Đầy đủ Banner đóng khung 3 slide (thành phố tuyết + mặt trăng + xe tuần lộc bóng đen vòng cung cho Noel; phố cổ chùa tháp + **Rồng Vàng 22 đốt 4 chân vuốt phun lửa + pháo hoa** cho Tết), sa bàn CSS 3D thật (**Cây thông 3D + 4 hộp quà 3D** / **Cây Mai-Đào 3D sum xuê + 4 bao lì xì 3D `LỘC/TÀI/PHÚC/XUÂN`**), modal `<dialog>` phóng to 3D, **Ông già Noel ống khói** & **Chú Lân Sư Rồng múa trống hội**.
  - **Kết nối dữ liệu thật:** Tự ánh xạ CTKM online đang chạy (`buildSeasonalGifts.js`): khi `> 4` CTKM, 3 ô đầu hiển thị 3 ưu đãi lớn nhất và ô thứ 4 xoay vòng các CTKM còn lại; khi `≤ 4` CTKM, bù thêm quyền lợi thật của cửa hàng (*Click & Collect 30p*, *Bảo hành Serial*, *Freeship 2h*).
  - **Tối ưu hiệu năng 60fps:** Không gọi `setState` trong `requestAnimationFrame`, tự tạm dừng bằng `IntersectionObserver` khi cuộn khuất, dừng khi ẩn tab/`prefers-reduced-motion`; trang Giỏ hàng/Thanh toán/Đăng nhập giữ gọn không che nút thao tác.

### 3. Những việc CẦN LÀM TIẾP THEO
- Mở Pull Request cho `feat/ui-ux-redesign` (đã xanh CI) và `feat/seasonal-themes` để hợp nhất vào `develop` / `main`.
- Chạy tổng duyệt kịch bản demo trực tiếp 3–5 vai trò trên môi trường trình diễn (cấu hình đầy đủ VNPay Sandbox & SMTP Gmail) và hoàn thiện slide bảo vệ đồ án.

---

## II. KẾT QUẢ THỰC HIỆN CHI TIẾT & MINH CHỨNG (ATTACH EVIDENCE)

### 1. Các mốc Commit & Pull Request tiêu biểu trong Tuần 15

| Mã Commit | Nội dung Công việc (Commit Message) | Phạm vi Tác động |
|---|---|---|
| `045f696` / `dd873a0` | `feat(seed,pos,checkout)` & `Improve storefront filters, variants, checkout, and catalog data` | PR #26, #27: Seed 6 tầng, VNPay retry, offline ErrorBoundary, bộ lọc Storefront |
| `55058d8` / `9d1ff56` | `chore(ci,test,docs)` & `docs(test): add Chapter 6 testing report, Appendix F and evidence screenshots` | Đồng bộ CI, Master Test Plan v2 & Tài liệu kiểm thử Chương 6 |
| `7c75c33` / `00c632b` | `chore(ci): enforce strict frontend lint check` & `fix(test): use Asia/Ho_Chi_Minh date...` | Siết chặt ESLint Frontend & vá lỗi múi giờ UTC |
| `5011baf` / `547e34c` | `feat(products): add storage variants...` & `fix(auth): remove demo account shortcuts...` | PR #29, #30: Biến thể dung lượng & làm sạch màn hình `/login` |
| `50ee4a1` | `Merge pull request #32 from Castrol-2k5/feat/product-reviews-and-commerce-updates` | Đánh giá xác thực từ đơn hàng, xếp chồng giảm giá & nhãn E2E |
| `ccfb215` / `9fd29be` / `b2a87ea` | `feat(ui)`, `feat(portal)`, `feat(storefront)` | Tái thiết kế Design System `Tech Blue-Slate`, Portal, PO table & Storefront |
| `4e8df8b` / `d983ccb` | `feat(server): expose active POS offers API...` & `feat(pos): redesign POS workspace...` | Khám phá ưu đãi POS, thiết kế lại giỏ/checkout & khoảng giá gốc |
| `be0cab3` / `29959f4` | `fix(auth): avoid password toggle aria-label...` & `feat(auth): restrict internal staff roles...` | Vá Playwright E2E login & RBAC chặn nhân viên đặt đơn B2C |
| `f1d4523` | `feat(storefront): add lazy-loaded Noel and Tet seasonal themes` | Nhánh `feat/seasonal-themes`: Bộ giao diện Noel & Tết tải động + 3D + CTKM thật |

### 2. Kết quả Kiểm thử Tự động, Lint, Build & Bundle Budget
- **Backend (`code/server`):**
  - **ESLint (`npm run lint`):** **0 errors, 0 warnings**.
  - **Automated Tests (`test:coverage` & `order-flow.test.js`):** Toàn bộ **47 / 47 suites, 338 / 338 tests** đạt xanh (sau khi bổ sung test RBAC nội bộ trong `order-flow.test.js` đạt **42 / 42 pass**).
- **Frontend (`code/client` — xác thực trên `feat/seasonal-themes` `f1d4523`):**
  - **ESLint (`npm run lint`):** **0 errors, 0 warnings**.
  - **Node Unit Tests (`npm test`):** **12 / 12 pass**.
  - **Vitest Unit & Component Tests (`npm run test:coverage`):** **10 / 10 test files, 28 / 28 tests pass** (gồm 6 test mới cho `seasonalGifts.test.js` và `seasonalStorage`).
  - **Vite Production Build (`npm run build`):** Thành công (`✓ built in 783ms`, 2773 modules transformed, các component mùa vụ tách thành chunk lazy riêng).
  - **Initial Bundle Check (`npm run check:bundle`):** **`Storefront JS: 499,444 bytes (157,377 gzip)`** — đảm bảo nghiêm ngặt dưới ngưỡng **`500,000 bytes`** của CI (giảm `442 bytes` so với mốc `499,886 bytes` trước đó nhờ lazy-load `ClickAndCollectBanner`).

---

## III. 🤖 NHẬT KÝ LÀM CHỦ AI (AI USAGE LOG - TC2.3)

### 📌 Trường hợp 1: Sửa lỗi xung đột Playwright `getByLabel('Mật khẩu')` & kiểm soát ngân sách bundle `< 500 kB`
- **Bối cảnh:** Sau khi tái thiết kế biểu mẫu đăng nhập/đăng ký và bổ sung API `getPosOffers`, CI báo lỗi 9/12 ca Playwright E2E tại `e2e/login.js:4` và `check:bundle` vượt ngưỡng 239 bytes (`500,239 bytes`).
- **Khắc phục & Kiểm soát:** Truy vết nguyên nhân do `aria-label="Hiện mật khẩu"` trùng khớp chuỗi con với `getByLabel('Mật khẩu')` và `getPosOffers` nằm trong chunk tĩnh `promotionService.js`. Đã đổi nhãn nút sang `'Hiện ký tự'`/`'Ẩn ký tự'`, chuyển `getPosOffers` sang lazy `posService.js` và tách lazy `ClickAndCollectBanner` cùng toàn bộ gói mùa vụ — đưa `Storefront JS` về **`499,444 bytes`** và xanh toàn bộ kiểm thử.

### 📌 Trường hợp 2: Sửa lỗi nuốt sự kiện `click` trên hộp quà/bao lì xì CSS 3D & chặn nhân viên đặt đơn B2C
- **Bối cảnh:** Khi xoay sa bàn 3D bằng chuột, thao tác bấm mở hộp quà/bao lì xì bị trình duyệt nuốt mất sự kiện `click`; đồng thời kiểm tra phân quyền phát hiện tài khoản nội bộ (`SUPER_ADMIN`, `BRANCH_MANAGER`, `STAFF`) vẫn có thể lên đơn online B2C ảnh hưởng tồn kho thật.
- **Khắc phục & Kiểm soát:** Gỡ `setPointerCapture` trên viewport 3D (chuyển `pointermove`/`pointerup` sang `window` với ngưỡng kéo `> 6px`), tách vùng bấm cây `.tree-hit-core`, đưa toast/pháo giấy vào trong `<dialog>` top-layer khi phóng to; đồng thời chặn `403 INTERNAL_ROLE_B2C_FORBIDDEN` ở tầng service Backend kèm guard UI và kiểm chứng bằng unit/integration test.
