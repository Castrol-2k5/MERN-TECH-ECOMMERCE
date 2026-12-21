# MỤC 6: BIÊN BẢN KIỂM THỬ THỦ CÔNG (OAT, TÍCH HỢP NGOÀI & RESPONSIVE UI)
> **Phục vụ tiêu chí Rubric:** TC2.5 (Tỉ lệ 25% Kiểm thử Thủ công trong `master_test_plan.md`) & TC2.2 (Xử lý trạng thái biên, giao diện nhất quán, responsive)  
> **Nguyên tắc thực hiện:** Kiểm thử trung thực các thành phần phụ thuộc phần cứng, cổng thanh toán bên thứ ba hoặc trải nghiệm thị giác mà trình duyệt headless không thay thế được.

---

## 1. Điều kiện & Phương pháp kiểm thử thực tế
* **Môi trường chạy:** Backend `startDemo.js` (hoặc Staging) + Frontend `http://localhost:5173` trên Google Chrome.
* **Phương pháp thay thế phần cứng (khi không gắn thiết bị vật lý):**
  * **Súng quét mã vạch:** Mô phỏng chuẩn **USB HID Keyboard Wedge** bằng cách nhập/dán chuỗi Barcode/Serial nhanh + `Enter` vào `PosBarcodeBar` và kiểm tra hook `useBarcodeScanner` (phím tắt `F2`) + phản hồi âm thanh `usePosAudio`.
  * **Máy in nhiệt K80:** Kiểm tra giao diện in chuẩn khổ 80mm từ `InvoiceK80Modal` và `ShiftHandoverPrintModal` qua **Chrome Print Preview (`Ctrl+P` / Export PDF)**.

---

## 2. Bộ 14 Test Case Kiểm thử Thủ công

### Nhóm A: Quét mã vạch POS (`PosBarcodeBar` + `useBarcodeScanner`)
| Mã TC | Kịch bản kiểm thử | Các bước thực hiện | Kết quả mong đợi | Kết quả thực tế | Minh chứng |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **MAN-01** | Quét mã vạch SKU sản phẩm (Ca dương) | 1. Đăng nhập `staff.q1@techstore.com` vào `/portal/pos`.<br>2. Nhấn `F2` để focus ô quét mã.<br>3. Nhập mã SKU/Barcode hợp lệ + `Enter`. | Hệ thống phát âm thanh thành công (`playSuccessBeep`), tự động thêm sản phẩm vào giỏ POS và giữ focus lại ô quét. | ☐ Pass / ☐ Fail | *(Dán ảnh chụp)* |
| **MAN-02** | Quét thẳng mã Serial/IMEI của máy (Ca dương) | 1. Tại `/portal/pos`, nhập mã Serial `IN_STOCK` tại chi nhánh Q1 + `Enter`. | Tự động thêm sản phẩm vào giỏ POS **và gán sẵn mã Serial** vừa quét cho dòng hàng đó. | ☐ Pass / ☐ Fail | *(Dán ảnh chụp)* |
| **MAN-03** | Quét mã không tồn tại hoặc Serial đã bán (Ca âm) | 1. Nhập `INVALID-BARCODE-000` hoặc Serial `SOLD` + `Enter`. | Phát âm thanh lỗi (`playErrorBeep`), hiện banner thông báo đỏ rõ ràng, không làm treo giỏ POS. | ☐ Pass / ☐ Fail | *(Dán ảnh chụp)* |

### Nhóm B: In hóa đơn nhiệt K80 & Phiếu bàn giao ca (`@media print`)
| Mã TC | Kịch bản kiểm thử | Các bước thực hiện | Kết quả mong đợi | Kết quả thực tế | Minh chứng |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **MAN-04** | In hóa đơn bán hàng K80 (`InvoiceK80Modal`) | 1. Hoàn tất 1 đơn POS tại `/portal/pos`.<br>2. Mở `InvoiceK80Modal` và bấm In (`window.print()`).<br>3. Xem trước ở Chrome Print Preview (chọn Save as PDF / khổ 80mm). | Bill hiển thị rõ tên cửa hàng, mã đơn, danh sách SP, Serial/IMEI, tổng tiền, tiền thối; không mất chữ hay tràn lề ngang. | ☐ Pass / ☐ Fail | *(Dán ảnh/PDF)* |
| **MAN-05** | In phiếu bàn giao ca làm việc (`ShiftHandoverPrintModal`) | 1. Vào `/portal/shifts` hoặc đóng ca POS.<br>2. Mở modal In phiếu bàn giao ca → Print Preview. | Hiển thị đủ tiền đầu ca, doanh thu tiền mặt, hoàn tiền, chênh lệch két và ô chữ ký giao/nhận ca. | ☐ Pass / ☐ Fail | *(Dán ảnh/PDF)* |

