# TÀI LIỆU LUỒNG NGHIỆP VỤ CHI TIẾT — ROLE QUẢN LÝ CHI NHÁNH (`BRANCH_MANAGER`)

**Hệ thống:** TechOne Omnichannel Retail Platform (MERN Stack)  
**Phạm vi:** Toàn bộ các phân hệ vận hành & quản trị của Quản lý Chi nhánh (`BRANCH_MANAGER`)  
**Cập nhật lần cuối:** 09/12/2026

---

## Mục Lục Kiểm Toán Nghiệp Vụ
1. **Chương 1 – Trung Tâm Kho Chi Nhánh 5-in-1 (`/portal/inventory`)** *(Đã kiểm toán, hợp nhất & chuẩn hóa)*
2. **Chương 2 – Phê Duyệt Đặc Quyền (`/portal/manager/approvals`)** *(Đã kiểm toán & chuẩn hóa)*
3. **Chương 3 – Giám Sát Két Tiền & Ca Thu Ngân (`/portal/shifts`)** *(Đã kiểm toán & chuẩn hóa)*
4. **Chương 4 – Nhân Sự & KPI Đội Ngũ (`/portal/branch/staff`)** *(Đã kiểm toán & chuẩn hóa)*
5. **Chương 5 – Chiến Lược Chi Nhánh (BI+) & Trung Tâm Báo Cáo (`/portal/branch/analytics`)** *(Đã kiểm toán & chuẩn hóa)*
6. **Chương 6 – Khiếu Nại Khách Hàng & Chăm Sóc SLA (`/portal/branch/complaints`)** *(Đã kiểm toán & chuẩn hóa)*
7. **Chương 7 – Lịch Ca & Chấm Công** *(Chờ kiểm toán)*
8. **Chương 8 – Đơn Hàng Chi Nhánh & Điều Phối Giao Nhận** *(Chờ kiểm toán)*
9. **Chương 9 – Đối Soát Bù Trừ Chuỗi** *(Chờ kiểm toán)*

---

## CHƯƠNG 1: TRUNG TÂM KHO CHI NHÁNH (`5-IN-1 HUB`)

Toàn bộ nghiệp vụ kho của Quản lý Chi nhánh được hợp nhất tại `/portal/inventory` (`BranchInventoryPage.jsx`) với **5 tab ngang** đồng bộ qua tham số URL `?tab=` (các đường dẫn cũ `/portal/branch/transfers` và `/portal/branch/stocktaking` tự động redirect về đúng tab tương ứng).

### 1.1. Sơ đồ luồng nghiệp vụ Kho toàn vẹn

```mermaid
flowchart TD
    S["Tab 1: Tồn kho & Quầy kệ (?tab=stock)"] -->|Bấm 'Xin từ kho này'| R["Tab 3: Đề xuất cấp hàng (?tab=requests)"]
    S -->|Điều chỉnh hàng số lượng| BI[(BranchInventory)]
    S -->|Xem Serial SOLD/RESERVED| BO["Đơn hàng Chi nhánh (?search=orderCode)"]

    R -->|Kho nguồn 'Duyệt & Xuất chuyển kho' 1 chạm| T["Tab 2: Điều chuyển kho (?tab=transfers)"]
    T -->|Xuất Multi-SKU / Hủy IN_TRANSIT| ST[(StockTransfer: IN_TRANSIT)]
    ST -->|Kho đích kiểm đếm Serial & Số lượng| REC{Đủ hàng?}
    REC -->|Đủ| OK["COMPLETED: Serial -> IN_STOCK tại đích (+BranchInventory)"]
    REC -->|Thiếu/Hỏng| DISC["COMPLETED + hasDiscrepancy: Serial thiếu -> DEFECTIVE"]
    DISC -->|Xác nhận đối soát| RES["discrepancyResolved = true"]

    K["Tab 4: Kiểm kho định kỳ (?tab=stocktakes)"] -->|Snapshot Serial + Hàng SL| STK[(Stocktake: IN_PROGRESS)]
    STK -->|Quét / Tích tay / Nhập SL| STK_DONE["COMPLETED + AuditLog (Khớp/Thiếu/Thừa)"]

    M["Tab 5: Hàng lỗi & RMA (?tab=rma)"] -->|Báo hỏng máy tại kho (-1 tồn bán)| DEF["Serial: DEFECTIVE"]
    DISC --> DEF
    DEF -->|Gom lô xuất trả HQ/Hãng| RMA["RmaOutbound: IN_PROGRESS (Serial -> WARRANTY)"]
    RMA -->|Hoàn tất RMA: RETURNED_TO_STOCK| OK_RMA["Serial -> IN_STOCK (+BranchInventory)"]
    RMA -->|Hoàn tất RMA: REPLACED_OR_CREDITED| CLS_RMA["Đóng lô RMA (Đã thu hồi/bồi hoàn)"]
```

---

### 1.2. Chi tiết 5 Tab nghiệp vụ & API tương ứng

