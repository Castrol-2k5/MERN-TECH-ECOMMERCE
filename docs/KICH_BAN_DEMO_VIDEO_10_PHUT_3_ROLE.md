# KỊCH BẢN DEMO VIDEO 10 PHÚT — 3 VAI TRÒ VẬN HÀNH
**Hệ thống:** MERN-TECH-ECOMMERCE (Omnichannel Tech Retail Platform)  
**Phạm vi demo:** Nhân viên Thu ngân (`STAFF`) → Quản lý Chi nhánh (`BRANCH_MANAGER`) → Quản trị Chuỗi (`SUPER_ADMIN / HQ`)  
**Thời lượng mục tiêu:** 10 phút 00 giây (`00:00 – 10:00`)  
**Mạch truyện:** Xuyên suốt End-to-End — dữ liệu phát sinh từ hành động của **Thu ngân** sẽ nối thẳng sang màn hình của **Quản lý chi nhánh** và được truy vết kiểm toán ở **Quản trị chuỗi HQ**.

---

## 0. CHUẨN BỊ TRƯỚC KHI BẤM QUAY (CHECKLIST 30 GIÂY)
- **Môi trường khuyến nghị:** Chạy Local (`cd code/server && npm run dev:demo` + `cd code/client && npm run dev` tại `http://localhost:5173`) để phản hồi 0ms và dữ liệu seed 6 tầng sạch đẹp; hoặc dùng bản Vercel (`https://mern-tech-ecommerce.vercel.app`) đã gọi sẵn `/api/v1/health` để tránh cold start.
- **3 tài khoản đăng nhập (mật khẩu chung `123456`):**
  1. Thu ngân Chi nhánh Q1: `staff.q1@techstore.com`
  2. Quản lý Chi nhánh Q1: `manager.q1@techstore.com`
  3. Quản trị chuỗi HQ: `admin@techstore.com`
- **Mẹo quay mượt:** Đóng các thông báo desktop, phóng to trình duyệt 100%, chuẩn bị sẵn một mã **Serial `IN_STOCK` của Chi nhánh Q1** (copy sẵn vào clipboard để dán nhanh vào ô quét POS) và một đơn POS có giá trị > 5.000.000đ (hoặc tạo đơn mới ở phút `01:05` rồi trả hàng ngay ở phút `02:35`).

---

## 1. MỞ ĐẦU & GIỚI THIỆU MẠCH DEMO (`00:00 – 00:30` — 30 giây)
- **Thao tác màn hình:** Đứng tại trang đăng nhập `/login` (hoặc trang chủ Storefront rồi chuyển sang `/login`).
- **Lời thoại gợi ý:**
  > *"Xin chào quý thầy cô. Trong video 10 phút này, em xin demo 3 phân hệ vận hành cốt lõi của hệ thống bán lẻ thiết bị công nghệ đa kênh TechOne: **Thu ngân tại quầy (POS Staff)**, **Quản lý chi nhánh (Branch Manager)** và **Quản trị chuỗi (Super Admin / HQ)**. Toàn bộ dữ liệu từ bán hàng, Serial/IMEI, két tiền mặt, dòng tiền cho đến nhật ký kiểm toán đều đồng bộ thời gian thực trên một cơ sở dữ liệu tập trung."*

---

## 2. PHẦN 1: NHÂN VIÊN THU NGÂN TẠI QUẦY (`00:30 – 04:00` — 3 phút 30 giây)
**Đăng nhập:** `staff.q1@techstore.com` / `123456` → hệ thống tự điều hướng vào `/portal/pos`.

### 2.1. Quản lý Ca & Két tiền mặt (`00:30 – 01:05` — 35 giây)
- **Thao tác:**
  1. Mở menu **Ca Thu Ngân & Quỹ Tiền** (`/portal/shifts`).
  2. Nếu chưa có ca mở, bấm **Mở ca làm việc**, nhập tiền mặt đầu ca (VD: `2.000.000đ`). Nếu đã có ca đang mở, chỉ nhanh bảng **Tiền đầu ca – Doanh thu tiền mặt – Thu/Chi phát sinh – Hoàn tiền – Số dư két lý thuyết**.
  3. Mở nhanh form **Lập phiếu Thu/Chi** (giới thiệu tính năng ghi nhận chi vặt/nộp két ngay trong ca).
