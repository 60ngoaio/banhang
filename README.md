# Sổ Quầy

Phần mềm bán hàng cho quán nước, chạy trên Google Apps Script. Dữ liệu nằm trong một Google Sheet ở Google Drive của tài khoản cài app.

## Cài đặt

Đăng nhập trình duyệt bằng **tài khoản Google sẽ chứa dữ liệu**, rồi làm lần lượt:

1. Mở <https://script.google.com>, bấm **Dự án mới**, đặt tên `Sổ Quầy`.
2. Xóa hết nội dung file `Code.gs`, dán nội dung [`dist/Code.gs`](dist/Code.gs).
3. Bấm **+** cạnh chữ Tệp, chọn **HTML**, đặt tên đúng là `Index`. Xóa hết nội dung có sẵn, dán [`dist/Index.html`](dist/Index.html).
4. Vào **Cài đặt dự án** (hình bánh răng), bật *Hiển thị tệp kê khai "appsscript.json"*. Quay lại trình chỉnh sửa, mở `appsscript.json`, dán [`dist/appsscript.json`](dist/appsscript.json). Lưu lại.
5. Chọn hàm **caiDat** trên thanh công cụ, bấm **Chạy** và cấp quyền. Google sẽ báo app chưa được xác minh vì đây là app tự viết: chọn *Nâng cao*, rồi *Đi tới Sổ Quầy*.
6. Xem **Nhật ký thực thi**: có tên đăng nhập `admin`, mật khẩu và link file dữ liệu. Chép mật khẩu lại.
7. Bấm **Triển khai > Tùy chọn triển khai mới**, loại **Ứng dụng web**. *Thực thi dưới tên*: Tôi. *Người có quyền truy cập*: Bất kỳ ai. Mở link vừa tạo và đăng nhập.
8. Đổi mật khẩu ở mục **Tài khoản**. Vào **Cấu hình** nhập tên quán, địa chỉ, điện thoại, wifi, khổ giấy và tạo tài khoản cho nhân viên.
9. Vào **Sản phẩm > Nhập từ Excel** để dán thực đơn. Món mẫu có thể xóa.

Cập nhật bản mới: dán lại các file, rồi **Triển khai > Quản lý các tùy chọn triển khai > Sửa > Phiên bản mới**. Làm vậy thì link giữ nguyên.

Quên mật khẩu quản lý: chạy hàm **datLaiMatKhau** trong trình soạn thảo, mật khẩu mới hiện ở Nhật ký thực thi.

## Quy tắc của quán

- **Trả bàn:** còn hóa đơn chưa thanh toán thì không trả được. Còn món chưa lên thì app hỏi lại.
- **Chuyển bàn:** chỉ sang bàn trống.
- **Gộp bàn:** chỉ sang bàn đang có khách. Hai bàn cùng chưa thanh toán thì nhập thành một hóa đơn. Có bàn đã thanh toán thì các hóa đơn được giữ riêng.
- **Chuyển món:** chỉ sang bàn đang có khách và chưa thanh toán.
- **Bàn đã thanh toán:** bấm vào chỉ hiện "Hóa đơn đã được thanh toán".
- **Pha chế:** lưu đơn, báo sang mục Chờ phục vụ trên mọi máy và in phiếu. Lần sau chỉ in phần gọi thêm hoặc hủy bớt.
- **In bill:** chỉ in hóa đơn, không ghi nhận là đã thu. Nút **Thanh toán** mới ghi nhận tiền.
- **Topping và tùy chọn:** không cộng tiền.
- **Nhân viên** chỉ vào được trang bán hàng, không bớt món đã lên và không hủy hóa đơn đã báo pha chế. Các trang còn lại dành cho quản lý.
- **Thực lĩnh** = giờ làm × lương mỗi giờ − (tạm ứng − đã trả).

## In không cần bấm xác nhận

Trên máy tính ở quầy, đặt máy in nhiệt làm máy in mặc định rồi mở Chrome bằng lối tắt có thêm `--kiosk-printing` ở cuối ô Target.

## Cho người sửa code

- `src/server`: phần máy chủ. `src/ui`: giao diện. `dist`: bản đã gộp để dán vào Apps Script, không sửa trực tiếp.
- `node dev/build.js`: gộp `src` thành `dist`.
- `node --test dev/kiem-thu.js`: kiểm thử phần máy chủ trên bộ giả lập Apps Script.
- `node dev/may-chu.js`: chạy thử tại <http://localhost:8787>, dữ liệu chỉ nằm trong bộ nhớ.
- Hàm máy chủ mới phải có tên kết thúc bằng `_`, nếu không ai mở link cũng gọi được hàm đó.
