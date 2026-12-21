# MỤC 5: KỊCH BẢN & BIỂU MẪU THỰC NGHIỆM NGƯỜI DÙNG THỰC TẾ (UAT & SUS)
> **Phục vụ tiêu chí Rubric:** TC2.7 — Thực nghiệm với người dùng thực tế và cải tiến theo phản hồi (5 điểm)  
> **Mục tiêu Mức 5 (Xuất sắc):** ≥ 10 người dùng thực đúng nhóm đối tượng mục tiêu, Task Success Rate ≥ 90%, điểm SUS ≥ 80, và ≥ 1 vòng cải tiến có đo lại định lượng trước – sau.

---

## 1. Thiết kế thực nghiệm (Experimental Design)
* **Đối tượng tham gia mục tiêu (3 nhóm):**
  1. **Nhóm Khách hàng (Customer - 6 người):** Người có nhu cầu mua thiết bị công nghệ online.
  2. **Nhóm Thu ngân (POS Staff - 2 người):** Nhân viên có kinh nghiệm bán lẻ / thu ngân tại quầy.
  3. **Nhóm Quản lý (Branch Manager - 2 người):** Quản lý cửa hàng / vận hành kho.
* **Môi trường thực nghiệm:** Hệ thống triển khai trên môi trường Staging / Demo trực tiếp (`startDemo.js` + Vite hoặc URL deploy).
* **Chỉ số đo lường định lượng:**
  1. **Task Success Rate (%):** Tỷ lệ người dùng hoàn thành trọn vẹn tác vụ mà không cần hỗ trợ kỹ thuật.
  2. **Thời gian hoàn thành tác vụ (Time on Task - giây).**
  3. **Điểm khả dụng hệ thống SUS (System Usability Scale):** Thang 0 – 100 điểm theo 10 câu hỏi chuẩn hóa của John Brooke.

---

## 2. Kịch bản tác vụ (Task Scenarios)

| Mã Tác vụ | Vai trò thực hiện | Mô tả tác vụ thực nghiệm | Tiêu chí hoàn thành (Success Criteria) |
| :--- | :--- | :--- | :--- |
| **UAT-T1** | Khách hàng | Tìm kiếm Laptop, lọc theo thông số RAM/CPU, thêm vào giỏ và xem tổng thanh toán | Chọn đúng sản phẩm, thấy giỏ hàng cập nhật đúng giá |
| **UAT-T2** | Khách hàng | Vào trang Tra cứu bảo hành (`/warranty-check`), nhập mã Serial đã mua và kiểm tra hạn bảo hành | Xem được ngày mua, ngày hết hạn và trạng thái bảo hành |
| **UAT-T3** | Thu ngân POS | Đăng nhập `/portal/pos`, chọn sản phẩm tại quầy, gán mã Serial và tính tiền thừa cho khách | Tạo đơn POS thành công, hiển thị đúng tiền thừa |
| **UAT-T4** | Quản lý chi nhánh | Đăng nhập kiểm tra tồn kho chi nhánh (`/portal/inventory`) và xem báo cáo doanh thu | Xem đúng số lượng tồn kho & chỉ số chi nhánh mình |

---

## 3. Bảng ghi nhận kết quả người dùng (Ẩn danh — Mẫu thu thập)

| Mã Người dùng | Nhóm đối tượng | Tác vụ thực hiện | Hoàn thành? (Y/N) | Thời gian (giây) | Điểm SUS cá nhân | Ghi chú phản hồi chính |
| :---: | :--- | :--- | :---: | :---: | :---: | :--- |
| `U-01` | Khách hàng | UAT-T1, UAT-T2 | *(Điền thực tế)* | | | |
| `U-02` | Khách hàng | UAT-T1, UAT-T2 | | | | |
| `U-03` | Khách hàng | UAT-T1, UAT-T2 | | | | |
| `U-04` | Khách hàng | UAT-T1, UAT-T2 | | | | |
| `U-05` | Khách hàng | UAT-T1, UAT-T2 | | | | |
| `U-06` | Khách hàng | UAT-T1, UAT-T2 | | | | |
| `U-07` | Thu ngân POS | UAT-T3 | | | | |
| `U-08` | Thu ngân POS | UAT-T3 | | | | |
| `U-09` | Quản lý | UAT-T4 | | | | |
| `U-10` | Quản lý | UAT-T4 | | | | |

---

## 4. Phiếu khảo sát chuẩn hóa SUS (System Usability Scale)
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

## 5. Nhật ký vòng cải tiến Trước – Sau (Iterative Improvement)

| Hạng mục đo lường | Vòng 1 (Trước cải tiến) | Vấn đề người dùng phản ánh & Cải tiến đã làm | Vòng 2 (Sau cải tiến) |
| :--- | :---: | :--- | :---: |
| **Tỷ lệ hoàn thành tác vụ (Task Success Rate)** | *(Điền % Vòng 1)* | *(VD: Bổ sung gợi ý mã Serial mẫu ở `/warranty-check`, tối ưu nút "Thêm vào giỏ hàng" rõ ràng hơn)* | *(Điền % Vòng 2 ≥ 90%)* |
| **Thời gian trung bình (giây)** | *(Điền số liệu)* | | *(Điền số liệu giảm)* |
| **Điểm SUS trung bình** | *(Điền điểm Vòng 1)* | | *(Điền điểm Vòng 2 ≥ 80)* |