#### A. Tab 1 — Tồn kho & Quầy kệ (`?tab=stock`)
- **Mục đích:** Giám sát tồn kho khả dụng (`quantity - reservedQuantity`), định vị quầy kệ, điều chỉnh tồn phụ kiện và tra cứu lịch sử Serial/IMEI.
- **Chức năng chính:**
  - Lọc theo **Danh mục phân cấp N cấp** (`parentId`), trạng thái (`Đủ hàng`, `Sắp hết` dựa trên `minStock` với fallback `3`, `Hết hàng`) hoặc tìm theo tên, SKU, vị trí quầy kệ.
  - **Cập nhật vị trí quầy kệ (`PATCH /api/v1/inventory/shelf-location`):** Gán vị trí vật lý (VD: `A-01-03`) trong đúng phạm vi chi nhánh đang quản lý, ghi `AuditLog`.
  - **Điều chỉnh tồn kho (`POST /api/v1/inventory/adjust`):** Chỉ áp dụng cho hàng không quản lý Serial (`isSerialManaged: false`), kiểm tra atomic OCC chống âm kho, bắt buộc lý do.
  - **Tra cứu Serial/IMEI (`SerialListDrawer`):** Hiển thị trạng thái (`IN_STOCK`, `RESERVED`, `SOLD`, `WARRANTY`, `DEFECTIVE`), tuổi tồn kho (`Tồn Xd`), nút Copy Serial, và **mã đơn hàng (`orderCode`)** có thể bấm nhảy thẳng sang `/portal/branch/orders?search=<orderCode>`.
  - **Tìm nguồn xin hàng (`GET /api/v1/inventory/sku/:productSkuId`):** Xem tồn kho thực tế tại các chi nhánh khác trên toàn chuỗi và bấm `Xin từ kho này` để mở sẵn Tab 3 (`?tab=requests`).
  - **Xuất CSV kiểm kê:** Xuất danh sách tồn kho hiện tại theo bộ lọc.

#### B. Tab 2 — Điều chuyển kho (`?tab=transfers`)
- **Mục đích:** Quản lý luân chuyển hàng hóa Multi-SKU giữa các chi nhánh (xuất đi & tiếp nhận đến).
- **Chức năng chính:**
  - **Tạo phiếu xuất (`POST /api/v1/inventory/transfers`):** Khóa cứng chi nhánh xuất theo `authUser.branchId` (với `BRANCH_MANAGER`), hỗ trợ nhiều SKU trên cùng 1 phiếu (`items[]`), chọn sản phẩm còn tồn theo **Danh mục N cấp**, chặn vượt quá `quantityAvailable`, bắt buộc chọn đủ Serial `IN_STOCK` với hàng quản lý Serial, đính kèm `carrierInfo` (đơn vị vận chuyển, tài xế, SĐT, mã vận đơn).
  - **Hủy phiếu đang đi (`PATCH /api/v1/inventory/transfers/:id/cancel`):** Cho phép chi nhánh xuất (hoặc `SUPER_ADMIN`) hủy phiếu `IN_TRANSIT` kèm lý do $\rightarrow$ tự động hoàn trả `BranchInventory` và khôi phục toàn bộ Serial về `IN_STOCK` tại kho xuất.
  - **Kiểm đếm & Tiếp nhận (`PATCH /api/v1/inventory/transfers/:id/receive`):** Hỗ trợ kiểm đếm **lưới 3 cột Serial** (quét barcode hoặc bấm tích) kết hợp **ô đếm số lượng thực nhận (`receivedItems`)** cho hàng không quản lý Serial; hỗ trợ **Lập biên bản nhận thiếu / hàng hỏng** (Serial thiếu chuyển `DEFECTIVE`, kho đích chỉ cộng đúng số lượng thực nhận).
  - **Khép kín sai lệch (`PATCH /api/v1/inventory/transfers/:id/resolve-discrepancy`):** Xác nhận đã đối soát xong biên bản sai lệch kèm `resolutionNote`, chuyển badge từ `Có sai lệch (Chờ xử lý)` $\rightarrow$ `Đã xử lý sai lệch`.
  - **Bảng xổ dòng chi tiết (Expandable Row):** Xem đầy đủ thông tin vận chuyển, người tạo/nhận/hủy, từng dòng SKU và danh sách Serial (tự thu gọn khi `> 6` mã, ưu tiên đưa mã `Thiếu/Hỏng` lên đầu).

#### C. Tab 3 — Đề xuất cấp hàng (`?tab=requests` — Pull Transfer)
- **Mục đích:** Chi nhánh chủ động đề xuất xin bổ sung hàng từ Kho Tổng HQ hoặc chi nhánh khác; kho nguồn duyệt & xuất chuyển kho trong 1 thao tác.
- **Chức năng chính:**
  - Tách 2 luồng rõ ràng: **`Chờ chi nhánh duyệt`** (ẩn form tạo để mở rộng toàn bảng) và **`Phiếu đã gửi đi`** (kèm form tạo phiếu **Multi-SKU** + lọc **Danh mục N cấp** xếp dọc).
  - **Hủy phiếu đề xuất (`PATCH /api/v1/inventory/transfer-requests/:id/cancel`):** Chi nhánh gửi yêu cầu tự hủy khi còn `PENDING`.
  - **Duyệt & Xuất chuyển kho 1 chạm (`PATCH /api/v1/inventory/transfer-requests/:id/approve`):** Kho nguồn chọn Serial `IN_STOCK` ngay tại modal duyệt và gửi `dispatchTransfer: true` $\rightarrow$ hệ thống tự kiểm tra tồn khả dụng, đổi yêu cầu sang `APPROVED`, **tự động sinh phiếu `StockTransfer` (`TRF-...`) ở trạng thái `IN_TRANSIT`** và gắn link điều hướng trực tiếp sang Tab 2.
  - **Từ chối (`PATCH /api/v1/inventory/transfer-requests/:id/reject`):** Ghi rõ lý do từ chối.