- **Điểm nhấn nói cho Hội đồng:**
  > *"Mọi giao dịch tiền mặt tại quầy đều gắn chặt vào Ca đang mở (`OPEN`). Hệ thống tự động cộng dồn tiền mặt bán hàng, phiếu thu/chi và tiền hoàn trả để tính số dư lý thuyết chống thất thoát két."*

### 2.2. Bán hàng tại quầy Web POS (`01:05 – 02:15` — 1 phút 10 giây)
- **Thao tác:**
  1. Chuyển sang **Bán Hàng Tại Quầy (POS)** (`/portal/pos`).
  2. Nhấn phím tắt **`F2`** (hoặc click ô quét mã), chọn/nhập một thiết bị giá trị cao (> 5 triệu, VD: Laptop/iPhone) và **gán đúng mã Serial/IMEI `IN_STOCK` của Chi nhánh Q1**.
  3. Nhập SĐT khách hàng ở mục **Tra cứu CRM** để hiển thị lịch sử mua, **hạng thành viên & ví điểm Loyalty**, đồng thời chỉ nhanh dải **Gợi ý phụ kiện mua kèm (Cross-sell)**.
  4. Áp nhanh một **mã giảm giá** (hoặc đổi điểm), chọn phương thức **Tiền mặt / VietQR**, bấm **Thanh toán** và mở xem **Hóa đơn nhiệt khổ K80** (có in kèm mã Serial/IMEI).
- **Điểm nhấn nói cho Hội đồng:**
  > *"Hệ thống hỗ trợ quét barcode USB HID bằng phím tắt `F2`, kiểm soát chặt Serial đúng chi nhánh (chặn Serial đã bán hoặc của chi nhánh khác), tích hợp CRM và tự động kích hoạt bảo hành điện tử ngay khi xuất hóa đơn K80."*

### 2.3. Xử lý Đơn Online Click & Collect và Trả hàng vượt hạn mức (`02:15 – 03:15` — 1 phút)
- **Thao tác:**
  1. Mở nhanh **Đơn Hàng Chi Nhánh** (`/portal/branch/orders`) hoặc Tab **Click & Collect / Pick & Pack** ngay trên POS: chỉ nhanh **Chuông cảnh báo đơn Online mới**, **Phiếu nhặt hàng (Pick & Pack)** và nút **Điều phối Shipper**.
  2. Quay lại mục **Đổi / Trả hàng** trên đơn vừa thanh toán (> 5.000.000đ), chọn trả hàng hoàn tiền mặt và bấm **Xác nhận trả hàng**.
  3. Chỉ rõ thông báo hệ thống trả về trạng thái **Chờ Quản lý phê duyệt** (không tự ý hoàn tiền vượt hạn mức 5 triệu).
- **Điểm nhấn nói cho Hội đồng:**
  > *"Khi thu ngân thực hiện hoàn tiền ròng trên 5 triệu đồng, hệ thống tự động chặn thực thi ngay và sinh một yêu cầu phê duyệt 2 cấp đẩy lên Quản lý chi nhánh."*

### 2.4. Bảo hành RMA & KPI cá nhân (`03:15 – 04:00` — 45 giây)
- **Thao tác:**
  1. Lướt qua **Tiếp Nhận Bảo Hành** (`/portal/warranty-reception`): chỉ danh sách phiếu RMA gắn Serial và quy trình báo giá cho khách duyệt Online.
  2. Lướt qua **Doanh Số & Thưởng Cá Nhân** (`/portal/my-performance`) & **Lịch Ca & Chấm Công** (`/portal/branch/roster`).
  3. Bấm **Đăng xuất** ở góc dưới sidebar.

---

## 3. PHẦN 2: QUẢN LÝ CHI NHÁNH (`04:00 – 07:30` — 3 phút 30 giây)
**Đăng nhập:** `manager.q1@techstore.com` / `123456` (Quản lý Chi nhánh Q1).

### 3.1. Phê duyệt hai cấp — Nối tiếp mạch từ Thu ngân (`04:00 – 04:50` — 50 giây)
- **Thao tác:**
  1. Vào menu **Phê Duyệt Yêu Cầu** (`/portal/manager/approvals`).
  2. Chỉ ngay **yêu cầu hoàn tiền > 5 triệu của Thu ngân Q1 vừa gửi ở Phần 1** đang ở trạng thái `PENDING`.
  3. Nhập ghi chú duyệt và bấm **Phê duyệt**.
