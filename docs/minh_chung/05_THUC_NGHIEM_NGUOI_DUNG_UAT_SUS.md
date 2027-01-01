# MỤC 5: KỊCH BẢN, TÀI NGUYÊN & BIỂU MẪU THỰC NGHIỆM NGƯỜI DÙNG THỰC TẾ (UAT & SUS)
> **Phục vụ tiêu chí Rubric:** TC2.7 — Thực nghiệm với người dùng thực tế và cải tiến theo phản hồi (5 điểm)  
> **Mục tiêu Mức 5 (Xuất sắc):** ≥ 10 người dùng thực đúng nhóm đối tượng mục tiêu (không chỉ bạn cùng lớp), Task Success Rate ≥ 90%, điểm SUS ≥ 80, và ≥ 1 vòng cải tiến có đo lại định lượng trước – sau.

---

## 1. Thiết kế thực nghiệm (Experimental Design)
* **Đối tượng tham gia mục tiêu (12 người dùng thực — 4 nhóm vai trò):**
  1. **Nhóm Khách hàng (`U-01` → `U-06`, 6 người):** Người có nhu cầu mua thiết bị công nghệ online *(mỗi người thực hiện 3 tác vụ `UAT-T1`, `UAT-T2`, `UAT-T3` trong ~10 phút)*.
  2. **Nhóm Thu ngân POS (`U-07` → `U-08`, 2 người):** Người có kinh nghiệm bán lẻ / thu ngân *(mỗi người thực hiện `UAT-T4`, `UAT-T5` trong ~10 phút)*.
  3. **Nhóm Shipper (`U-09` → `U-10`, 2 người):** Người có kinh nghiệm giao nhận hàng hóa *(mỗi người thực hiện `UAT-T6` trong ~5 phút)*.
  4. **Nhóm Quản lý chi nhánh (`U-11` → `U-12`, 2 người):** Người có kinh nghiệm quản lý cửa hàng / vận hành kho *(mỗi người thực hiện `UAT-T7`, `UAT-T8` trong ~10 phút)*.
* **Môi trường thực nghiệm:** Môi trường Staging / Demo đã nạp sẵn dữ liệu mẫu 6 tầng (`seed.js`). Sau khi kết thúc đợt thực nghiệm, DB Staging được `npm run seed` lại để giữ sạch dữ liệu cho buổi bảo vệ.
* **Nguyên tắc thực hiện:** Người điều phối chỉ gửi **Bảng tài nguyên đầu vào** và **Đề bài tác vụ**, không chỉ tay từng nút bấm để đo trung thực độ dễ dùng.
* **Chỉ số đo lường định lượng:**
  1. **Task Success Rate (%):** Tỷ lệ hoàn thành trọn vẹn tác vụ không cần trợ giúp kỹ thuật (Mục tiêu ≥ 90%).
  2. **Time on Task (giây):** Thời gian hoàn thành trung bình của từng tác vụ.
  3. **Điểm khả dụng SUS (System Usability Scale):** Thang 0–100 điểm theo 10 câu hỏi chuẩn hóa (Mục tiêu ≥ 80).

---

## 2. Bảng Tài nguyên cấp phát cho người tham gia test (Khớp 100% dữ liệu `seed.js`)

