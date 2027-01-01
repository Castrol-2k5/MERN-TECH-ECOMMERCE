# MỤC 3: BÁO CÁO KẾT QUẢ KIỂM THỬ, ĐỘ PHỦ MÃ NGUỒN & HIỆU NĂNG
> **Phục vụ tiêu chí Rubric:** TC2.5 (Mức 5 – Xuất sắc), TC2.4 (Chất lượng mã nguồn) & TC2.6 (CI/CD)  
> **Ngày ghi nhận số liệu thực tế:** 25/12/2026 (Đồng bộ Chương 6, Phụ lục F & mã nguồn hiện tại)

---

## 1. Tổng hợp kết quả 5 tầng kiểm thử

| Tầng kiểm thử | Công cụ | Phạm vi thực thi | Kết quả chạy thực tế | Đánh giá Rubric (TC2.5 Mức 5) |
| :--- | :--- | :--- | :--- | :--- |
| **1. Backend Unit & Integration/API** | Jest + Supertest + `mongodb-memory-server` | 5 Unit suites + 41 Integration suites | **46/46 suites PASS — 328/328 tests PASS (100%)** | ✅ Đạt (100% pass ở lần chạy cuối) |
| **2. Frontend Unit & Component** | Vitest + React Testing Library + `node --test` | 6 files Vitest (19 cases) + 3 files Node test (9 cases: `auth-cart`, `storefront-pos`, `variants`) | **9/9 files PASS — 28/28 tests PASS (100%)** | ✅ Đạt |
| **3. End-to-End (E2E UI)** | Playwright (Chromium) + `startDemo.js` + Vite | 5 spec files (`auth-rbac`, `warranty-lookup`, `storefront-checkout`, `pos-flow`, `operations-workflows` — phủ đủ 6 Sơ đồ Chương 4) | **12/12 tests PASS (100%)** trong 28,3s | ✅ Đạt |
| **4. Performance & Static Analysis** | Autocannon + k6 + ESLint + Vite Build + `npm audit` + Gitleaks | 4 API endpoints trọng tâm (20 connections, 5s/endpoint); strict ESLint Server & Client | **4/4 endpoints PASS**, avg **1,72–51,79 ms** (< 200 ms), **0 lỗi lint**; Vite build **932ms** | ✅ Đạt KPI NFR (`T_avg < 200ms`) |
| **5. Kiểm thử Thủ công (Manual OAT / UI)** | Chrome DevTools, Print Preview K80, VNPay Sandbox, HID Simulator | 13 ca thủ công (`MAN-01` → `MAN-13`) kèm ảnh minh chứng `man01.png`–`man12.png`, `man14.png` | **13/13 ca PASS (100%)** | ✅ Đạt |
| **TỔNG HỢP TOÀN DỰ ÁN** | **5 tầng kiểm thử** | **385 test cases** (328 Jest + 19 Vitest + 9 Node + 12 Playwright + 4 Autocannon + 13 Manual) | **372/385 tự động (96,62%) — 100% PASS** | ✅ Vượt chuẩn Mức 5 (≥ 70%) |

---

## 2. Báo cáo Độ phủ mã nguồn (Code Coverage)

### 2.1. Backend (`code/server`) — Jest Coverage Report
Chạy lệnh `npm run test:coverage` (`jest --coverage --runInBand --detectOpenHandles --forceExit`):

| Chỉ số Coverage | Kết quả thực tế | Ngưỡng Rubric Mức 5 | Kết luận |
| :--- | :---: | :---: | :---: |
| **Statements** | **80,79%** *(3025/3744)* | ≥ 70% | ✅ Vượt ngưỡng (+10,79%) |
| **Lines** | **81,79%** *(2871/3510)* | ≥ 70% | ✅ Vượt ngưỡng (+11,79%) |
| **Functions** | **88,17%** *(492/558)* | — | ✅ Rất tốt |
| **Branches** | **61,48%** *(2045/3326)* | — | ✅ Đạt |

*Báo cáo HTML chi tiết được lưu tại `code/server/coverage/lcov-report/index.html` và tự động tải lên Artifact `backend-coverage-report` trên GitHub Actions.*

### 2.2. Frontend (`code/client`) — Vitest v8 Coverage Report
Chạy lệnh `npm run test:coverage` trên các mô-đun logic & phân quyền cốt lõi được cấu hình trong `vitest.config.js`:

| File / Mô-đun | % Statements | % Branches | % Functions | % Lines |
| :--- | :---: | :---: | :---: | :---: |
| `RoleProtectedRoute.jsx` | 100% | 92,30% | 100% | 100% |
| `geoHelper.js` | 100% | 100% | 100% | 100% |
| `selectedBranch.js` | 100% | 87,50% | 100% | 100% |
| `cartSlice.js` | 89,47% | 61,90% | 80,95% | 91,30% |
| `compareSlice.js` | 80,00% | 58,33% | 75,00% | 86,66% |
| `posCartSlice.js` | 28,26% | 19,02% | 28,78% | 28,51% |

---

## 3. Kết quả Kiểm thử Hiệu năng (Autocannon & k6)
Số liệu trích xuất trực tiếp từ `code/server/coverage/perf-report.json` (cấu hình: 20 concurrent connections, 5 giây/endpoint, ngưỡng KPI `avgLatencyMs <= 200ms`):

| Endpoint | Mô tả | Requests/sec | Avg Latency | p97.5 Latency | Lỗi / Non-2xx | Kết luận |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `GET /api/v1/health` | Health Check hệ thống | 8.914,8 | **1,72 ms** | 4 ms | 0 / 0 | ✅ PASS |
| `GET /api/v1/products?limit=12` | Danh sách Sản phẩm | 383,8 | **51,79 ms** | 70 ms | 0 / 0 | ✅ PASS |
| `GET /api/v1/categories` | Danh mục & Dynamic Schema | 1.244,0 | **15,57 ms** | 22 ms | 0 / 0 | ✅ PASS |
| `GET /api/v1/branches` | Danh sách Chi nhánh | 940,4 | **20,79 ms** | 26 ms | 0 / 0 | ✅ PASS |

*Ngoài ra, dự án có sẵn kịch bản **k6 2 scenarios** tại `code/server/tests/performance/k6-load-test.js` dành cho môi trường Staging/Demo: `browse_storefront` (20 VUs duyệt sản phẩm, lọc, xem chi tiết & tra cứu Serial thật ngẫu nhiên, ngưỡng `p(95) < 200ms`) và `flash_sale_checkout` (10 VUs bắn đồng thời 20 đơn `POST /orders/b2c/checkout`, đảm bảo 0 lỗi `5xx` và Zero Overselling).*

---

## 4. Lệnh tái lập kiểm thử (Reproducibility)

```bash
# 1. Backend: Lint, Jest + Coverage & Autocannon Benchmark
cd code/server
npm run lint
npm run test:coverage
npm run test:perf

# 2. Frontend: Node test, Vitest + Coverage, Build & Playwright E2E
cd code/client
npm test
npm run test:coverage
npm run build
npm run test:e2e

# 3. k6 Load Test qua Docker (khi Backend đang chạy ở port 5000 trên Local/Staging)
docker run --rm -i grafana/k6 run - < code/server/tests/performance/k6-load-test.js
```