- **Điểm nhấn nói cho Hội đồng:**
  > *"Ngay khi Quản lý duyệt, hệ thống tự động thực thi dây chuyền: hoàn lại tồn kho chi nhánh, trả Serial về trạng thái sẵn sàng bán, cập nhật `cashRefunds` vào ca POS, thu hồi điểm Loyalty (2A+2C) và ghi lại Nhật ký kiểm toán. Đồng thời có cơ chế Dual-Control chặn người tạo tự duyệt phiếu của mình."*

### 3.2. Trung tâm Kho Chi nhánh 5-in-1 (`04:50 – 05:50` — 1 phút)
- **Thao tác:**
  1. Vào **Tồn Kho Chi Nhánh** (`/portal/inventory`).
  2. Bấm lướt qua đủ **5 tab tích hợp**:
     - Tab **Tồn kho & Vị trí kệ** (xem tồn thực tế, sửa vị trí kệ, điều chỉnh kho có lý do).
     - Tab **Điều chuyển kho** (nhận hàng chuyển từ chi nhánh khác, phải khớp đúng từng mã Serial `TRANSIT`).
     - Tab **Kiểm kê định kỳ** (tạo/xem phiên kiểm kê quét Serial thực tế đối chiếu sổ sách).
     - Tab **Hàng lỗi & Xuất trả RMA** (cách ly Serial `DEFECTIVE`).
- **Điểm nhấn nói cho Hội đồng:**
  > *"Toàn bộ nghiệp vụ kho của chi nhánh được hợp nhất vào 1 màn hình 5-in-1, quản lý chặt đến từng mã Serial/IMEI."*

### 3.3. Giao hàng COD & Dòng tiền Chi nhánh (`05:50 – 06:50` — 1 phút)
- **Thao tác:**
  1. Vào **Giao hàng và COD** (`/portal/delivery`): lọc đơn đã giao thành công (`DELIVERED`) có thu hộ COD → bấm **Xác nhận nộp tiền COD** (nhập số tiền thực nhận và mã chứng từ).
  2. Vào **Dòng tiền chi nhánh** (`/portal/cashflow`): chỉ các thẻ **Số dư Két an toàn (`SAFE`), Tiền COD chờ đối soát, Tiền đã nộp Ngân hàng (`BANK`)** → thao tác tạo **Phiếu nộp tiền `SAFE -> BANK`** (kèm mã chứng từ ngân hàng).
- **Điểm nhấn nói cho Hội đồng:**
  > *"Quản lý chi nhánh kiểm soát khép kín dòng tiền từ lúc thu ngân chốt ca, Shipper nộp COD cho tới khi nộp tiền từ két sắt về tài khoản ngân hàng, không cho phép nộp vượt số dư két hiện có."*

### 3.4. Nhân sự, Lịch ca & Phân tích Chi nhánh (`06:50 – 07:30` — 40 giây)
- **Thao tác:**
  1. Lướt nhanh **Nhân Sự & KPI Chi Nhánh** (`/portal/branch/staff` — bảng xếp hạng doanh số nhân viên, tạo/khóa tài khoản Thu ngân & Shipper chi nhánh) và **Lịch Ca & Chấm Công** (`/portal/branch/roster`).
  2. Mở nhanh **Báo Cáo & Phân Tích Chi Nhánh** (`/portal/branch/analytics`) & **Khiếu Nại & Hậu Mãi** (`/portal/branch/complaints`).
  3. Bấm **Đăng xuất**.

---

## 4. PHẦN 3: QUẢN TRỊ CHUỖI CỬA HÀNG — HQ (`07:30 – 10:00` — 2 phút 30 giây)
**Đăng nhập:** `admin@techstore.com` / `123456` (Super Admin / HQ).

### 4.1. Trung tâm Điều hành HQ, Lãi lỗ P&L & Đối soát (`07:30 – 08:20` — 50 giây)
- **Thao tác:**
  1. Vào **Trung Tâm Điều Hành HQ** (`/portal/hq/command-center`): chỉ toàn cảnh KPI toàn chuỗi, bảng so sánh hiệu suất giữa 4 chi nhánh (`Quận 1`, `Thủ Đức`, `Tân Bình`, `Hà Nội`) và hàng đợi cảnh báo vận hành.
  2. Mở **Báo Cáo Doanh Thu & Lãi Lỗ** (`/portal/admin/analytics`): chỉ báo cáo **P&L hợp nhất** (Doanh thu – Giá vốn COGS – Chi phí OPEX – Lợi nhuận ròng).
  3. Mở nhanh **Đối Soát Liên Chi Nhánh** (`/portal/settlements`): chỉ danh sách công nợ giữa các chi nhánh và nút **Chốt thanh toán**.