| Nhóm người dùng | Link truy cập | Tài khoản & Mật khẩu mẫu (`seed.js`) | Dữ liệu mồi (Input) cung cấp sẵn |
| :--- | :--- | :--- | :--- |
| **Khách hàng (`U-01`–`U-06`)** | `<URL_STAGING>/` | `customer@gmail.com` / `123456`<br>*(SĐT mặc định: `0909000005`)* | • Mã đơn mẫu để tra cứu: `ORD-POS-CUS-OMNI` hoặc `ORD-B2C-SHIP-01` (SĐT `0909000005`).<br>• Mã phiếu RMA mẫu: `RMA-Q1-2026-01` (SĐT `0909000005`).<br>• 1 mã Serial `SOLD` thật trích từ lịch sử đơn của khách hoặc `GET /api/v1/serials?status=SOLD&limit=5` (dạng `SN-...`). |
| **Thu ngân POS (`U-07`–`U-08`)** | `<URL_STAGING>/login` | `staff.q1@techstore.com` / `123456`<br>*(Chi nhánh: `BR-Q1`)* | • 1 mã Serial `IN_STOCK` tại chi nhánh `BR-Q1` (xem tại mục Quản lý Serial hoặc `GET /api/v1/serials?status=IN_STOCK&limit=5`).<br>• SĐT khách thân thiết để tra CRM: `0909000005`. |
| **Shipper (`U-09`–`U-10`)** | `<URL_STAGING>/login` | `shipper.q1@techstore.com` / `123456`<br>*(Chi nhánh: `BR-Q1`)* | • Danh sách vận đơn đã phân công sẵn trong tab `/portal/delivery` từ dữ liệu seed 6 tầng (7 vận đơn mẫu). |
| **Quản lý CN (`U-11`–`U-12`)** | `<URL_STAGING>/login` | `manager.q1@techstore.com` / `123456`<br>*(Chi nhánh: `BR-Q1`)* | • Sẵn có phiếu điều chuyển kho, yêu cầu phê duyệt (`ApprovalRequest`) và dòng tiền quỹ `SAFE -> BANK` tại `BR-Q1` trong dữ liệu seed. |

---

## 3. Bộ 8 Kịch bản Tác vụ Thực nghiệm (`UAT-T1` → `UAT-T8`)

| Mã Tác vụ | Vai trò | Đề bài giao cho người dùng | Tiêu chí hoàn thành (Success Criteria) |
| :--- | :--- | :--- | :--- |
| **UAT-T1** | Khách hàng | Tìm kiếm Laptop, lọc theo thông số RAM/CPU, chọn so sánh 2 sản phẩm và thêm 1 máy vào giỏ hàng | Chọn đúng sản phẩm khớp bộ lọc, bảng so sánh & giỏ hàng hiển thị đúng giá |
| **UAT-T2** | Khách hàng | Vào giỏ hàng → tiến hành thanh toán đơn hàng COD (hoặc Click & Collect) và xác nhận đặt hàng | Tạo đơn hàng thành công, nhận được mã đơn hàng trên màn hình `/checkout/success` |
| **UAT-T3** | Khách hàng | Vào trang Tra cứu đơn hàng (`/order-tracking`) kiểm tra đơn mẫu & vào `/warranty-check` kiểm tra bảo hành Serial | Xem được trạng thái đơn hàng và ngày hết hạn bảo hành của Serial |
| **UAT-T4** | Thu ngân POS | Đăng nhập `/portal/pos`, thêm sản phẩm bằng ô tìm/quét mã, gán Serial `IN_STOCK`, nhập tiền khách đưa và xem bản in K80 | Tạo đơn POS thành công, tính đúng tiền thừa và mở được xem trước hóa đơn K80 |
| **UAT-T5** | Thu ngân POS | Mở cổng Tiếp nhận Bảo hành (`/portal/warranty-reception`) hoặc luồng Trả hàng POS kiểm tra thông tin phiếu | Tìm thấy và đọc đúng trạng thái phiếu bảo hành / thông tin đơn trả hàng |
| **UAT-T6** | Shipper | Đăng nhập `/portal/delivery`, xem chuyến giao được phân công, bắt đầu giao và xác nhận hoàn tất thu hộ COD | Cập nhật trạng thái vận đơn sang `DELIVERED` và ghi nhận đúng số tiền COD |
| **UAT-T7** | Quản lý CN | Mở `/portal/inventory?tab=transfers` kiểm tra tồn kho chi nhánh Q1 và xem danh sách phiếu điều chuyển kho | Đọc đúng số lượng tồn khả dụng tại `BR-Q1` và trạng thái luân chuyển |
| **UAT-T8** | Quản lý CN | Mở `/portal/manager/approvals` xem yêu cầu phê duyệt hai cấp và `/portal/cashflow` kiểm tra số dư két `SAFE` | Xác định đúng các yêu cầu chờ duyệt và dòng tiền quỹ chi nhánh |

