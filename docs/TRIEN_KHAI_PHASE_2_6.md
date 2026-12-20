# Triển khai và kiểm tra Phase 2–6

## Trước khi phát hành

1. Sử dụng Node.js 22 trở lên. Chạy backend trên MongoDB replica set hoặc cụm hỗ trợ transaction để các thay đổi đơn hàng, serial, tồn kho và tài chính được ghi cùng nhau. MongoDB standalone chỉ có khóa trong tiến trình, kiểm tra phiên bản và các thao tác hoàn tác riêng lẻ. Cấu hình này không bảo đảm hoàn tác toàn bộ khi tiến trình dừng giữa chừng.
2. Kiểm tra dữ liệu cũ có trùng `skus.sku` giữa các sản phẩm hoặc `refreshTokenHash` giữa các phiên hay không. Trong thư mục `code/server`, xác nhận `MONGODB_URI` trỏ đúng môi trường rồi chạy `npm run db:indexes`. Lệnh tạo các index trong schema, giữ lại index cũ và có thể chạy lại. Nếu gặp lỗi trùng khóa, đối chiếu các bản ghi liên quan trước khi chạy lại. Production tắt `autoIndex`.
3. Đặt `CLIENT_URL` theo tên miền frontend. Cấu hình `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_URL` của cùng môi trường. Đặt `VNPAY_RETURN_URL` về đường dẫn `/api/v1/orders/vnpay-return` trên API công khai. Đăng ký riêng URL IPN trỏ tới `/api/v1/orders/vnpay-ipn` trên cùng API.
4. Triển khai backend và frontend cùng phiên bản. Với đơn VNPay của khách vãng lai, frontend chuyển `paymentToken` do checkout trả về trong body của `POST /api/v1/orders/:id/vnpay-url`. Với khách đăng nhập, API kiểm tra chủ đơn. Frontend mặc định dùng `/api/v1` trên production qua rewrite của Vercel. Kiểm tra đích trong `code/client/vercel.json` nếu thay đổi máy chủ.
5. Xác nhận tài khoản Cloudinary trước khi thử gỡ ảnh. Luồng dọn ảnh chỉ xử lý public ID trong thư mục `mern-tech-ecommerce/products` của tài khoản đã cấu hình.

## Kiểm tra tại máy phát triển

Chạy từ thư mục gốc với các gói phụ thuộc đã cài đặt.

```powershell
npm.cmd --prefix code/server run lint
npm.cmd --prefix code/server test
npm.cmd --prefix code/client run lint
npm.cmd --prefix code/client test
npm.cmd --prefix code/client run build
npm.cmd --prefix code/client run check:bundle
```

`check:bundle` cộng dung lượng các tệp JavaScript được nhập tĩnh từ `index.html` trong manifest của Vite. Mỗi tệp chỉ được tính một lần. Ngưỡng là 500.000 byte trước nén và không bao gồm CSS, ảnh hay các trang tải theo yêu cầu.

## Nghiệm thu trên môi trường thử nghiệm

- Đăng nhập, tải lại trang và kiểm tra số yêu cầu refresh. Đổi tài khoản khi có cập nhật giỏ hàng đang chờ và xác nhận giỏ của tài khoản mới giữ đúng dữ liệu.
- Thanh toán VNPay với hai đơn thử. Một đơn quay về trang thành công, đơn còn lại đóng tab trước khi quay về. Đối chiếu trạng thái thanh toán, số bút toán, mã ưu đãi, giỏ hàng và loại giao nhận.
- Dùng ảnh thử riêng để kiểm tra tải lên và gỡ ảnh trên Cloudinary. Sửa sản phẩm, tải lại và đối chiếu ID biến thể, giá bán, giá vốn cùng serial liên kết.
- Thử mở ca POS với quản trị viên, đổi chi nhánh, quét hai serial cùng SKU, thanh toán và đóng hóa đơn K80. Đối chiếu tiền mặt khi khớp 900.000 đồng.
- Kiểm tra điều phối đơn giao hàng, nhận và giao lại đơn thất bại bằng tài khoản giao hàng của đúng chi nhánh. Đối chiếu thu hộ và khoản tất toán trên sổ chi nhánh và HQ.