### 4.2. Chuỗi cung ứng, Điều phối đơn & Khuyến mãi (`08:20 – 09:15` — 55 giây)
- **Thao tác:**
  1. Vào **Kho Tổng & Nhà Cung Cấp** (`/portal/hq/procurement`): chỉ danh sách Nhà cung cấp, Đơn nhập hàng (PO) và Công nợ NCC (AP), kèm nút **Nhập Tồn Kho Excel** (`/portal/admin/import-serials`).
  2. Vào **Điều Phối & Dự Báo Hàng** (`/portal/hq/supply-chain`): chỉ định mức Min/Max, gợi ý tái cân bằng tồn kho chậm luân chuyển (Dead Stock) và **Điều Phối Đơn Online** (`/portal/admin/orders-dispatch`).
  3. Lướt nhanh **Danh Mục Sản Phẩm** (`/portal/admin/products` — Dynamic Specs), **Mã giảm giá và khuyến mãi** (`/portal/admin/promotions`) và **Tích điểm và phần thưởng** (`/portal/admin/loyalty`).

### 4.3. Phân quyền & Nhật ký Kiểm toán Toàn chuỗi (`09:15 – 10:00` — 45 giây)
- **Thao tác:**
  1. Lướt nhanh **Chi Nhánh & Phân Quyền** (`/portal/admin/branches-rbac`) để thấy cấu hình tọa độ GPS các showroom và phân quyền 5 vai trò.
  2. Vào **Nhật Ký Hệ Thống** (`/portal/admin/audit-logs`): lọc theo thời gian mới nhất và bấm xem chi tiết (`Before / After Snapshot`) của **2 thao tác vừa thực hiện ở Phần 1 & Phần 2** (duyệt hoàn tiền > 5 triệu của Chi nhánh Q1 và phiếu nộp tiền `SAFE -> BANK`).
- **Lời thoại kết thúc (`09:45 – 10:00`):**
  > *"Như thầy cô có thể thấy trên Nhật ký kiểm toán 5W1H bất biến, mọi thao tác nhạy cảm từ Thu ngân bán/trả hàng, Quản lý chi nhánh duyệt vượt hạn mức & nộp tiền ngân hàng đều được HQ giám sát minh bạch theo thời gian thực. Em xin kết thúc phần demo 3 vai trò vận hành tại đây, cảm ơn thầy cô đã theo dõi."*

---

## 5. BẢNG TÓM TẮT PHÂN BỔ THỜI GIAN
| Mốc thời gian | Phân đoạn | Thời lượng | Điểm nhấn kỹ thuật & nghiệp vụ |
| :--- | :--- | :---: | :--- |
| `00:00 – 00:30` | Mở đầu | 30s | Giới thiệu mạch End-to-End 3 vai trò |
| `00:30 – 04:00` | **1. Thu ngân POS (`STAFF`)** | 3p 30s | Mở ca két, POS `F2` + Serial, CRM/Cross-sell, bill K80, C&C, trả hàng >5tr chờ duyệt, RMA & KPI |
| `04:00 – 07:30` | **2. Quản lý chi nhánh (`BRANCH_MANAGER`)** | 3p 30s | Duyệt 2 cấp đơn trả >5tr từ Phần 1, Kho 5-in-1 (Serial/Kiểm kê), xác nhận COD Shipper, nộp `SAFE->BANK`, Nhân sự/KPI/Báo cáo |
| `07:30 – 10:00` | **3. Quản trị chuỗi (`SUPER_ADMIN`)** | 2p 30s | HQ Command Center, P&L hợp nhất, Đối soát liên chi nhánh, PO/NCC, Dự báo & Điều phối, KM/Loyalty, Audit Log 5W1H truy vết lại Phần 1 & 2 |
| **Tổng cộng** | **Trọn vẹn 3 vai trò** | **10p 00s** | Khép kín dữ liệu thật trên 1 mạch truyện |