---

## 4. Bảng ghi nhận kết quả người dùng (Ẩn danh — Mẫu thu thập)

| Mã Người dùng | Nhóm đối tượng | Tác vụ thực hiện | Hoàn thành? (Y/N) | Thời gian TB (giây) | Điểm SUS cá nhân | Ghi chú phản hồi / Điểm vấp chính |
| :---: | :--- | :--- | :---: | :---: | :---: | :--- |
| `U-01` | Khách hàng | UAT-T1, T2, T3 | *(Điền thực tế)* | | | |
| `U-02` | Khách hàng | UAT-T1, T2, T3 | | | | |
| `U-03` | Khách hàng | UAT-T1, T2, T3 | | | | |
| `U-04` | Khách hàng | UAT-T1, T2, T3 | | | | |
| `U-05` | Khách hàng | UAT-T1, T2, T3 | | | | |
| `U-06` | Khách hàng | UAT-T1, T2, T3 | | | | |
| `U-07` | Thu ngân POS | UAT-T4, T5 | | | | |
| `U-08` | Thu ngân POS | UAT-T4, T5 | | | | |
| `U-09` | Shipper | UAT-T6 | | | | |
| `U-10` | Shipper | UAT-T6 | | | | |
| `U-11` | Quản lý CN | UAT-T7, T8 | | | | |
| `U-12` | Quản lý CN | UAT-T7, T8 | | | | |

---

## 5. Phiếu khảo sát chuẩn hóa SUS (System Usability Scale)
*Người dùng chấm mỗi câu từ **1 (Hoàn toàn không đồng ý)** đến **5 (Hoàn toàn đồng ý)**:*
1. Tôi nghĩ rằng tôi muốn sử dụng hệ thống này thường xuyên.
2. Tôi thấy hệ thống này phức tạp một cách không cần thiết.
3. Tôi thấy hệ thống này dễ sử dụng.
4. Tôi nghĩ rằng tôi cần sự hỗ trợ của nhân viên kỹ thuật để sử dụng được hệ thống này.
5. Tôi thấy các chức năng trong hệ thống được tích hợp rất tốt với nhau.
6. Tôi thấy hệ thống này có quá nhiều điểm không nhất quán.
7. Tôi nghĩ hầu hết mọi người sẽ học cách sử dụng hệ thống này rất nhanh.
8. Tôi thấy hệ thống này rất cồng kềnh khi sử dụng.
9. Tôi cảm thấy rất tự tin khi sử dụng hệ thống này.
10. Tôi cần phải học rất nhiều thứ trước khi có thể bắt đầu sử dụng hệ thống này.

**Công thức tính điểm SUS:**
$$\text{SUS} = 2.5 \times \left[ \sum_{i \in \{1,3,5,7,9\}} (Q_i - 1) + \sum_{j \in \{2,4,6,8,10\}} (5 - Q_j) \right]$$

---

## 6. Nhật ký vòng cải tiến Trước – Sau (Iterative Improvement)

| Hạng mục đo lường | Vòng 1 (Trước cải tiến) | Vấn đề người dùng phản ánh & Cải tiến đã triển khai | Vòng 2 (Sau cải tiến) |
| :--- | :---: | :--- | :---: |
| **Tỷ lệ hoàn thành tác vụ (Task Success Rate)** | *(Điền % Vòng 1)* | *(Ghi rõ commit/PR đã sửa giao diện theo góp ý Vòng 1)* | *(Điền % Vòng 2 ≥ 90%)* |
| **Thời gian trung bình (giây)** | *(Điền số liệu)* | | *(Điền số liệu giảm)* |
| **Điểm SUS trung bình** | *(Điền điểm Vòng 1)* | | *(Điền điểm Vòng 2 ≥ 80)* |