### Nhóm C: Thanh toán VNPay Sandbox thật (Sơ đồ 1 – nhánh `opt`)
| Mã TC | Kịch bản kiểm thử | Các bước thực hiện | Kết quả mong đợi | Kết quả thực tế | Minh chứng |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **MAN-06** | Thanh toán VNPay Sandbox thành công (`vnp_ResponseCode=00`) | 1. Chọn SP → `/checkout` → chọn phương thức **VNPAY** → Đặt hàng.<br>2. Trên cổng VNPay Sandbox, nhập thẻ test NCB (`9704198526191432198`, `NGUYEN VAN A`, `07/15`, OTP `123456`). | Redirect về `/checkout/success`, xác thực chữ ký HMAC-SHA512 thành công, trạng thái thanh toán chuyển `PAID`. | ☐ Pass / ☐ Fail | *(Dán ảnh chụp)* |
| **MAN-07** | Khách hủy giao dịch trên cổng VNPay (`vnp_ResponseCode=24`) | 1. Tại cổng VNPay Sandbox, bấm **Hủy giao dịch**. | Redirect về trang kết quả với thông báo thanh toán không thành công/đã hủy; đơn không bị đánh dấu `PAID`. | ☐ Pass / ☐ Fail | *(Dán ảnh chụp)* |
| **MAN-08** | Quét VietQR thanh toán tại quầy POS | 1. Tại `/portal/pos`, chọn phương thức `BANK_TRANSFER`. | Hiển thị mã QR VietQR đúng số tiền cần thu và nội dung chuyển khoản chứa mã đơn/chi nhánh. | ☐ Pass / ☐ Fail | *(Dán ảnh chụp)* |

### Nhóm D: Responsive UI & Trạng thái biên mạng (TC2.2)
| Mã TC | Kịch bản kiểm thử | Các bước thực hiện | Kết quả mong đợi | Kết quả thực tế | Minh chứng |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **MAN-09** | Storefront Responsive trên Mobile (`390×844`) | 1. Mở DevTools → chọn iPhone 12/14 Pro (`390px`).<br>2. Duyệt Trang chủ, Danh mục, Chi tiết SP, Giỏ hàng. | Không bị thanh cuộn ngang (`overflow-x`), menu thu gọn hợp lý, nút Mua/Thêm giỏ hàng dễ bấm. | ☐ Pass / ☐ Fail | *(Dán ảnh chụp)* |
| **MAN-10** | Storefront & Portal Responsive trên Tablet (`768×1024`) | 1. Mở DevTools → iPad (`768px`).<br>2. Kiểm tra Storefront và màn hình `/portal/pos`. | Lưới sản phẩm và bảng giỏ POS sắp xếp gọn gàng, không đè chữ. | ☐ Pass / ☐ Fail | *(Dán ảnh chụp)* |
| **MAN-11** | Trạng thái biên: Danh sách trống (Empty State) | 1. Tìm kiếm từ khóa không tồn tại (VD: `zzzznotfound999`) trên Storefront.<br>2. Xem giỏ hàng khi chưa có sản phẩm. | Hiển thị giao diện Empty State thân thiện kèm nút gợi ý quay lại mua sắm, không crash trang. | ☐ Pass / ☐ Fail | *(Dán ảnh chụp)* |
| **MAN-12** | Trạng thái biên: Mất mạng (Offline) khi gọi API | 1. Mở DevTools → Network → chọn **Offline**.<br>2. Thử tải lại sản phẩm hoặc bấm đăng nhập. | Hiển thị thông báo lỗi kết nối rõ ràng + nút "Thử tải lại" (không treo màn hình trắng). | ☐ Pass / ☐ Fail | *(Dán ảnh chụp)* |
| **MAN-13** | Trạng thái biên: Lỗi React Runtime (`ErrorBoundary`) | 1. Kiểm tra `ErrorBoundary.jsx` bao bọc `AppRoutes`. | Khi có lỗi render bất ngờ, hiển thị màn hình fallback thân thiện thay vì trắng trang. | ☐ Pass / ☐ Fail | *(Đã cấu hình)* |
| **MAN-14** | Phím tắt vận hành nhanh tại quầy POS | 1. Tại `/portal/pos`, thử phím `F2` (focus ô quét mã) và chuyển đổi giữa nhiều Tab đơn (`Đơn #1`, `Đơn #2`). | Chuyển focus tức thì, dữ liệu giỏ của từng tab được giữ độc lập không lẫn lộn. | ☐ Pass / ☐ Fail | *(Dán ảnh chụp)* |

---

## 3. Tổng kết biên bản
* **Tổng số Test Case thủ công:** 14 cases.
* **Số lượng đã chạy & Pass:** `___ / 14` *(Điền sau khi thực hiện chạy tay và lưu ảnh chụp minh chứng vào thư mục ảnh)*.
