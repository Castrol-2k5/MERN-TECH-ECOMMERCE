# KẾ HOẠCH KIỂM THỬ TOÀN DIỆN DỰ ÁN (MASTER TEST PLAN)
**HỆ THỐNG THƯƠNG MẠI ĐIỆN TỬ & BÁN LẺ ĐA KÊNH MẬT THIẾT (MERN RETAIL PLATFORM)**

---

- **Dự án:** MERN-TECH-ECOMMERCE (Website TMĐT & Quầy POS Chuỗi Thiết bị Công nghệ)
- **Tiêu chuẩn áp dụng:** Chuẩn quốc tế **IEEE 829 / ISO/IEC/IEEE 29119** & **Rubric Đồ án Tốt nghiệp / Chuyên ngành CNPM (TC2.5 - Mức 5 Xuất sắc)**
- **Vai trò thực hiện:** Chuyên gia Đảm bảo Chất lượng Phần mềm (Lead QA / Software Testing Architect)
- **Phiên bản tài liệu:** v2.0.0 (Cập nhật đồng bộ thực tế nghiệm thu)
- **Ngày lập / Cập nhật:** Tháng 10/2026 — Cập nhật lần cuối: 25/12/2026

---

## 📑 MỤC LỤC TỔNG QUAN

1. [Mục tiêu Kiểm thử & Cam kết Rubric Mức 5 (TC2.5)](#1-mục-tiêu-kiểm-thử--cam-kết-rubric-mức-5-tc25)
2. [Phạm vi Kiểm thử (Scope of Testing: In-Scope vs Out-of-Scope)](#2-phạm-vi-kiểm-thử-scope-of-testing)
3. [Chiến lược 4 Mức độ Kiểm thử (4 Test Levels Architecture)](#3-chiến-lược-4-mức-độ-kiểm-thử-4-test-levels-architecture)
4. [Phân định Ranh giới: Automated Testing vs Manual Testing (Tỷ lệ 96,62% / 3,38%)](#4-phân-định-ranh-giới-automated-testing-vs-manual-testing)
5. [Môi trường Kiểm thử & Chiến lược Dữ liệu (Environment & Test Data Strategy)](#5-môi-trường-kiểm-thử--chiến-lược-dữ-liệu)
6. [Quy trình Quản lý Lỗi & Đảm bảo Chất lượng (Defect Lifecycle & Quality Gates)](#6-quy-trình-quản-lý-lỗi--đảm-bảo-chất-lượng)
7. [Tiêu chí Nghiệm thu, Đình chỉ và Phục hồi (Suspension & Resumption Criteria)](#7-tiêu-chí-nghiệm-thu-đình-chỉ-và-phục-hồi)
8. [MA TRẬN KỊCH BẢN KIỂM THỬ CHI TIẾT CHO 5 PHÂN HỆ CỐT LÕI (Test Cases Matrix)](#8-ma-trận-kịch-bản-kiểm-thử-chi-tiết)
   - 8.1. Phân hệ Xác thực, Phân quyền RBAC & Data Scoping
   - 8.2. Phân hệ Danh mục, Dynamic Schema & Dynamic Filter Engine
   - 8.3. Phân hệ Tồn kho Đa chi nhánh & Tranh chấp Concurrency (Zero Overselling)
   - 8.4. Phân hệ Vòng đời Serial/IMEI & Bảo hành Điện tử (e-Warranty)
   - 8.5. Phân hệ Quầy POS (Hardware Barcode, In hóa đơn K80) & Checkout B2C
9. [Kịch bản Kiểm thử Phi chức năng (Non-Functional Testing & KPI Verification)](#9-kịch-bản-kiểm-thử-phi-chức-năng)

---

## 1. MỤC TIÊU KIỂM THỬ & CAM KẾT RUBRIC MỨC 5 (TC2.5)

Kế hoạch này được thiết kế để đảm bảo hệ thống đạt mức chất lượng sản phẩm công nghiệp và thỏa mãn **100% điều kiện tối đa của Tiêu chí TC2.5 (Mức 5 - Xuất sắc: 4.5 – 5.0 điểm)** trong Rubric Đồ án:

| Tiêu chí Rubric TC2.5 (Mức 5) | Chỉ số Cam kết (Target Metrics) | Giải pháp Minh chứng trong Dự án |
| :--- | :--- | :--- |
| **≥ 4 tầng kiểm thử** | Đạt **5 tầng kiểm thử**: Unit, Integration/API, E2E UI, Phi chức năng (Performance/Security), và Manual OAT (cộng thêm UAT người dùng thực tế TC2.7). | Cấu trúc thư mục test, kịch bản CI 6 chặng và hồ sơ minh chứng tại `docs/minh_chung/`. |
| **Độ phủ dòng lệnh (Code Coverage)** | $\ge 70\%$ dòng lệnh trên toàn bộ các mô-đun nghiệp vụ cốt lõi (Thực tế đạt **81,79% Lines / 80,79% Statements**). | Jest HTML Coverage Report (`code/server/coverage/lcov-report/index.html`). |
| **Tỷ lệ Test tự động (Automated Test Ratio)** | $\ge 70\%$ tổng số test cases (Thực tế đạt **96,62% Tự động / 3,38% Thủ công**). | **372/385 test cases tự động** (328 Jest + 19 Vitest + 9 Node `--test` + 12 Playwright E2E + 4 Autocannon) & 13 ca thủ công. |
| **Tỷ lệ Pass CI cuối cùng** | **100% Test Pass** trên nhánh `main` và `develop`. | GitHub Actions Workflow `.github/workflows/ci.yml` chạy tự động không có lỗi fail. |
| **Quản lý Lỗi (Defect Management)** | **0 Bug mức Critical/Blocker** tồn tại tại thời điểm bảo vệ. | Nhật ký Defect khép kín (`04_NHAT_KY_DEFECT_VA_REGRESSION.md`) — **0 defect mở ở mọi mức độ** (kể cả Minor sau commit `7c75c33`). |
| **Tính truy vết (Traceability)** | **100% Test Case** liên kết trực tiếp với Acceptance Criteria (AC), bao phủ ca dương, ca âm và ca biên. | Bảng RTM (`02_RTM_TRUY_VET_KIEM_THU.md`) & đối soát 28 User Story Chương 6. |

---

## 2. PHẠM VI KIỂM THỬ (SCOPE OF TESTING)

### 2.1. Trong phạm vi (In-Scope)
- **Tầng Xác thực & Phân quyền:** JWT Refresh Token (HttpOnly Cookie + Rotation), Access Token (In-memory), bảo mật RBAC **5 vai trò** (`SUPER_ADMIN`, `BRANCH_MANAGER`, `STAFF`, `SHIPPER`, `CUSTOMER`), và cơ chế Data Scoping dữ liệu đa chi nhánh.
- **Tầng Quản lý Sản phẩm:** Catalog sản phẩm công nghệ, Dynamic Schema cấu hình thuộc tính động (`attributes`), bộ lọc cấu hình đa chiều (`$all`, `$elemMatch`).
- **Tầng Tồn kho & Tranh chấp giao dịch:** Cập nhật số lượng tồn kho theo chi nhánh, xử lý bất đồng bộ, chống bán vượt tồn kho (Zero Overselling Race Condition).
- **Tầng Serial/IMEI & Bảo hành:** Máy trạng thái 5 bước (`IN_STOCK` ➔ `RESERVED` ➔ `SOLD` ➔ `WARRANTY` ➔ `TRANSIT`), kích hoạt bảo hành điện tử, quy trình RMA tại quầy và tra cứu Public.
- **Tầng Bán hàng Quầy POS, Giao vận COD & Dòng tiền:** Giao diện quầy thu ngân phím tắt (`F2`), bắt sự kiện đầu đọc mã vạch chuẩn USB HID, in hóa đơn nhiệt K80 (`@media print`), đặt hàng trực tuyến Click & Collect, giao vận COD của Shipper, đối soát ca két & nộp tiền `SAFE -> BANK`, khuyến mãi & điểm thưởng Loyalty.
- **Kiểm thử Phi chức năng:** Đo lường các chỉ số KPI ($T_{\text{avg}} < 200\text{ms}$), kiểm thử bảo mật lỗ hổng OWASP Top 10 (Injection, Broken Object Level Auth/IDOR), quét secret (Gitleaks), quét container image (Trivy).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Các ứng dụng di động bản địa (Native iOS/Android App) — Đã thống nhất chỉ kiểm thử Web Responsive.
- Quy trình thẩm định tín dụng, eKYC trả góp ngân hàng bên thứ ba.
- Quy trình bóc tách linh kiện và sửa chữa vi mạch RMA tại xưởng kỹ thuật chuyên sâu.

---

## 3. CHIẾN LƯỢC 4 MỨC ĐỘ KIỂM THỬ (4 TEST LEVELS ARCHITECTURE)

Theo chuẩn V-Model và ISTQB, quy trình kiểm thử dự án được triển khai tuần tự và liên tục qua 4 mức độ chính (cộng thêm tầng phi chức năng):

```mermaid
flowchart TD
    subgraph Level4["Mức độ 4: Acceptance Testing (Kiểm thử Chấp nhận)"]
        UAT["UAT Người dùng Thật (Chủ cửa hàng, Thu ngân, Khách mua)"]
        OAT["Operational Acceptance (Vận hành POS phần cứng & In Bill)"]
    end

    subgraph Level3["Mức độ 3: System Testing (Kiểm thử Hệ thống & Phi chức năng)"]
        E2E["End-to-End Testing (Playwright: Luồng Mua hàng & Tra cứu)"]
        PERF["Performance & Concurrency (K6: KPI Latency & Race Conditions)"]
        SEC["Security & RBAC Penetration (ZAP / OWASP Checks)"]
    end

    subgraph Level2["Mức độ 2: Integration Testing (Kiểm thử Tích hợp)"]
        API["RESTful API Testing (Supertest + Express Routers)"]
        DB["MongoDB In-Memory State & Indexes Verification"]
        MID["Middleware Pipelines (Protect -> Authorize -> ScopeBranch)"]
    end

    subgraph Level1["Mức độ 1: Unit Testing (Kiểm thử Đơn vị)"]
        DTO["Zod DTO Validation (Register, Order, Serial Schemas)"]
        UTILS["Utility Functions & Business Calculations"]
        HOOKS["Frontend Custom Hooks (useBarcodeScanner, useCart)"]
    end

    Level1 --> Level2
    Level2 --> Level3
    Level3 --> Level4
```

### 3.1. Mức độ 1: Unit Testing (Kiểm thử Đơn vị)
- **Đối tượng:** Các hàm xử lý độc lập, quy tắc nghiệp vụ nhỏ, DTO Validation (Zod), Middleware xác thực RBAC, Custom Hook React.
- **Mục tiêu:** Phát hiện lỗi cú pháp, tính toán sai, hoặc validation hổng ngay khi viết code.
- **Kỹ thuật:** Phân vùng tương đương (Equivalence Partitioning), Phân tích giá trị biên (Boundary Value Analysis).
- **Công cụ:** Backend dùng **Jest**, Frontend dùng **Vitest** (6 files, 19 cases) kết hợp **Node `--test`** (3 files, 9 cases: `auth-cart.test.js`, `storefront-pos.test.js`, `variants.test.js`).

### 3.2. Mức độ 2: Integration Testing (Kiểm thử Tích hợp)
- **Đối tượng:** Sự tương tác giữa Express Router ➔ Middleware ➔ Controller ➔ Service ➔ MongoDB Model.
- **Mục tiêu:** Xác minh các module giao tiếp trơn tru, câu truy vấn Mongoose với Index hoạt động chính xác, cơ chế khóa session cookie hoạt động chuẩn.
- **Kỹ thuật:** Mock cơ sở dữ liệu cô lập bằng `mongodb-memory-server`, gửi request HTTP qua `supertest`.

### 3.3. Mức độ 3: System Testing (Kiểm thử Hệ thống & Phi chức năng)
- **Đối tượng:** Toàn bộ hệ sinh thái chạy phối hợp (Client Vite + Server Express + Database MongoDB).
- **Mục tiêu:**
  - **Chức năng (E2E):** Kiểm tra trọn vẹn hành trình người dùng (User Journeys) từ khi tìm kiếm máy, thêm giỏ hàng, đặt đơn, trừ tồn kho đến kích hoạt bảo hành.
  - **Phi chức năng:** Kiểm thử chịu tải (Stress/Load), kiểm thử đồng thời (Race Condition: 2 người tranh chấp 1 sản phẩm còn lại), và kiểm thử bảo mật (Data isolation giữa các chi nhánh).
- **Công cụ:** **Playwright** (E2E Browser Automation), **K6 / Autocannon** (Performance & Concurrency).

### 3.4. Mức độ 4: Acceptance Testing (Kiểm thử Chấp nhận - UAT)
- **Đối tượng:** Toàn bộ sản phẩm hoàn thiện đặt trong môi trường kinh doanh thực tế.
- **Mục tiêu:** Xác nhận phần mềm đáp ứng đúng nhu cầu nghiệp vụ của 3 nhóm đối tượng: Khách hàng cá nhân, Nhân viên thu ngân POS, và Quản lý chuỗi cửa hàng.
- **Kỹ thuật:** Kịch bản thực nghiệm người dùng thực tế (Alpha/Beta testing theo tiêu chí TC2.7 của đồ án).

---

## 4. PHÂN ĐỊNH RANH GIỚI: AUTOMATED TESTING VS MANUAL TESTING

Dự án đạt tỷ lệ thực tế **96,62% Tự động hóa (372/385 cases) / 3,38% Kiểm thử Thủ công (13/385 cases)** nhằm tối ưu hóa nguồn lực và độ tin cậy trên CI/CD:

```
┌────────────────────────────────────────────────────────────────────────┐
│              TỔNG SỐ TEST CASES TOÀN HỆ THỐNG (385 CASES)             │
├────────────────────────────────────────┬───────────────────────────────┤
│   AUTOMATED TESTING (372 Cases - 96,6%)│ MANUAL TESTING (13 Cases - 3%)│
├────────────────────────────────────────┼───────────────────────────────┤
│ • Backend Jest: 46 suites / 328 cases  │ • Mô phỏng USB HID Barcode    │
│ • Frontend Vitest: 6 files / 19 cases  │   (PosBarcodeBar + phím F2)   │
│ • Frontend Node --test: 3 files / 9    │ • Print Preview hóa đơn K80 & │
│ • Playwright E2E: 5 specs / 12 cases   │   phiếu bàn giao ca POS       │
│ • Autocannon Perf: 4 APIs (< 200ms)    │ • VNPay Sandbox (00 & 24) &   │
│ • k6 Load Test (2 scenarios Staging)   │   VietQR tại quầy POS         │
│ • Gitleaks + Trivy + npm audit (CI)    │ • Responsive & Offline/Empty  │
└────────────────────────────────────────┴───────────────────────────────┘
```

### 4.1. Danh mục TỰ ĐỘNG HÓA HOÀN TOÀN (Automated Testing)
1. **Validation & DTOs:** Tự động hóa bằng các test case đơn vị kiểm tra dữ liệu đầu vào (Zod schemas: số điện thoại Việt Nam, độ dài mật khẩu, giá tiền, GPS Coordinates).
2. **RESTful API Contracts:** Tự động hóa 100% endpoints bằng Supertest (Headers, HTTP Status Code 200/201/400/401/403/404/409, Response Body).
3. **Phân quyền & Rò rỉ dữ liệu (Security Scoping):** Tự động giả lập Token của Customer gửi request vào route Admin hoặc Staff Chi nhánh A cố ý truyền `branchId` của Chi nhánh B -> Kiểm tra hệ thống tự động chặn hoặc ghi đè đúng chi nhánh.
4. **Mô phỏng Tranh chấp Tồn kho (Race Condition Simulation):** Viết script gửi song song đồng thời (`Promise.all`) 2-10 request mua chiếc máy cuối cùng tại chi nhánh -> Kiểm tra cơ chế `$inc` đảm bảo chỉ duy nhất 1 đơn thành công, các đơn sau trả về `409 Conflict`, tồn kho không âm.
5. **E2E Web Storefront & Tra cứu Bảo hành:** Sử dụng Playwright headless chạy luồng: Truy cập Web ➔ Tìm kiếm "Laptop" ➔ Lọc RAM 16GB ➔ Thêm vào giỏ hàng ➔ Điền thông tin giao hàng ➔ Kiểm tra đơn hàng tạo thành công trong DB.

### 4.2. Danh mục KIỂM THỬ THỦ CÔNG (13 ca `MAN-01` → `MAN-13` tại `docs/minh_chung/06_KIEM_THU_THU_CONG_PHAN_CUNG_UI.md`)
1. **Đầu đọc Mã vạch chuẩn USB HID (`PosBarcodeBar` + `useBarcodeScanner` + `usePosAudio`):**
   - *Phương pháp:* Mô phỏng chuẩn USB HID Keyboard Wedge bằng cách nhấn phím tắt `F2` và nhập/dán nhanh chuỗi SKU Barcode / Serial `IN_STOCK` + `Enter` trên `/portal/pos`, kiểm tra phản hồi âm thanh thành công/lỗi và tự động gán Serial vào giỏ POS (`MAN-01` → `MAN-03`).
2. **In Hóa đơn Nhiệt K80 & Phiếu Bàn Giao Ca (`InvoiceK80Modal`, `ShiftHandoverPrintModal`):**
   - *Phương pháp:* Gọi `window.print()` và kiểm tra qua **Chrome Print Preview / Export PDF** khổ 80mm để bảo đảm CSS `@media print` không bị tràn lề hay vỡ dòng (`MAN-04`, `MAN-05`).
3. **Cổng Thanh toán Trực tuyến VNPay Sandbox & VietQR:**
   - *Phương pháp:* Thực hiện redirect thật sang cổng **VNPay Sandbox** bằng thẻ test NCB (kiểm tra cả luồng thành công `vnp_ResponseCode=00` và hủy giao dịch `24`) và kiểm tra hiển thị mã VietQR tại quầy POS (`MAN-06` → `MAN-08`).
4. **Responsive UI, Trạng thái biên & Phím tắt POS:**
   - *Phương pháp:* Kiểm tra hiển thị trên DevTools Mobile (`390×844`) và Tablet (`768×1024`), trạng thái danh sách trống (Empty State), trạng thái mất mạng (Offline) và phím tắt `F2` + chuyển đổi đa tab đơn POS (`MAN-09` → `MAN-13`).
5. **Đánh giá Trải nghiệm Người dùng (UAT) theo Rubric TC2.7:**
   - *Phương pháp:* Tổ chức thực nghiệm với ≥ 10 người dùng thật theo biểu mẫu `docs/minh_chung/05_THUC_NGHIEM_NGUOI_DUNG_UAT_SUS.md` để đo Task Success Rate và điểm SUS.

---

## 5. MÔI TRƯỜNG KIỂM THỬ & CHIẾN LƯỢC DỮ LIỆU

### 5.1. Kiến trúc Môi trường Kép (Dual Environment Architecture)

```
┌────────────────────────────────────────────────────────────────────────┐
│ MÔI TRƯỜNG 1: AUTOMATED CI ENVIRONMENT (GitHub Actions / Local Jest)   │
│ • Database: mongodb-memory-server (Ephemeral In-Memory DB)             │
│ • Đặc điểm: Tự khởi tạo trong RAM, tự chạy Migration & Index, tự dọn  │
│   sạch dữ liệu 100% sau mỗi suite test. Chạy độc lập, không phụ thuộc  │
│   vào internet hay database ngoài.                                     │
├────────────────────────────────────────────────────────────────────────┤
│ MÔI TRƯỜNG 2: DEMO / STAGING & MANUAL TESTING ENVIRONMENT              │
│ • Server: Node.js 22.x (PORT 5000), Client: Vite (PORT 5173) / Vercel  │
│ • Database: startDemo.js (MongoMemoryReplSet) hoặc MongoDB Atlas       │
│ • Test Data: Seed 6 tầng chuẩn (`npm run seed` — 31 collections,       │
│   đạt 16/16 bất biến dữ liệu):                                         │
│   - 05 Chi nhánh: BR-HQ + 4 Showroom (Q1, Thủ Đức, Tân Bình, Hà Nội)   │
│   - 21 Tài khoản mẫu: Admin, Manager, Staff, Shipper, Customer         │
│   - 26 Sản phẩm (38 SKU) kèm thông số kỹ thuật động & Serial/IMEI      │
└────────────────────────────────────────────────────────────────────────┘
```

### 5.2. Danh mục Tài khoản & Dữ liệu Test Mẫu Chuẩn (Khớp `seed.js`)

| Vai trò (Role) | Tài khoản Đăng nhập | Mật khẩu Mặc định | Chi nhánh Gán | Mục đích Kiểm thử |
| :--- | :--- | :--- | :--- | :--- |
| **SUPER_ADMIN** | `admin@techstore.com` | `123456` | Toàn hệ thống (ALL) | Test quản trị toàn quyền, HQ Command Center, điều chuyển kho, báo cáo tổng. |
| **BRANCH_MANAGER**| `manager.q1@techstore.com` | `123456` | Chi nhánh Quận 1 (`BR-Q1`) | Test phê duyệt hai cấp, quản lý nhân viên, tồn kho và dòng tiền Q1. |
| **STAFF** (POS) | `staff.q1@techstore.com` | `123456` | Chi nhánh Quận 1 (`BR-Q1`) | Test bán hàng POS, quét Serial, tiếp nhận bảo hành RMA tại Q1. |
| **STAFF** (Chi nhánh khác)| `staff.tduc@techstore.com` | `123456`| Chi nhánh Thủ Đức (`BR-TDUC`) | Test ranh giới Data Scoping (cấm xem đơn/kho của Q1). |
| **SHIPPER** | `shipper.q1@techstore.com` | `123456` | Chi nhánh Quận 1 (`BR-Q1`) | Test nhận chuyến giao, xác nhận giao thành công/thất bại & đối soát COD. |
| **CUSTOMER** | `customer@gmail.com` | `123456` | Không | Test đặt hàng B2C, theo dõi đơn, ví điểm thưởng, tra cứu bảo hành. |

---

## 6. QUY TRÌNH QUẢN LÝ LỖI & ĐẢM BẢO CHẤT LƯỢNG

Để đáp ứng tiêu chí **"0 defect mức Critical/Blocker; có bug tracker với vòng đời lỗi và regression test"** của Rubric TC2.5 Mức 5:

### 6.1. Vòng đời Lỗi (Defect Lifecycle State Machine)

```mermaid
stateDiagram-v2
    [*] --> NEW: Phát hiện lỗi (Tester / QA)
    NEW --> TRIAGED: Phân loại mức độ (Lead QA)
    TRIAGED --> IN_PROGRESS: Tiếp nhận & Sửa lỗi (Developer)
    TRIAGED --> REJECTED: Không phải lỗi / Out-of-Scope
    IN_PROGRESS --> RESOLVED: Đã fix mã nguồn & viết Regression Test
    RESOLVED --> RETESTING: Kiểm tra lại trên môi trường Staging
    RETESTING --> CLOSED: Xác nhận đã hết lỗi (QA Lead)
    RETESTING --> REOPENED: Lỗi vẫn tái diễn
    REOPENED --> IN_PROGRESS
    CLOSED --> [*]
```

### 6.2. Phân loại Mức độ Nghiêm trọng (Defect Severity Levels)
- **Critical / Blocker (S1):** Hệ thống sập, mất mát dữ liệu, rò rỉ phân quyền RBAC (Customer xem được kho Admin), bán vượt số lượng tồn kho (Overselling). **Tiêu chí: Phải fix ngay lập tức, 0 lỗi S1 khi nghiệm thu.**
- **Major (S2):** Tính năng nghiệp vụ chính bị lỗi nhưng có giải pháp thay thế tạm thời (ví dụ: máy quét mã vạch không tự enter nhưng gõ tay mã serial vẫn bán được).
- **Minor (S3):** Lỗi giao diện nhỏ, sai chính tả thông báo, sai màu sắc nút bấm so với Figma.
- **Trivial (S4):** Đóng góp cải tiến trải nghiệm không ảnh hưởng đến luồng hoạt động.

### 6.3. Mẫu Ghi nhận Lỗi (Defect Report Template trên GitHub Issues)
```markdown
### [BUG-ID] Tiêu đề ngắn gọn mô tả sự cố
- **Mức độ:** S1 - Blocker / S2 - Major / S3 - Minor
- **Mô-đun:** POS / Inventory / Serial / Auth / Storefront
- **Môi trường:** Staging (Chrome 128 / Windows 11)
- **Tài khoản test:** staff.q1@techhub.vn
- **Các bước tái hiện (Steps to Reproduce):**
  1. Đăng nhập với tài khoản staff.q1@techhub.vn
  2. Mở màn hình POS, quét mã Serial: `SN-LAPTOP-2026-001`
  3. Bấm Thanh toán với tiền khách đưa < tổng tiền
- **Kết quả thực tế (Actual Result):** Hệ thống tạo hóa đơn thành công và báo tiền thừa âm.
- **Kết quả mong đợi (Expected Result):** Báo lỗi validation "Tiền khách đưa không đủ", vô hiệu hóa nút Hoàn tất.
- **Commit sửa lỗi:** `git commit -m "fix(pos): validate tender amount gte total"`
- **Regression Test Suite:** `tests/integration/order-flow.test.js`
```

---

## 7. TIÊU CHÍ NGHIỆM THU, ĐÌNH CHỈ VÀ PHỤC HỒI

### 7.1. Tiêu chí Bắt đầu Kiểm thử (Entry Criteria)
- Mã nguồn đã hoàn thành biên dịch sạch (Clean Build), không có lỗi cú pháp ESLint (`npm run lint` đạt 0 error).
- Cơ sở dữ liệu mẫu đã được seed thành công (`npm run seed`).
- Các biến môi trường `.env` mẫu đã được cấu hình đầy đủ.

### 7.2. Tiêu chí Đình chỉ Kiểm thử (Suspension Criteria)
- Toàn bộ backend không khởi động được do lỗi kết nối Database hoặc hỏng server.js.
- Các module cốt lõi như Auth bị lỗi khiến tester không thể đăng nhập vào bất kỳ tài khoản nào.
- Xuất hiện lỗi làm tê liệt môi trường CI GitHub Actions.

### 7.3. Tiêu chí Hoàn thành Kiểm thử (Exit / Sign-off Criteria - Rubric Mức 5)
- [x] 100% Automated Test Suites chạy thành công (Pass 100% trên CI).
- [x] Độ phủ dòng lệnh (Code Coverage) của Backend Modules đạt $\ge 70\%$.
- [x] Không còn tồn tại bất kỳ lỗi nào ở mức **Critical (S1)** hoặc **Major (S2)** chưa được giải quyết.
- [x] Toàn bộ kịch bản Manual Test POS phần cứng và In bill K80 đã được kiểm chứng và có video/hình ảnh minh chứng.
- [x] Báo cáo kết quả kiểm thử (Test Summary Report) được lập đầy đủ có chữ ký nghiệm thu của nhóm.

---

## 8. MA TRẬN KỊCH BẢN KIỂM THỬ CHI TIẾT (TEST CASES MATRIX)

### 8.1. Phân hệ Xác thực, Phân quyền RBAC & Data Scoping

| Test Case ID | Acceptance Criteria (AC) | Mức độ Test | Loại Hình | Tóm tắt Kịch bản & Dữ liệu Đầu vào (Input) | Kết quả Mong đợi (Expected Output) | Loại Ca |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-AUTH-01** | AC-01: Đăng ký tài khoản B2C hợp lệ | Unit / DTO | **Automated** (Jest) | Nhập họ tên, email hợp lệ, SĐT định dạng VN (`0987654321` hoặc `+84987654321`), mật khẩu `Abc@123456`. | Zod parse thành công, trả về dữ liệu chuẩn hóa. | Ca dương (Happy Path) |
| **TC-AUTH-02** | AC-01: Chống tiêm quyền (Role Injection) | Unit / DTO | **Automated** (Jest) | Gửi payload đăng ký kèm field `{ role: "SUPER_ADMIN" }`. | Schema từ chối hoặc tự động gán mặc định `role = CUSTOMER`. | Ca âm / Bảo mật |
| **TC-AUTH-03** | AC-01: Kiểm tra định dạng SĐT Việt Nam | Unit / DTO | **Automated** (Jest) | Nhập SĐT chứa chữ cái hoặc đầu số quốc tế không hỗ trợ (ví dụ: `123456`, `+15551234567`). | Báo lỗi validation HTTP 400 kèm message "Số điện thoại không hợp lệ". | Ca âm / Ca biên |
| **TC-AUTH-04** | AC-02.1: Đăng nhập Customer & Cấp Cookie | Integration | **Automated** (Supertest)| Gọi `POST /api/v1/auth/login` với tài khoản Customer đúng mật khẩu. | HTTP 200, trả về Access Token (15m), Cookie `refreshToken` có cờ `HttpOnly; SameSite=Strict`. | Ca dương |
| **TC-AUTH-05** | AC-02.2: Đăng nhập Staff mang theo branchId | Integration | **Automated** (Supertest)| Đăng nhập tài khoản Staff Q1 (`staff.q1@techhub.vn`). | HTTP 200, payload Access Token có chứa `branchId: "q1_id"`, session sống 8 giờ. | Ca dương |
| **TC-AUTH-06** | AC-02.3: Đăng nhập tài khoản bị khóa | Integration | **Automated** (Supertest)| Gọi login với tài khoản có cờ `isActive: false`. | HTTP 403 Forbidden, `errorCode: "ACCOUNT_LOCKED"`. | Ca âm |
| **TC-AUTH-07** | AC-03: Silent Refresh Token | Integration | **Automated** (Supertest)| Gửi request `POST /api/v1/auth/refresh-token` kèm Cookie hợp lệ. | HTTP 200, cấp Access Token mới, cập nhật thời gian hoạt động của Session. | Ca dương |
| **TC-AUTH-08** | AC-04.1: RBAC Chặn Customer vào Route Admin | Integration | **Automated** (Supertest)| Dùng Access Token của Customer gọi `GET /api/v1/branches`. | HTTP 403 Forbidden, `errorCode: "FORBIDDEN"`. | Ca âm / Bảo mật |
| **TC-AUTH-09** | AC-04.2: Data Scoping Staff Chi nhánh A | Integration | **Automated** (Supertest)| Staff Chi nhánh A gọi `GET /api/v1/orders?branchId=branch_B`. | Middleware `scopeBranch` tự động ép `branchId = branch_A`, chỉ thấy đơn của Q1. | Ca biên / Bảo mật |
| **TC-AUTH-10** | AC-05: Khôi phục mật khẩu an toàn | Integration | **Automated** (Supertest)| Gửi yêu cầu quên mật khẩu tới `POST /api/v1/auth/forgot-password`. | HTTP 200, TUYỆT ĐỐI không trả token khôi phục trong response body. | Ca bảo mật |
| **TC-AUTH-11** | Đăng xuất toàn bộ thiết bị (Global Logout) | System / E2E| **Manual** | Đăng nhập trên cả máy tính và điện thoại. Trên máy tính bấm "Đăng xuất khỏi tất cả thiết bị". | Điện thoại reload lại trang bị đẩy về trang Login ngay lập tức. | Ca chức năng |

---

### 8.2. Phân hệ Danh mục, Dynamic Schema & Dynamic Filter Engine

| Test Case ID | Acceptance Criteria (AC) | Mức độ Test | Loại Hình | Tóm tắt Kịch bản & Dữ liệu Đầu vào (Input) | Kết quả Mong đợi (Expected Output) | Loại Ca |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-CAT-01** | Quản lý Cây danh mục (Nested Hierarchy) | Integration | **Automated** (Supertest)| Tạo danh mục Cha "Laptop", danh mục Con "Laptop Gaming" có `parentId`. | HTTP 201, danh mục con liên kết đúng với danh mục cha. | Ca dương |
| **TC-CAT-02** | Chống trùng lặp Slug danh mục | Integration | **Automated** (Supertest)| Tạo 2 danh mục cùng tên sinh ra slug `laptop-van-phong`. | Bản ghi thứ 2 báo lỗi HTTP 409 Conflict (nhờ Unique Index trên `slug`). | Ca âm / Ca biên |
| **TC-PROD-01** | Tạo sản phẩm có Dynamic Attributes | Integration | **Automated** (Supertest)| Tạo sản phẩm Laptop với attributes `[{key: "ram", value: "16GB"}, {key: "cpu", value: "Core i7"}]`. | HTTP 201, lưu trữ thành công cấu trúc Flexible Schema vào MongoDB. | Ca dương |
| **TC-PROD-02** | Ràng buộc Giá khuyến mãi `salePrice <= price`| Unit / DTO | **Automated** (Jest) | Nhập sản phẩm có `price = 20.000.000` nhưng `salePrice = 25.000.000`. | Validation Zod báo lỗi HTTP 400: "Giá khuyến mãi không được lớn hơn giá gốc". | Ca âm / Ca biên |
| **TC-PROD-03** | Dynamic Filter Engine lọc đa thuộc tính | Integration | **Automated** (Supertest)| Gọi `GET /api/v1/products?category=laptop&ram=16GB&cpu=Core i7`. | Trả về chính xác các sản phẩm khớp cả 2 tiêu chí nhờ toán tử `$all` / `$elemMatch`. | Ca dương |
| **TC-PROD-04** | Hiệu năng Query Read-only với `.lean()` | System / Perf | **Automated** (K6 / Test) | Gửi 50 request liên tiếp đọc danh mục sản phẩm. | Thời gian phản hồi trung bình $T_{\text{avg}} < 150\text{ms}$, thỏa mãn KPI 1 ($< 200\text{ms}$). | Phi chức năng |
| **TC-PROD-05** | UI Bộ lọc Cấu hình phía Người dùng | System / E2E| **Manual** | Khách hàng mở trang B2C Storefront, tích chọn checkbox RAM 32GB, chọn khoảng giá từ 20tr - 30tr. | Danh sách sản phẩm tự động cập nhật mượt mà, URL query params đồng bộ đúng. | Ca trải nghiệm |

---

### 8.3. Phân hệ Tồn kho Đa chi nhánh & Tranh chấp Concurrency (Zero Overselling)

| Test Case ID | Acceptance Criteria (AC) | Mức độ Test | Loại Hình | Tóm tắt Kịch bản & Dữ liệu Đầu vào (Input) | Kết quả Mong đợi (Expected Output) | Loại Ca |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-INV-01** | Điều chỉnh tồn kho chi nhánh hợp lệ | Integration | **Automated** (Supertest)| Admin gọi `POST /api/v1/inventory/adjust` với `quantityDelta: +10` tại Chi nhánh Q1. | HTTP 200, tồn kho của SKU tại Q1 tăng từ 5 lên 15. | Ca dương |
| **TC-INV-02** | Chống giảm tồn kho âm (Negative Stock Check) | Integration | **Automated** (Supertest)| SKU hiện còn 2 chiếc, gửi request giảm `quantityDelta: -5`. | Báo lỗi HTTP 400 Bad Request: "Số lượng tồn kho không đủ để xuất kho". | Ca âm / Ca biên |
| **TC-INV-03** | Compound Unique Index Tồn kho Chi nhánh | Integration | **Automated** (Supertest)| Thử insert 2 bản ghi cùng cặp `{ branchId, productSkuId }`. | MongoDB bắn lỗi duplicate key error (Index đảm bảo 1 cặp duy nhất). | Ca kỹ thuật |
| **TC-RACE-01** | **RACE CONDITION: 2 Khách mua 1 máy cuối cùng** | System / Concurrency| **Automated** (Jest)| Kho Q1 còn duy nhất **1 sản phẩm**. Kích hoạt đồng thời 2 request thanh toán qua `Promise.all()`. | **Chính xác 1 request HTTP 201 thành công, 1 request HTTP 409 Conflict. Tồn kho về 0, tuyệt đối không bị âm!** | **Ca kiểm thử Cốt lõi (Critical)** |
| **TC-RACE-02** | Hiển thị Tồn kho Đa chi nhánh trên Web B2C | System / E2E| **Automated** (Playwright) | Khách hàng chọn xem sản phẩm -> Click xem "Còn hàng tại chi nhánh nào". | Hiển thị chính xác badge: "Chi nhánh Q1: Còn hàng", "Chi nhánh Thủ Đức: Hết hàng". | Ca giao diện |
| **TC-INV-04** | Kiểm kê kho định kỳ tại quầy | System | **Manual** | Quản lý chi nhánh mở màn hình Inventory, so sánh số lượng máy vật lý trong tủ với số lượng hiển thị trên hệ thống. | Số lượng khớp 100%, ghi nhận biên bản đối soát. | Nghiệp vụ thực tế |

---

### 8.4. Phân hệ Vòng đời Serial/IMEI & Bảo hành Điện tử (e-Warranty)

| Test Case ID | Acceptance Criteria (AC) | Mức độ Test | Loại Hình | Tóm tắt Kịch bản & Dữ liệu Đầu vào (Input) | Kết quả Mong đợi (Expected Output) | Loại Ca |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-SER-01** | Nhập danh sách Serial vào kho chi nhánh | Integration | **Automated** (Supertest)| Nhập mảng 5 mã Serial mới `['SN-001', 'SN-002', ...]`, trạng thái ban đầu `IN_STOCK`. | HTTP 201, 5 Serial được tạo, tự động UpperCase mã, gán đúng `branchId`. | Ca dương |
| **TC-SER-02** | Chống trùng mã Serial toàn hệ thống | Integration | **Automated** (Supertest)| Thử nhập mã Serial đã tồn tại ở chi nhánh khác. | Báo lỗi HTTP 409 Conflict (nhờ Unique Index trên `serialNumber`). | Ca âm / Ca biên |
| **TC-SER-03** | Quét Serial tại quầy POS để bán | Integration | **Automated** (Supertest)| Quét mã Serial có trạng thái `IN_STOCK` tại Chi nhánh Q1. | HTTP 200, trả về thông tin sản phẩm, mã Serial hợp lệ để thêm vào đơn hàng. | Ca dương |
| **TC-SER-04** | Chặn quét Serial đã bán hoặc đang bảo hành | Integration | **Automated** (Supertest)| Quét mã Serial có trạng thái `SOLD` hoặc `WARRANTY`. | HTTP 400 Bad Request: "Thiết bị không ở trạng thái sẵn sàng để bán". | Ca âm |
| **TC-WAR-01** | Tự động kích hoạt bảo hành khi bán hàng | Integration | **Automated** (Supertest)| Hoàn tất đơn hàng POS có chứa Serial `SN-001`, thời hạn bảo hành 12 tháng. | Serial chuyển sang `SOLD`, ngày bắt đầu bảo hành = ngày bán, ngày kết thúc = +12 tháng. | Ca dương |
| **TC-WAR-02** | Tra cứu Bảo hành Điện tử công khai (Public) | Integration | **Automated** (Supertest)| Người dùng không cần login, gọi `GET /api/v1/serials/verify/SN-001`. | HTTP 200, trả về thông tin máy, ngày kích hoạt, trạng thái còn hạn bảo hành (`isExpired = false`). | Ca dương |
| **TC-WAR-03** | Nhận diện Serial hết hạn bảo hành | Integration | **Automated** (Supertest)| Tra cứu thiết bị có ngày bán cách đây 2 năm (bảo hành 12 tháng). | HTTP 200, cờ `isExpired = true`, hiển thị thông báo "Thiết bị đã hết hạn bảo hành". | Ca biên |
| **TC-WAR-04** | Tiếp nhận thiết bị bảo hành tại quầy (RMA) | Integration | **Automated** (Supertest)| Nhân viên tiếp nhận thiết bị lỗi, tạo phiếu bảo hành `POST /api/v1/warranty`. | HTTP 201, sinh mã phiếu `RMA-YYYYMMDD-XXXX`, trạng thái Serial đổi thành `WARRANTY`. | Ca dương |

---

### 8.5. Phân hệ Quầy POS (Hardware Barcode, In hóa đơn K80) & Checkout B2C

| Test Case ID | Acceptance Criteria (AC) | Mức độ Test | Loại Hình | Tóm tắt Kịch bản & Dữ liệu Đầu vào (Input) | Kết quả Mong đợi (Expected Output) | Loại Ca |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-POS-01** | **Quét mã vạch chuẩn USB HID tại POS** | System / UI | **Manual (`MAN-01`, `MAN-02`)** | Nhấn phím `F2` focus `PosBarcodeBar`, nhập nhanh mã SKU/Barcode hoặc Serial `IN_STOCK` + `Enter` (mô phỏng HID Keyboard Wedge). | Hook `useBarcodeScanner` bắt sự kiện, phát âm thanh `usePosAudio`, thêm SP và gán sẵn Serial vào giỏ POS. | **Kiểm thử Giao diện POS** |
| **TC-POS-02** | Chặn quét mã sai hoặc Serial đã bán (`SOLD`) | System / UI | **Manual (`MAN-03`)** | Nhập mã không tồn tại hoặc Serial `SOLD` vào `PosBarcodeBar` + `Enter`. | Phát âm thanh lỗi `playErrorBeep`, hiển thị banner cảnh báo đỏ, không làm treo giỏ POS. | Ca âm POS |
| **TC-POS-03** | Khớp số lượng Serial với số lượng sản phẩm | Unit / DTO | **Automated** (Jest) | Thu ngân bán 2 chiếc điện thoại nhưng chỉ quét 1 mã Serial. | Schema từ chối với HTTP 400: "Số lượng Serial được gán phải bằng số lượng mua". | Ca âm / Ca biên |
| **TC-POS-04** | **In Hóa đơn Nhiệt Khổ K80 & Phiếu Bàn Giao Ca** | Acceptance | **Manual (`MAN-04`, `MAN-05`)** | Mở `InvoiceK80Modal` hoặc `ShiftHandoverPrintModal`, bấm In và kiểm tra trên **Chrome Print Preview** khổ 80mm. | Bố cục vừa vặn khổ 80mm, không tràn lề/vỡ dòng, đủ thông tin đơn, Serial/IMEI và số dư két ca. | **Kiểm thử In ấn** |
| **TC-POS-05** | Phím tắt `F2` & Vận hành Đa tab đơn POS | System / UI | **Manual (`MAN-13`)** | Thu ngân dùng phím `F2` focus nhanh ô quét và chuyển qua lại giữa nhiều tab đơn (`Đơn #1`, `Đơn #2`). | Focus chuyển tức thì, dữ liệu giỏ hàng và tiền thừa trên từng tab độc lập không lẫn lộn. | Ca trải nghiệm |
| **TC-B2C-01** | Đặt hàng trực tuyến B2C COD (Cash on Delivery)| Integration | **Automated** (Supertest)| Khách hàng chọn sản phẩm, chọn giao tận nơi, phương thức thanh toán `CASH`. | HTTP 201, tạo đơn thành công, trạng thái `PENDING`, trừ giữ chỗ tồn kho chi nhánh phân bổ. | Ca dương |
| **TC-B2C-02** | Đặt hàng B2C qua Cổng Sandbox VNPAY & VietQR | System / E2E| **Manual (`MAN-06`, `MAN-07`, `MAN-08`)** | Khách chọn thanh toán VNPAY trên `/checkout` với thẻ test NCB (ca `00` thành công & ca `24` hủy); thu ngân chọn `BANK_TRANSFER` tại POS. | VNPAY redirect về `/checkout/success`, xác thực HMAC-SHA512 đổi `PAID` (hoặc giữ chưa thanh toán khi hủy); POS hiển thị đúng mã VietQR. | Kiểm thử Tích hợp Thứ 3 |
| **TC-B2C-03** | Playwright E2E Luồng Khách mua hàng B2C | System / E2E| **Automated** (Playwright) | `storefront-checkout.spec.js`: Login Customer → Chọn SP → Thêm giỏ → `/cart` → `/checkout` → Đặt hàng COD. | Chuyển hướng thành công sang `/checkout/success` và tạo đơn hàng trong DB. | Ca tự động hóa E2E |

---

## 9. KỊCH BẢN KIỂM THỬ PHI CHỨC NĂNG (NON-FUNCTIONAL TESTING)

Để chứng minh tính vượt trội về kỹ thuật và đáp ứng toàn diện hệ thống KPI định lượng đã đăng ký tại Hội đồng bảo vệ:

```
┌────────────────────────────────────────────────────────────────────────┐
│               HỆ THỐNG KPI NGHIỆP VỤ ĐỊNH LƯỢNG ĐO KIỂM                │
├────────────────────────────────────────────────────────────────────────┤
│ • KPI 1: Thời gian phản hồi API trung bình: T_avg < 200ms              │
│ • KPI 2: Thời gian đồng bộ tồn kho đa kênh: T_sync <= 1.5s             │
│ • KPI 3: Năng lực chịu tải hệ thống: Th >= 100 Transactions/sec (TPS)   │
│ • KPI 4: Tỷ lệ chính xác chống bán quá tồn kho: Acc = 100%             │
└────────────────────────────────────────────────────────────────────────┘
```

### 9.1. Kịch bản Đo lường Hiệu năng & Chịu tải (Autocannon CI & k6 Staging)
- **Công cụ CI (`npm run test:perf` — Autocannon):** Chạy tự động trên 4 API endpoints trọng tâm (`health`, `products?limit=12`, `categories`, `branches`) với 20 concurrent connections trong 5 giây/endpoint. **Kết quả thực tế:** `1,72 – 51,79 ms` (p97.5: `4 – 70 ms`), **0 lỗi Non-2xx**, đạt vượt ngưỡng $T_{\text{avg}} < 200\text{ms}$.
- **Công cụ Load Test Staging (`tests/performance/k6-load-test.js` — k6 2 Scenarios):**
  - *Scenario 1 (`browse_storefront`):* Tăng tải 10 → 20 VUs trong 40 giây, dùng `setup()` lấy danh sách sản phẩm/danh mục/Serial `SOLD` thật ngẫu nhiên (`p(95) < 200ms`, lỗi `< 1%`).
  - *Scenario 2 (`flash_sale_checkout`):* 10 VUs bắn đồng thời 20 lượt `POST /api/v1/orders/b2c/checkout` giữa giờ cao điểm, xác minh **0 lỗi `5xx`** và mọi phản hồi chỉ trả `201` hoặc `409/400` (Zero Overselling).

### 9.2. Kịch bản Kiểm thử Bảo mật & Phân tích tĩnh (Security & CI/CD)
- **Quét Secret & Container Image trên CI:** Chạy **Gitleaks** quét toàn bộ lịch sử Git (0 secret lộ), **Trivy** quét lỗ hổng CRITICAL/HIGH trên Docker image, và `npm audit --audit-level=high` cho cả Server & Client.
- **Kiểm thử Chống Brute-force & OTP Lock:** Gửi sai OTP/request liên tiếp ➔ Hệ thống kích hoạt `express-rate-limit` / khóa OTP trả về HTTP 429 Too Many Requests.
- **Kiểm thử Bảo mật Session Cookie:** Kiểm tra cờ của Refresh Token cookie luôn có `HttpOnly = true`, `Secure = true` (trên production), `SameSite = Strict` để chống triệt để tấn công XSS và CSRF.

---

## 10. KẾT LUẬN & HƯỚNG DẪN THỰC THI

Kế hoạch kiểm thử này đã được triển khai và nghiệm thu thực tế với tỷ lệ **96,62% Tự động (372 cases) / 3,38% Thủ công (13 cases)**, bảo đảm:
1. Đạt điểm tối đa **Mức 5 (4.5 - 5.0 / 5 điểm)** tại tiêu chí **TC2.5 (Kiểm thử phần mềm)** với 5 tầng kiểm thử, **81,79% Lines Coverage** Backend và **0 defect mở ở mọi mức độ** (Critical/Blocker/Major/Minor).
2. Pipeline CI/CD 6 chặng (`.github/workflows/ci.yml`) tự động chạy **372 test cases** (Jest + Vitest + Node `--test` + Playwright + Autocannon) cùng strict ESLint (0 errors), Gitleaks, Trivy và Docker build/deploy mỗi khi có commit/PR mới.
3. Bộ hồ sơ minh chứng lưu trữ đầy đủ tại `docs/minh_chung/` và `docs/Báo cáo cuối cùng/Chương 6 Kiểm thử phần mềm/`.