#### D. Tab 4 — Kiểm kho định kỳ (`?tab=stocktakes`)
- **Mục đích:** Đối chiếu tồn sổ sách với tồn thực tế trên quầy kệ cho **toàn bộ kho** (cả hàng Serial và hàng số lượng).
- **Chức năng chính:**
  - **Khởi tạo phiên (`POST /api/v1/inventory/stocktakes`):** Chụp snapshot đồng thời toàn bộ Serial `IN_STOCK` (`expectedSerials`) và toàn bộ mặt hàng quản lý số lượng (`quantityItems`) tại chi nhánh.
  - **Quét & Kiểm đếm (`POST /api/v1/inventory/stocktakes/:id/scan`):**
    - Hàng Serial: chia 3 nhóm (`Chưa quét / Thiếu`, `Đã quét khớp`, `Thừa / Ngoài DS`) gom theo **Tên sản phẩm & SKU**; hỗ trợ quét barcode, bấm tích tay, bỏ tích (`removeSerials`) nếu quét nhầm và nút `Khớp đủ SKU này`.
    - Hàng số lượng: nhập số lượng thực đếm từng SKU, nút `Khớp đủ tất cả`, lưu tạm và tự tính chênh lệch (`variance`).
  - **Chốt biên bản (`PATCH /api/v1/inventory/stocktakes/:id/complete`):** Khóa sổ `COMPLETED` và ghi `AuditLog` (`STOCKTAKE_COMPLETE`).

#### E. Tab 5 — Hàng lỗi & RMA (`?tab=rma`)
- **Mục đích:** Quản lý tập trung máy lỗi tại chi nhánh, gom xuất trả về HQ/Hãng và theo dõi hoàn tất xử lý.
- **Chức năng chính:**
  - **Báo hỏng máy tại kho (`POST /api/v1/inventory/rma-outbound/mark-defective`):** Chỉ `BRANCH_MANAGER` & `SUPER_ADMIN` được phép chuyển Serial từ `IN_STOCK` $\rightarrow$ `DEFECTIVE` (kèm phân loại lỗi + lý do), tự động trừ `1` khỏi `BranchInventory` và ghi `AuditLog` (`SERIAL_MARK_DEFECTIVE`). *(Thu ngân `STAFF` bị chặn `403`).*
  - **Gom xuất lô RMA (`POST /api/v1/inventory/rma-outbound`):** Tìm kiếm, `Chọn tất cả`, xuất lô Serial `DEFECTIVE` tới `HQ_CENTER` hoặc `BRAND_SERVICE` kèm mã vận đơn $\rightarrow$ Serial chuyển sang `WARRANTY`.
  - **Lịch sử & Hoàn tất RMA (`PATCH /api/v1/inventory/rma-outbound/:id/complete`):** Xổ dòng xem chi tiết từng máy trong lô RMA; xác nhận hoàn tất theo 2 hướng: `RETURNED_TO_STOCK` (đã sửa xong $\rightarrow$ khôi phục Serial `IN_STOCK` và cộng lại `BranchInventory`) hoặc `REPLACED_OR_CREDITED` (thu hồi/bồi hoàn $\rightarrow$ đóng lô).

---

### 1.3. Bảng kiểm soát phân quyền, ràng buộc & mã lỗi

| Nghiệp vụ | Điều kiện / Ràng buộc | Mã lỗi / Kết quả |
| :--- | :--- | :--- |
| **Cập nhật quầy kệ / Điều chỉnh tồn** | `BRANCH_MANAGER` thao tác trên chi nhánh khác; điều chỉnh tồn hàng Serial | `403 CROSS_BRANCH_ACCESS_DENIED` / `400` |
| **Tạo phiếu điều chuyển** | Vượt `quantityAvailable` hoặc thiếu/sai trạng thái Serial `IN_STOCK` | `400 INSUFFICIENT_STOCK` / `400 INVALID_SERIAL` |
| **Hủy phiếu điều chuyển** | Chi nhánh đích/khác hủy hộ; hủy phiếu đã `COMPLETED`/`CANCELLED` | `403 CROSS_BRANCH_ACCESS_DENIED` / `400` |
| **Tiếp nhận điều chuyển** | Thực nhận ít hơn xuất mà không lập biên bản; `receivedQuantity` âm hoặc vượt xuất | `400 INVALID_RECEIVED_QUANTITY` |
| **Xử lý sai lệch chuyển kho** | Phiếu chưa có sai lệch hoặc đã `discrepancyResolved = true` | `400 NO_DISCREPANCY_TO_RESOLVE` / `400 DISCREPANCY_ALREADY_RESOLVED` |
| **Đề xuất cấp hàng** | Kho nguồn = kho nhận; chi nhánh xin tự duyệt phiếu của mình | `400 SAME_BRANCH_ERROR` / `403 CROSS_BRANCH_ACCESS_DENIED` |
| **Báo hỏng máy tại kho** | `STAFF` gọi API; Serial không phải `IN_STOCK` tại chi nhánh | `403 FORBIDDEN` / `400 INVALID_SERIAL_STATUS` |
| **Hoàn tất RMA** | Phiếu đã `COMPLETED`; chi nhánh khác thao tác | `400 RMA_ALREADY_COMPLETED` / `403 CROSS_BRANCH_ACCESS_DENIED` |

---

### 1.4. Kiểm chứng dữ liệu Seed & Test Tự động
- **Integration Tests (Backend):**
  - `tests/integration/inventory.test.js`: **19 / 19 passed**
  - `tests/integration/stocktake-rma.test.js`: **6 / 6 passed**
  - `tests/integration/seed-script.test.js`: **1 / 1 passed**
