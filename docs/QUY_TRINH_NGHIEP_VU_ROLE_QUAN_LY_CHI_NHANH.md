# TÀI LIỆU LUỒNG NGHIỆP VỤ CHI TIẾT — ROLE QUẢN LÝ CHI NHÁNH (`BRANCH_MANAGER`)

**Hệ thống:** TechOne Omnichannel Retail Platform (MERN Stack)  
**Phạm vi:** Toàn bộ các phân hệ vận hành & quản trị của Quản lý Chi nhánh (`BRANCH_MANAGER`)  
**Cập nhật lần cuối:** 09/12/2026

---

## Mục Lục Kiểm Toán Nghiệp Vụ
1. **Chương 1 – Trung Tâm Kho Chi Nhánh 5-in-1 (`/portal/inventory`)** *(Đã kiểm toán, hợp nhất & chuẩn hóa)*
2. **Chương 2 – Phê Duyệt Đặc Quyền (`/portal/manager/approvals`)** *(Đã kiểm toán & chuẩn hóa)*
3. **Chương 3 – Giám Sát Két Tiền & Ca Thu Ngân** *(Chờ kiểm toán)*
4. **Chương 4 – Nhân Sự, KPI Đội Ngũ & Lịch Ca / Chấm Công** *(Chờ kiểm toán)*
5. **Chương 5 – Đơn Hàng Chi Nhánh & Điều Phối Giao Nhận** *(Chờ kiểm toán)*
6. **Chương 6 – Khiếu Nại Khách Hàng & Chăm Sóc SLA** *(Chờ kiểm toán)*
7. **Chương 7 – Chiến Lược Chi Nhánh & Đối Soát Bù Trừ Chuỗi** *(Chờ kiểm toán)*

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
