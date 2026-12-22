# MỤC 6: BIÊN BẢN KIỂM THỬ THỦ CÔNG (OAT, TÍCH HỢP NGOÀI & RESPONSIVE UI)
> **Phục vụ tiêu chí Rubric:** TC2.5 & TC2.2 (Xử lý trạng thái biên, giao diện nhất quán, responsive)  
> **Trạng thái nghiệm thu:** ✅ Đã thực hiện đầy đủ **13/13 ca kiểm thử thủ công (`MAN-01` → `MAN-13`) — PASS 100%**, kèm ảnh minh chứng trong `docs/Báo cáo cuối cùng/Chương 6 Kiểm thử phần mềm/`.

---

## 1. Điều kiện & Phương pháp kiểm thử thực tế
* **Môi trường chạy:** Backend `startDemo.js` + Frontend `http://localhost:5173` trên Google Chrome.
* **Phương pháp thay thế phần cứng (khi không gắn thiết bị vật lý):**
  * **Súng quét mã vạch:** Mô phỏng chuẩn **USB HID Keyboard Wedge** bằng cách nhập/dán chuỗi Barcode/Serial nhanh + `Enter` vào `PosBarcodeBar` và kiểm tra hook `useBarcodeScanner` (phím tắt `F2`) + phản hồi âm thanh `usePosAudio`.
  * **Máy in nhiệt K80:** Kiểm tra giao diện in chuẩn khổ 80mm từ `InvoiceK80Modal` và `ShiftHandoverPrintModal` qua **Chrome Print Preview (`Ctrl+P` / Export PDF)**.

---

## 2. Bộ 13 Test Case Kiểm thử Thủ công (Đồng bộ Chương 6)

### Nhóm A: Quét mã vạch POS (`PosBarcodeBar` + `useBarcodeScanner`)
| Mã TC | Kịch bản kiểm thử | Kết quả mong đợi & Kiểm chứng thực tế | Kết quả | Minh chứng |
| :--- | :--- | :--- | :---: | :--- |
| **MAN-01** | Quét mã vạch SKU sản phẩm (Ca dương) | Nhấn `F2` focus ô quét, nhập SKU + `Enter` → phát âm thanh thành công, thêm SP vào giỏ POS. | ✅ Pass | `man01.png` |
| **MAN-02** | Quét thẳng mã Serial/IMEI tại quầy POS (Ca dương) | Nhập Serial `IN_STOCK` tại chi nhánh Q1 → tự động thêm SP và gán sẵn Serial vừa quét. | ✅ Pass | `man02.png` |
| **MAN-03** | Quét mã không tồn tại hoặc Serial đã bán (Ca âm) | Nhập mã sai hoặc Serial `SOLD` → phát âm thanh lỗi, hiện banner đỏ, không treo giỏ POS. | ✅ Pass | `man03.png` |

### Nhóm B: In hóa đơn nhiệt K80 & Phiếu bàn giao ca (`@media print`)
| Mã TC | Kịch bản kiểm thử | Kết quả mong đợi & Kiểm chứng thực tế | Kết quả | Minh chứng |
| :--- | :--- | :--- | :---: | :--- |
| **MAN-04** | In hóa đơn bán hàng nhiệt K80 (`InvoiceK80Modal`) | Print Preview khổ 80mm hiển thị rõ tên cửa hàng, mã đơn, Serial/IMEI, tổng tiền, tiền thối. | ✅ Pass | `man04.png` |
| **MAN-05** | In phiếu bàn giao ca làm việc (`ShiftHandoverPrintModal`) | Print Preview hiển thị đủ tiền đầu ca, doanh thu tiền mặt, hoàn tiền, chênh lệch két & chữ ký. | ✅ Pass | `man05.png` |

### Nhóm C: Thanh toán VNPay Sandbox thật (Sơ đồ 1 – nhánh `opt`)
| Mã TC | Kịch bản kiểm thử | Kết quả mong đợi & Kiểm chứng thực tế | Kết quả | Minh chứng |
| :--- | :--- | :--- | :---: | :--- |
| **MAN-06** | Thanh toán VNPay Sandbox thành công (`vnp_ResponseCode=00`) | Thanh toán bằng thẻ test NCB → redirect `/checkout/success`, xác thực HMAC-SHA512 → `PAID`. | ✅ Pass | `man06.png` |
| **MAN-07** | Khách hủy giao dịch trên cổng VNPay (`vnp_ResponseCode=24`) | Bấm Hủy giao dịch trên VNPay Sandbox → quay lại trang kết quả báo hủy, đơn không bị `PAID`. | ✅ Pass | `man07.png` |
| **MAN-08** | Quét VietQR thanh toán chuyển khoản tại quầy POS | Chọn `BANK_TRANSFER` tại POS → hiển thị đúng mã QR VietQR kèm số tiền và nội dung mã đơn. | ✅ Pass | `man08.png` |

### Nhóm D: Responsive UI & Trạng thái biên mạng (TC2.2)
| Mã TC | Kịch bản kiểm thử | Kết quả mong đợi & Kiểm chứng thực tế | Kết quả | Minh chứng |
| :--- | :--- | :--- | :---: | :--- |
| **MAN-09** | Storefront Responsive trên Mobile (`390×844`) | Duyệt Trang chủ, Danh mục, Chi tiết SP, Giỏ hàng ở `390px` → không tràn ngang, nút bấm rõ. | ✅ Pass | `man09.png` |
| **MAN-10** | Storefront & Portal Responsive trên Tablet (`768×1024`) | Kiểm tra lưới sản phẩm và bảng giỏ POS ở `768px` → bố cục gọn gàng, không đè chữ. | ✅ Pass | `man10.png` |
| **MAN-11** | Trạng thái biên: Danh sách trống (Empty State) | Tìm từ khóa không tồn tại hoặc xem giỏ rỗng → hiển thị Empty State thân thiện, không crash. | ✅ Pass | `man11.png` |
| **MAN-12** | Trạng thái biên: Mất mạng (Offline) khi gọi API | Bật DevTools Offline → hiển thị thông báo lỗi kết nối rõ ràng kèm nút Thử tải lại. | ✅ Pass | `man12.png` |
| **MAN-13** | Phím tắt vận hành nhanh & đa tab tại quầy POS | Thử phím `F2` và chuyển đổi qua lại nhiều Tab đơn (`#1`, `#2`) → giỏ từng tab độc lập. | ✅ Pass | `man14.png` |

---

## 3. Tổng kết biên bản
* **Tổng số Test Case thủ công:** 13 cases (`MAN-01` → `MAN-13`).
* **Số lượng đã chạy & Pass:** **13 / 13 (100% Pass)**.