- **Frontend Production Build:** `npm --prefix code/client run build` thành công (**2682 modules**, `889ms`).
- **Dữ liệu Seed mẫu tại `BR-Q1` (`seedExpansion.js`):** Có đủ phiếu chuyển Multi-SKU (`TRF-HQ-Q1-MULTI-01`), lô lớn 10 Serial (`TRF-HQ-Q1-BULK-01`), phiếu sai lệch chờ/đã xử lý (`TRF-TD-Q1-DONE-01`, `TRF-TD-Q1-RES-01`), phiếu đã hủy (`TRF-Q1-TD-CANCEL-01`), phiên kiểm kho thật cả Serial + Số lượng (`STK-Q1-INPROG-01`), đề xuất cấp hàng (`REQ-TDUC-Q1-002`, `REQ-Q1-HQ-003`) và phiếu RMA (`RMA-Q1-261110-01`).

---

## CHƯƠNG 2: PHÊ DUYỆT ĐẶC QUYỀN (`/portal/manager/approvals`)

Phân hệ **Phê duyệt đặc quyền** (`ManagerApprovalsPage.jsx`) là lớp kiểm soát nội bộ (maker-checker) ngăn chặn rủi ro thất thoát tiền mặt, hoàn tiền giá trị lớn, hủy hóa đơn POS trái phép và chi phí vận hành vượt ngưỡng tại chi nhánh. Toàn bộ phiếu được hệ thống **tự động sinh** khi thao tác vượt ngưỡng tại POS / Đổi trả / Chi phí OPEX (không tạo thủ công trên trang duyệt).

### 2.1. Ma trận 2 cấp duyệt & Ngưỡng kiểm soát (`APPROVAL_THRESHOLDS`)

| Loại yêu cầu (`type`) | Nguồn phát sinh | Ngưỡng kích hoạt | Cấp duyệt (`approvalLevel`) | Tác động khi `Duyệt & Thực thi` |
| :--- | :--- | :--- | :--- | :--- |
| `HIGH_VALUE_RETURN` | Thu ngân đổi/trả đơn POS | Giá trị hoàn `> 5.000.000đ` | `BRANCH_MANAGER` | Tự động tạo phiếu trả (`returnCode`), hoàn `BranchInventory` & `Serial -> IN_STOCK`, trừ két ca nếu hoàn tiền mặt |
| `LARGE_CASH_OUT` | Thu ngân chi tiền két ca | Số tiền chi `> 1.000.000đ` | `BRANCH_MANAGER` | Tự động ghi nhận `cashDrops` vào `PosShift` đang mở và trừ `expectedEndingBalance` |
| `VOID_POS_ORDER` | Thu ngân xin hủy hóa đơn POS | Mọi hóa đơn POS cần hủy | `BRANCH_MANAGER` | Tự động hủy đơn `Order -> CANCELLED`, hoàn kho/Serial, trừ két ca nếu thanh toán tiền mặt |
| `EXECUTIVE_HIGH_REFUND` | Đổi/trả giá trị rất lớn | Giá trị hoàn `> 20.000.000đ` | `EXECUTIVE` (`SUPER_ADMIN`) | Thực thi hoàn trả tương tự sau khi HQ phê duyệt |
| `EXECUTIVE_EXPENSE` | Quản lý CN tạo chi phí OPEX | Chi phí `>= 5.000.000đ` | `EXECUTIVE` (`SUPER_ADMIN`) | Chuyển trạng thái `BranchExpense` sang đã duyệt cấp HQ |

### 2.2. Sơ đồ luồng phê duyệt & thực thi

```mermaid
flowchart TD
    ACT["Thao tác vượt ngưỡng (POS / Đổi trả / Chi OPEX)"] -->|Hệ thống tự sinh ApprovalRequest| PEND["PENDING (Chờ duyệt)"]
    PEND -->|Chuông cảnh báo 2 chiều| BELL["ApprovalAlertBell (BRANCH_MANAGER / SUPER_ADMIN)"]
    PEND -->|Người gửi bấm 'Hủy yêu cầu'| CANC["CANCELLED (PATCH /:id/cancel) + AuditLog"]
    PEND -->|Cấp có thẩm quyền bấm 'Từ chối'| REJ["REJECTED (PATCH /:id/reject) + reviewNote"]
    PEND -->|Cấp có thẩm quyền xác nhận Modal| APP["APPROVED (PATCH /:id/approve)"]
    APP -->|Thực thi tự động trong Transaction| EXEC["Cập nhật Order / BranchInventory / Serial / PosShift + lưu executionResult"]
```

### 2.3. Các điểm chuẩn hóa & API tương ứng

- **Phân tách cấp duyệt (`approvalLevel`):**
  - `GET /api/v1/approvals` mặc định khóa `BRANCH_MANAGER` chỉ xem phiếu cấp `BRANCH_MANAGER` thuộc chi nhánh mình quản lý.
  - Chế độ chuyển tab **Phiếu đã gửi HQ (`?approvalLevel=EXECUTIVE`)** cho phép Quản lý chi nhánh theo dõi các phiếu OPEX/hoàn tiền lớn đã gửi lên HQ, **ẩn hoàn toàn nút Duyệt / Từ chối** để tránh lỗi `403`, và cho phép tự hủy khi phiếu còn `PENDING`.
