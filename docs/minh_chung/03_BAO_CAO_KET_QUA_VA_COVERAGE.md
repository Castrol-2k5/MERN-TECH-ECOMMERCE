# MỤC 3: BÁO CÁO KẾT QUẢ KIỂM THỬ, ĐỘ PHỦ MÃ NGUỒN & HIỆU NĂNG
> **Phục vụ tiêu chí Rubric:** TC2.5 (Mức 5 – Xuất sắc), TC2.4 (Chất lượng mã nguồn) & TC2.6 (CI/CD)  
> **Ngày ghi nhận số liệu thực tế:** 18/12/2026

---

## 1. Tổng hợp kết quả 5 tầng kiểm thử tự động

| Tầng kiểm thử | Công cụ | Phạm vi thực thi | Kết quả chạy thực tế | Đánh giá Rubric (TC2.5 Mức 5) |
| :--- | :--- | :--- | :--- | :--- |
| **1. Backend Unit & Integration/API** | Jest + Supertest + `mongodb-memory-server` | 5 Unit suites + 40 Integration suites | **45/45 suites PASS — 313/313 tests PASS (100%)** | ✅ Đạt (100% pass ở lần chạy cuối) |
| **2. Frontend Unit & Component** | Vitest + React Testing Library + jsdom | 6 test suites (`geoHelper`, `selectedBranch`, `cartSlice`, `posCartSlice`, `compareSlice`, `RoleProtectedRoute`) | **6/6 files PASS — 19/19 tests PASS (100%)** | ✅ Đạt |
| **3. End-to-End (E2E UI)** | Playwright (Chromium) + `startDemo.js` + Vite | 5 spec files (`auth-rbac`, `warranty-lookup`, `storefront-checkout`, `pos-flow`, `operations-workflows` — phủ đủ 6 Sơ đồ Chương 4) | **12/12 tests PASS (100%)** trong 28,3s | ✅ Đạt |
| **4. Performance / Load Test** | Autocannon + kịch bản k6 | 4 API endpoints trọng tâm (20 connections, 5s/endpoint) | **4/4 endpoints PASS**, avg **1,72–51,79 ms** (< 200 ms), **0 errors** | ✅ Đạt KPI NFR (`T_avg < 200ms`) |
| **5. Static Analysis & Security** | ESLint + `npm audit` + Gitleaks (CI) | `code/server` & `code/client` | Server ESLint: **0 errors** (19 warnings); Client Vite build: **1,33s** | ✅ Đạt (có ghi nhận defect lint client ở Mục 4) |

---

## 2. Báo cáo Độ phủ mã nguồn (Code Coverage)

### 2.1. Backend (`code/server`) — Jest Coverage Report
Chạy lệnh `npx cross-env NODE_OPTIONS=--experimental-vm-modules jest --coverage --runInBand --forceExit`:

| Chỉ số Coverage | Kết quả thực tế | Ngưỡng Rubric Mức 5 | Kết luận |
| :--- | :---: | :---: | :---: |
| **Statements** | **79,05%** | ≥ 70% | ✅ Vượt ngưỡng (+9,05%) |
| **Lines** | **79,55%** | ≥ 70% | ✅ Vượt ngưỡng (+9,55%) |
| **Functions** | **86,26%** | — | ✅ Tốt |
| **Branches** | **58,36%** | — | ✅ Đạt |

*Báo cáo HTML chi tiết được lưu tại `code/server/coverage/lcov-report/index.html` và tự động tải lên Artifact `backend-coverage-and-perf` trên GitHub Actions.*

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

## 3. Kết quả Kiểm thử Hiệu năng (Autocannon Benchmark)
Số liệu trích xuất trực tiếp từ `code/server/coverage/perf-report.json` (cấu hình: 20 concurrent connections, 5 giây/endpoint, ngưỡng KPI `avgLatencyMs <= 200ms`):

| Endpoint | Mô tả | Requests/sec | Avg Latency | p97.5 Latency | Lỗi / Non-2xx | Kết luận |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `GET /api/v1/health` | Health Check hệ thống | 8.914,8 | **1,72 ms** | 4 ms | 0 / 0 | ✅ PASS |
| `GET /api/v1/products?limit=12` | Danh sách Sản phẩm | 383,8 | **51,79 ms** | 70 ms | 0 / 0 | ✅ PASS |
| `GET /api/v1/categories` | Danh mục & Dynamic Schema | 1.244,0 | **15,57 ms** | 22 ms | 0 / 0 | ✅ PASS |
| `GET /api/v1/branches` | Danh sách Chi nhánh | 940,4 | **20,79 ms** | 26 ms | 0 / 0 | ✅ PASS |

*Ngoài ra, dự án có sẵn kịch bản k6 chuẩn tại `code/server/tests/performance/k6-load-test.js` (chạy được qua Docker `grafana/k6` hoặc `setup-k6-action`).*

---

## 4. Lệnh tái lập kiểm thử (Reproducibility)

```bash
# 1. Backend: Lint, Jest + Coverage & Autocannon Benchmark
cd code/server
npm run lint
npm run test:coverage
npm run test:perf

# 2. Frontend: Vitest + Coverage, Build & Playwright E2E
cd code/client
npm run test:coverage
npm run build
npm run test:e2e

# 3. k6 Load Test qua Docker (khi Backend đang chạy ở port 5000)
docker run --rm -i grafana/k6 run - < code/server/tests/performance/k6-load-test.js
```