- **Chi tiết `payload` & `executionResult`:** Mỗi thẻ yêu cầu hiển thị đầy đủ dữ liệu đầu vào (`refundMethod`, danh sách sản phẩm trả/đổi, hạng mục chi két) và kết quả sau khi hệ thống tự động thực thi (`returnCode`, `newOrderCode`, `shiftCode`, `expectedEndingBalance`, `orderCode`, `expenseCode`).
- **Xác nhận trước khi thực thi (`approveTarget` Modal):** Bắt buộc xác nhận qua modal kèm ô ghi chú duyệt tùy chọn trước khi gọi `PATCH /api/v1/approvals/:id/approve`.
- **Tìm kiếm, lọc & phân trang:** Hỗ trợ `?search=` (tìm theo `requestCode`, `targetCode`, `reason`, `requestedBy.fullName`), lọc theo `status`, `type`, phân trang qua `DataTablePagination`.
- **Tự hủy yêu cầu (`PATCH /api/v1/approvals/:id/cancel`):** Chỉ người gửi ban đầu (`requestedBy.userId`) hoặc `SUPER_ADMIN` mới được hủy khi phiếu đang `PENDING`, chuyển sang `CANCELLED` và ghi `AuditLog` (`APPROVAL_REQUEST_CANCEL`).
- **Dữ liệu Seed mẫu tại `BR-Q1` (`seedExpansion.js`):** Có đủ phiếu chờ duyệt thực thi thật (`APR-BM-Q1-001`, `APR-Q1-RET-PEND-01`, `APR-Q1-VOID-PEND-01`), đã duyệt kèm `executionResult` (`APR-STF-Q1-OK01`, `APR-Q1-RET-DONE-01`), từ chối (`APR-STF-Q1-REJ02`), tự hủy (`APR-Q1-VOID-CANC-01`) và phiếu gửi HQ (`APR-Q1-EXEC-OPEX-01`, `APR-Q1-EXEC-RET-01`).

---

## CHƯƠNG 3: GIÁM SÁT KÉT TIỀN & CA THU NGÂN (`/portal/shifts`)

Phân hệ **Báo cáo Két tiền & Ca thu ngân POS** (`PosShiftReportPage.jsx`) giúp Quản lý Chi nhánh (`BRANCH_MANAGER`) giám sát dòng tiền mặt trực tiếp tại các quầy thu ngân, đối soát tiền mặt với doanh thu phi tiền mặt (VietQR/VNPAY), xử lý chênh lệch cuối ca (UC-BM-03) và chốt ca hộ khi nhân viên quên chốt ca.

### 3.1. Sơ đồ luồng giám sát & xử lý lệch ca

```mermaid
flowchart TD
    OPEN["Thu ngân Mở ca (OPEN)"] -->|Bán hàng / Thu-Chi nội bộ / Nộp két| LIVE["Live Cash Monitor (GET /shifts/monitor)"]
    LIVE -->|Ca mở > 12h chưa chốt| FORCE["Quản lý bấm 'Chốt hộ' (POST /shifts/:id/close)"]
    OPEN -->|Thu ngân tự kiểm đếm mệnh giá & chốt| CLOSED["Ca Đã Chốt (CLOSED)"]
    FORCE --> CLOSED
    CLOSED -->|discrepancy = 0| BAL["Cân khớp (0 đ) -> Hoàn tất"]
    CLOSED -->|discrepancy != 0| UNRES["Chênh lệch (UNRESOLVED)"]
    UNRES -->|Kiểm tra Dual-Control: Quản lý != Thu ngân đứng ca| RES["Lập Biên bản (PATCH /shifts/:id/resolve-discrepancy)"]
    RES --> TYPES["CONFIRMED / DEDUCT_STAFF / BRANCH_EXPENSE / FOUND_LATER -> RESOLVED + AuditLog"]
```

### 3.2. Các điểm chuẩn hóa & API tương ứng

- **Giám sát trực tiếp (`GET /api/v1/shifts/monitor`):**
  - Hiển thị tổng tiền mặt lý thuyết đang có trong các ca `OPEN` (`totalLiveCashInDrawers`) và số ca `CLOSED` có chênh lệch chưa lập biên bản (`unresolvedDiscrepancyCount`).
  - Nút **Xử lý ca** mở trực tiếp Modal lập biên bản đối soát ngay cả khi ca lệch đang bị ẩn bởi bộ lọc hoặc ở trang khác, kèm nút **Lọc tất cả** ca chưa xử lý.
- **Lịch sử ca & Thống kê tổng (`GET /api/v1/shifts/history`):**
  - Tự động scope theo `branchId` của Quản lý chi nhánh.
  - Hỗ trợ tìm theo mã ca (`search`), lọc theo **Thu ngân (`cashierId`)**, **Trạng thái (`OPEN` / `CLOSED`)**, **Đối soát két (`discrepancyStatus`: `HAS_DISCREPANCY` / `UNRESOLVED` / `RESOLVED`)** và khoảng thời gian chi tiết **`datetime-local`** (kèm nút chọn nhanh `Hôm nay`, `7 ngày`, `Đặt lại`).
  - Trả về `summary` tổng hợp toàn bộ kết quả lọc (`totalCashCollected`, `discrepancyCount`, `unresolvedCount`) thay vì chỉ cộng trên trang hiện tại.
- **Chi tiết đối soát từng ca (`GET /api/v1/shifts/:id/detail`):**
  - Tách bạch rõ 2 cột **Đối soát két tiền mặt** (gồm bảng kê mệnh giá thực đếm `denominations` và giải trình lúc chốt ca `discrepancyNote`) và **Doanh thu phi tiền mặt** (VietQR / VNPAY).
  - Khối **Biên Bản Đối Soát & Xử Lý Chênh Lệch Quỹ Cuối Ca** được tách thành card độc lập bên dưới: gửi đúng trường `note` tới `PATCH /api/v1/shifts/:id/resolve-discrepancy`, kiểm tra `discrepancyResolution.status === 'RESOLVED'` để hiển thị biên bản đã hoàn tất, và áp dụng kiểm soát kép (**Dual-Control**: chặn quản lý tự duyệt lệch cho ca do chính mình đứng bán).
  - Liệt kê phiếu thu/chi nội bộ, nộp két an toàn, danh sách đơn hàng phát sinh trong ca (kèm link nhảy sang `/portal/branch/orders?search=<orderCode>`) và hỗ trợ **In biên bản bàn giao ca** (`ShiftHandoverPrintModal`).
- **Quản lý chốt ca hộ (`POST /api/v1/shifts/:id/close`):** Gắn nhãn cảnh báo `Mở Xh` cho ca treo `>= 12` giờ và cho phép Quản lý nhập số tiền thực đếm + giải trình để chốt ca hộ thu ngân.
- **Dữ liệu Seed mẫu tại `BR-Q1` (`seedExpansion.js`):** Có đủ ca đang mở (`SHF-TODAY-Q1-OPEN`), ca mở treo 15h (`SHF-Q1-OPEN-OVERDUE`), ca lệch thiếu chưa xử lý kèm bảng mệnh giá (`SHF-Q1-DISC-UNRES`), ca lệch dư đã lập biên bản (`SHF-Q1-DISC-RES01`), ca quản lý tự bán để test Dual-Control (`SHF-Q1-MGR-DUAL`) và ca cân khớp (`SHF-20261109-Q1`).

---

## CHƯƠNG 4: NHÂN SỰ & KPI ĐỘI NGŨ (`/portal/branch/staff`)

Phân hệ **Nhân sự Chi nhánh & Bảng xếp hạng KPI** (`BranchStaffPage.jsx`) giúp Quản lý Chi nhánh (`BRANCH_MANAGER`) theo dõi hiệu suất bán hàng & hậu mãi của đội ngũ (UC-BM-02), giao KPI/hoa hồng dựa trên dữ liệu lịch sử 6 tháng, tra cứu chi tiết hoạt động từng nhân sự, xuất báo cáo CSV và quản trị vòng đời tài khoản `STAFF` thuộc chi nhánh mình (UC-BM-01).

### 4.1. Sơ đồ luồng quản trị Nhân sự & KPI

```mermaid
flowchart TD
    MGR["Quản lý Chi nhánh (/portal/branch/staff)"] -->|Tab 1: Xếp hạng KPI| KPI["GET /analytics/branch-staff-kpi (today / 7d / 30d / month / quarter / custom)"]
    KPI -->|Bấm vào dòng nhân sự| DRW["StaffDetailDrawer: GET /analytics/branch-staff-kpi/:staffId/detail"]
    DRW -->|Tra cứu chéo ?search=| LINK["Đơn hàng (/portal/branch/orders) / Ca trực (/portal/shifts) / Bảo hành (/portal/warranty-reception)"]
    KPI -->|Bấm 'Cài KPI' (chỉ STAFF)| MOD["Modal Cài KPI + Lịch sử 6 tháng & Gợi ý +10% / +15%"]
    MOD -->|PATCH /users/:id| USR[(User: monthlyKpiTarget, commissionRate)]
    KPI -->|Bấm 'Xuất CSV'| CSV["Tải file kpi-nhan-su-*.csv (UTF-8 BOM)"]
    MGR -->|Tab 2: Tài khoản nhân sự| ACC["GET /users (khóa cứng branchId cho BRANCH_MANAGER)"]
    ACC -->|Tạo / Sửa / Đặt lại MK| CRUD["POST / PATCH /users (assertManagerStaffScope)"]
    ACC -->|Khóa / Mở khóa (Modal xác nhận)| LOCK["PATCH /users/:id/status -> Thu hồi Session ngay khi khóa"]
```

### 4.2. Các điểm chuẩn hóa & API tương ứng

- **Bảng xếp hạng KPI & Thống kê tổng (`GET /api/v1/analytics/branch-staff-kpi`):**
  - 4 thẻ thống kê cân đối: *Tổng doanh số đội ngũ*, *Tổng đơn hoàn tất*, *Top 1 doanh số*, và *Hài lòng 5★ & Tổng hoa hồng dự kiến*.
  - 2 biểu đồ đặt cạnh nhau: **Doanh số thuần vs Mục tiêu KPI** (`BarChart`) và **Tỷ trọng đóng góp doanh số** (`PieChart`).
  - Hỗ trợ 5 mốc chọn nhanh (`Hôm nay`, `7 ngày qua`, `30 ngày qua`, `Tháng này`, `Quý này`) và `Tùy chỉnh` (`datetime-local`), giữ cơ chế tải lại theo thao tác/nút **Làm mới** để giảm tải DB.
  - Cột *Đơn hoàn tất* tách rõ `(X POS • Y Online)`; cột *KPI / Hoa hồng* hiển thị thanh tiến độ `% đạt KPI` và hoa hồng dự kiến (`netRevenue * commissionRate / 100`), ẩn nút `Cài KPI` với dòng `BRANCH_MANAGER` (`Chỉ HQ cài`).
  - Hỗ trợ **Xuất CSV** toàn bộ bảng xếp hạng theo kỳ lọc hiện tại (UTF-8 BOM cho Excel).
- **Hồ sơ chi tiết nhân sự (`GET /api/v1/analytics/branch-staff-kpi/:staffId/detail`):**
  - Bấm trực tiếp vào bất kỳ dòng nhân sự nào để mở `StaffDetailDrawer` gồm 5 tab: *Xu hướng 6 tháng* (`AreaChart` + tăng trưởng từng tháng), *Đơn hàng*, *Ca trực & Lệch két*, *Bảo hành*, và *Đánh giá & Yêu cầu phê duyệt đặc quyền*.
  - Cho phép nhảy thẳng và tự động điền `?search=` sang `/portal/branch/orders`, `/portal/shifts`, và `/portal/warranty-reception`.
- **Giao KPI & Hoa hồng có cơ sở dữ liệu:** Modal `Cài KPI` tự động tải doanh thu tháng trước & trung bình 3 tháng, cung cấp nút gợi ý 1 chạm (`= TB 3 tháng`, `+10% tháng trước`, `+15% TB 3 tháng`) và tính trước quỹ hoa hồng dự kiến khi đạt 100% KPI.
- **Quản trị tài khoản & Đổi mật khẩu (`GET/POST/PATCH /api/v1/users` & `PortalLayout`):**
  - `UserService.getUsers` khóa cứng `branchId` và giới hạn role `STAFF`/`BRANCH_MANAGER` khi `BRANCH_MANAGER` truy vấn.
  - Khóa/Mở khóa tài khoản có Modal xác nhận; khi khóa sẽ thu hồi toàn bộ `Session` ngay lập tức.
  - Nhân sự không thể xem mật khẩu cũ của người khác (hash một chiều `bcrypt`); Quản lý có thể đặt lại mật khẩu mới cho `STAFF` qua `UserFormModal`, và mọi nhân sự Portal có thể tự **Đổi mật khẩu nhanh** qua biểu tượng chìa khóa ở góc dưới thanh sidebar (`PortalLayout.jsx`).
- **Dữ liệu Seed mẫu tại `BR-Q1` (`seedExpansion.js`):** Đã gắn `monthlyKpiTarget` & `commissionRate` cho `staffQ1User` (`120tr / 0.8%`) và `staff2Q1User` (`80tr / 0.5%`), bổ sung đơn lịch sử 1–3 tháng trước (`ORD-POS-Q1-HIST-M1..M3`, `ORD-POS-Q1-S2-HIST`) và 1 tài khoản đang khóa (`staff3.q1@techstore.com`, `isActive: false`) để test đầy đủ mọi trạng thái.

---

## CHƯƠNG 5: CHIẾN LƯỢC CHI NHÁNH (BI+) & TRUNG TÂM BÁO CÁO (`/portal/branch/analytics`)

Phân hệ **Phân tích Đa kênh & Báo cáo Chi nhánh** (`BranchAnalyticsPage.jsx` + `BranchReportHubTab.jsx`) kết hợp giữa **Business Intelligence (BI+)** phục vụ ra quyết định điều hành và **Trung tâm Xuất 5 Bộ Hồ Sơ Báo Cáo** tổng hợp trực tiếp từ dữ liệu gốc (không tạo bảng snapshot trùng lặp).

### 5.1. Sơ đồ luồng Phân tích BI+ & Xuất Báo Cáo

```mermaid
flowchart TD
    MGR["Quản lý Chi nhánh (/portal/branch/analytics)"] -->|Tab 1: Phân tích BI+| BI["GET /analytics/branch-strategy (1d / 7d / 30d / 90d)"]
    BI -->|Doanh thu, Lãi gộp, Tăng trưởng & Danh mục| CHART["Xu hướng ngày + Giờ vàng 24h + Danh mục"]
    BI -->|Cảnh báo thiếu hàng| REQ["Chuyển sang /portal/inventory?tab=requests"]
    BI -->|Cảnh báo tồn > 30 ngày| TRF["Chuyển sang /portal/inventory?tab=transfers / ?tab=stock&search=sku"]
    MGR -->|Tab 2: Trung tâm Báo cáo| REP["GET /analytics/branch-reports (5 loại báo cáo)"]
    REP --> TYPES["Cuối ngày | Bán hàng & LN | Tồn kho | Nhân viên KPI | Tài chính & Két"]
    TYPES -->|Xem trước & Tải hồ sơ| EXP["Xuất CSV (UTF-8 BOM) / In PDF A4"]
```

### 5.2. Chi tiết 2 Tab nghiệp vụ & API tương ứng

- **Tab 1 — Phân tích Kinh doanh BI+ (`GET /api/v1/analytics/branch-strategy`):**
  - **5 thẻ KPI tổng quan:** Doanh thu đa kênh kèm `%` tăng trưởng so với kỳ liền trước (`revenueGrowthPercent`), **Lợi nhuận gộp & Biên lợi nhuận (%)** (`grossProfit`, `grossMarginPercent`), Tỷ trọng POS vs Online, Khung giờ cao điểm 24h, và Cảnh báo tồn kho `> 30 ngày`.
  - **3 khối biểu đồ phân tích:** Xu hướng Doanh thu POS vs Online theo ngày (`dailyTrend`), Khung giờ cao điểm **24h (`00h–23h`)** bao gồm cả đơn Online ban đêm, và **Cơ cấu Doanh thu & Lãi gộp theo Danh mục sản phẩm** (`categoryBreakdown`).
  - **Bảng Tốc độ bán hàng (`salesVelocity`) & Hàng tồn lâu (`agingStock`):**
    - Tính số lượng bán thuần đã trừ `returnedQuantity`, đối chiếu với **tồn khả dụng (`quantity - reservedQuantity`)**, hỗ trợ chuyển sắp xếp **`Theo SL`** / **`Theo Lãi gộp`**.
    - Gắn nút chuyển tiếp sang `/portal/inventory?tab=requests`, `?tab=transfers`, và `?tab=stock&search=<sku>` (tự động điền sẵn bộ lọc tìm kiếm).
- **Tab 2 — Trung tâm Xuất Báo Cáo (`GET /api/v1/analytics/branch-reports`):**
  - Tổng hợp trực tiếp (on-the-fly) từ `Order`, `BranchInventory`, `Serial`, `PosShift`, `WarrantyTicket`, `BranchExpense`, `InterBranchSettlement` — đảm bảo số liệu luôn khớp 100% dữ liệu gốc.
  - Bao phủ **5 bộ hồ sơ cốt lõi:** `END_OF_DAY` (Cuối ngày), `SALES_PROFIT` (Bán hàng & Lợi nhuận), `INVENTORY` (Hàng hóa & Định giá tồn kho), `STAFF_KPI` (Nhân viên & KPI), `FINANCE_CASH` (Tài chính, Két tiền & OPEX).
  - Hỗ trợ lọc kỳ (`Hôm nay`, `7 ngày`, `30 ngày`, `Tháng này`, `Tùy chỉnh`), xem trước bảng phân trang, **Xuất CSV** (UTF-8 BOM cho Excel) và **In / Xuất PDF** (khổ A4 kèm chữ ký xác nhận).

---

## CHƯƠNG 6: KHIẾU NẠI KHÁCH HÀNG & CHĂM SÓC SLA (`/portal/branch/complaints`)

Phân hệ **Tiếp nhận Khiếu nại & Theo dõi Bảo hành Chuỗi** (`BranchComplaintsPage.jsx`) là đầu mối xử lý các sự cố vượt cấp từ quầy (`Escalation`) và yêu cầu hậu mãi trực tuyến do khách hàng gửi (`UC-BM-08`), kết hợp giám sát tiến độ bảo hành để tránh trễ hẹn.

### 6.1. Sơ đồ luồng Khiếu nại SLA & Watchlist Bảo hành

```mermaid
flowchart TD
    SRC1["Nhân viên lập phiếu Escalation (POST /complaints)"] --> OPEN["OPEN (Chờ xử lý)"]
    SRC2["Khách hàng gửi từ Storefront (POST /complaints/customer)"] --> OPEN
    OPEN -->|Quản lý theo dõi SLA 4h / 24h / 48h| INV["INVESTIGATING (Đang xác minh)"]
    INV -->|Ghi phương án & bồi hoàn| DONE["RESOLVED / CLOSED (PATCH /complaints/:id) + AuditLog"]
    DONE -->|Đồng bộ kết quả| CUS["Khách hàng xem kết quả tại Storefront"]

    WT["Tab 2: Bảo Hành Cần Chú Ý (GET /complaints/warranty-watchlist)"] -->|Lọc trừ RETURNED & CANCELLED| ATT{"QUOTATION_PENDING / READY_FOR_PICKUP / > 3 ngày?"}
    ATT -->|Có| CALL["Cảnh báo 'Cần gọi cập nhật khách' -> Link Mở phiếu BH"]
```

### 6.2. Các điểm chuẩn hóa & API tương ứng

- **Thống kê & Cảnh báo SLA (`BranchComplaintsPage.jsx`):**
  - 3 thẻ tóm tắt: *Ca đang mở / xác minh*, *Ca trễ hạn SLA*, và *Bảo hành cần gọi khách*.
  - Tự động tính thời gian mở phiếu và cảnh báo **`Trễ SLA`** theo 3 mức độ: **`CRITICAL` (4h)**, **`HIGH` (24h)**, **`NORMAL` (48h)**.
- **Tìm kiếm, Lọc & Tạo phiếu đầy đủ (`GET /api/v1/complaints`, `POST /api/v1/complaints`):**
  - Hỗ trợ tìm kiếm theo mã phiếu, mã đơn, Serial, tên/SĐT khách; lọc theo Trạng thái (`OPEN`, `INVESTIGATING`, `RESOLVED`, `CLOSED`), Mức độ, và Loại yêu cầu (`SERVICE_COMPLAINT`, `WARRANTY_REQUEST`, `RETURN_REQUEST`).
  - Modal tạo phiếu bổ sung đầy đủ `requestType` và `serialNumber`; thẻ khiếu nại có link **`Đơn: <orderCode>`** nhảy thẳng sang `/portal/branch/orders?search=<orderCode>`, hiển thị Quản lý phụ trách và thời gian hoàn tất.
- **Bảo hành cần chú ý (`GET /api/v1/complaints/warranty-watchlist`):**
  - Loại trừ cả phiếu đã trả (`RETURNED`) và đã hủy (`CANCELLED`); gắn nút **`Mở phiếu BH`** chuyển thẳng sang `/portal/warranty-reception?search=<ticketCode>`.
- **Dữ liệu Seed mẫu tại `BR-Q1` (`seedExpansion.js`):** Có đủ ca trễ SLA (`CMP-Q1-CRIT-SLA`), ca đang xác minh (`CMP-Q1-INV-003`), ca chờ xử lý (`CMP-Q1-OPEN-001`, `CMP-Q1-WAR-ONLINE-01`, `CMP-CUS-RET-002`) và ca đã giải quyết (`CMP-Q1-DONE-002`).
