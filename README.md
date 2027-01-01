# Sổ Quầy

Phần mềm bán hàng cho quán nước, chạy trên Google Apps Script. Dữ liệu nằm trong một Google Sheet ở Google Drive của tài khoản cài app.

## Cài đặt, tự cập nhật từ GitHub

Làm một lần. Sau đó mỗi khi code trên nhánh mặc định của repo thay đổi, GitHub tự kiểm thử, đẩy code sang Apps Script và cập nhật web app. Link app giữ nguyên, dữ liệu trong Google Sheet không bị đụng tới.

Các bước 1, 2, 3 và 5 đều dùng **tài khoản Google sẽ chứa dữ liệu**. Nên dùng tài khoản riêng cho app, không dùng tài khoản cá nhân.

1. **Bật API.** Mở <https://script.google.com/home/usersettings>, bật *Google Apps Script API*.
2. **Tạo dự án.** Mở <https://script.google.com>, bấm **Dự án mới**, đặt tên `Sổ Quầy`, không cần dán gì. Vào **Cài đặt dự án** (hình bánh răng), chép **ID tập lệnh**.
3. **Lấy thông tin đăng nhập.** Làm trên máy tính:
   - Cài Node.js bản LTS từ <https://nodejs.org>.
   - Mở Command Prompt (máy Mac: Terminal), chạy `npx @google/clasp@3.4.1 login`. Trình duyệt mở ra, chọn đúng tài khoản, đánh dấu **tất cả** các quyền rồi đồng ý.
   - Mở file vừa tạo bằng lệnh `notepad %USERPROFILE%\.clasprc.json` (máy Mac: `open -e ~/.clasprc.json`).
4. **Lưu vào GitHub.** Trong repo, vào **Settings > Secrets and variables > Actions > New repository secret**, thêm hai mục:
   - `SCRIPT_ID`: ID tập lệnh ở bước 2.
   - `CLASPRC_JSON`: toàn bộ nội dung file ở bước 3.

   Rồi vào tab **Actions > Cập nhật app > Run workflow**. Dấu tích xanh là code đã sang Apps Script.
5. **Tạo dữ liệu.** Tải lại trang dự án Apps Script, mở `Code.gs`, chọn hàm **caiDat**, bấm **Chạy** và cấp quyền. Google sẽ báo app chưa được xác minh vì đây là app tự viết: chọn *Nâng cao*, rồi *Đi tới Sổ Quầy*. Xem **Nhật ký thực thi** để lấy mật khẩu `admin`.
6. **Mở app.** Vào **Triển khai > Quản lý các tùy chọn triển khai**, mở link Ứng dụng web và đăng nhập.
7. Bấm hình tròn góc phải trên để đổi mật khẩu. Vào **Dữ liệu nguồn > Cấu hình chung** nhập tên quán, địa chỉ, điện thoại, wifi, tài khoản nhận chuyển khoản (để in mã QR lên bill) và tạo tài khoản cho nhân viên. Khổ giấy, khổ tem và máy in chọn ở **Dữ liệu nguồn > Máy in**. Vào **Dữ liệu nguồn > Sản phẩm > Nhập từ Excel** để dán thực đơn.

File `.clasprc.json` mở được các dự án Apps Script của tài khoản đó, nên đừng gửi cho ai hay đưa vào repo. Lưu vào GitHub xong thì xóa file trên máy. Muốn thu hồi, vào <https://myaccount.google.com/connections> và gỡ *clasp*.

### Khi dùng hằng ngày

- **Đừng sửa code trong trình soạn thảo Apps Script.** Lần cập nhật sau sẽ ghi đè.
- Máy đang mở app phải tải lại trang mới thấy bản mới.
- Cập nhật bị lỗi thì app vẫn chạy bản cũ. Lý do ghi ở tab **Actions**.
- Muốn quay lại bản cũ ngay: Apps Script > **Triển khai > Quản lý các tùy chọn triển khai > Sửa**, chọn phiên bản trước.
- Apps Script chỉ giữ 200 phiên bản mỗi dự án. Gần đầy thì GitHub nhắc, khi đó vào **Lịch sử dự án** xóa bớt bản cũ.
- Dự án có mấy bản triển khai thì cập nhật hết, mở link nào cũng thấy bản mới. Chỉ muốn cập nhật một bản thì thêm secret `DEPLOYMENT_ID` là mã của bản đó.

Quên mật khẩu quản lý: chạy hàm **datLaiMatKhau** trong trình soạn thảo, mật khẩu mới hiện ở Nhật ký thực thi.

### Cài bằng tay, không dùng GitHub

Tạo dự án mới, dán [`dist/Code.gs`](dist/Code.gs) vào file code có sẵn và [`dist/Index.html`](dist/Index.html) vào file HTML tên `Index`. Trong **Cài đặt dự án**, bật *Hiển thị tệp kê khai "appsscript.json"* rồi dán [`dist/appsscript.json`](dist/appsscript.json). Chạy **caiDat** như bước 5, rồi **Triển khai > Tùy chọn triển khai mới > Ứng dụng web**, *Thực thi dưới tên*: Tôi, *Người có quyền truy cập*: Bất kỳ ai. Sau này vẫn nối vào GitHub được: dùng ID tập lệnh của chính dự án này, link app không đổi.

## Quy tắc của quán

- **Trả bàn:** còn hóa đơn chưa thanh toán thì không trả được. Còn món chưa lên thì app hỏi lại.
- **Chuyển bàn:** chỉ sang bàn trống.
- **Gộp bàn:** chỉ sang bàn đang có khách. Hai bàn cùng chưa thanh toán thì nhập thành một hóa đơn. Có bàn đã thanh toán thì các hóa đơn được giữ riêng.
- **Chuyển món:** chỉ sang bàn đang có khách và chưa thanh toán.
- **Bàn đã thanh toán:** bấm vào chỉ hiện "Hóa đơn đã được thanh toán", không in lại bill. Cần in lại thì quản lý vào **Báo cáo > Danh sách hóa đơn chi tiết**.
- **Pha chế:** lưu đơn, báo sang mục Chờ phục vụ trên mọi máy và in phiếu. Lần sau chỉ in phần gọi thêm hoặc hủy bớt.
- **In bill:** thu tiền và in hóa đơn cùng lúc, không hỏi lại. Phải bấm **Pha chế** hết món rồi mới in bill được. Không nhập tiền khách đưa thì coi như khách đưa đủ. Khách chuyển khoản thì chọn **Chuyển khoản** trước khi in; chọn sai thì quản lý sửa ở **Danh sách hóa đơn chi tiết**.
- **Mã QR trên bill:** có sẵn số tiền và số hóa đơn, theo chuẩn VietQR, vẽ ngay trong app. Chưa nhập tài khoản ở **Cấu hình chung** thì bill không in phần này.
- **Giấy cuộn:** mỗi tờ là một trang dài đúng bằng nội dung. In qua trình duyệt mà muốn tự cắt giấy thì bật phần cắt giấy (Auto cut) trong cài đặt máy in trên máy tính.
- **Nút máy in cạnh từng món:** in tem dán ly, mỗi ly một tem. Trang **Máy in** chọn được nhóm món nào cần tem và bật tự in tem khi bấm Pha chế.
- **Topping và tùy chọn:** không cộng tiền.
- **Nhân viên** chỉ vào được Trang chủ, không bớt món đã lên và không hủy hóa đơn đã báo pha chế. Các trang còn lại dành cho quản lý.
- **Thực lĩnh** = giờ làm × lương mỗi giờ − (tạm ứng − đã trả).

## In thẳng ra máy in

Bấm In bill, Pha chế hay In tem ở máy nào, kể cả điện thoại, thì máy in ở quầy in ra luôn, không hiện cửa sổ in.

1. Cài driver máy in vào máy tính Windows ở quầy như bình thường.
2. Mở app trên máy tính đó, vào **Dữ liệu nguồn > Máy in**, bấm **Tải phần mềm in** rồi mở file vừa tải. Đợi chữ **XONG**. File chỉ dùng được 1 lần trong 60 phút.
3. Chọn máy in cho Hóa đơn, Phiếu pha chế, Tem dán ly rồi bấm **In thử**.

- Máy tính phải bật và có mạng. Phần mềm tự chạy cùng Windows, có biểu tượng cạnh đồng hồ.
- Bill và phiếu pha chế được gửi thẳng lệnh ESC/POS nên tự cắt giấy. Tem đi qua driver, nên khổ tem trong driver cũng phải đặt đúng. In ra chữ lạ hoặc không ra giấy thì đổi **Kiểu in**.
- Chưa in được (tắt máy, hết giấy, kẹt giấy) thì app hiện lý do và nút **In lại**. Lệnh đã báo hỏng không tự in ra về sau.
- Loại phiếu nào chưa chọn máy in thì vẫn in qua cửa sổ in của trình duyệt.

## Cho người sửa code

- `src/server`: phần máy chủ. `src/ui`: giao diện. `dist`: bản đã gộp để dán vào Apps Script, không sửa trực tiếp.
- `node dev/build.js`: gộp `src` thành `dist`.
- `npm test`: kiểm thử phần máy chủ trên bộ giả lập Apps Script và phần đẩy code.
- `dev/trien-khai.js`: đẩy lên Apps Script, GitHub Actions chạy theo `.github/workflows/trien-khai.yml`. Từ chối ghi đè dự án đang chứa code khác.
- `may-in/PhanMemIn.cs`: phần mềm in trên Windows, bộ cài biên dịch nó ngay trên máy của quán nên chỉ dùng cú pháp C# 5. Sửa thì tăng `BAN`, app sẽ nhắc cài lại. `.github/workflows/thu-phan-mem-in.yml` cài và in thử trên Windows thật (`dev/thu-phan-mem-in.js`), so ảnh tờ in giữa Chrome, Edge, Safari (`dev/thu-ve-anh.js`).
- `node dev/may-chu.js`: chạy thử tại <http://localhost:8787>, dữ liệu chỉ nằm trong bộ nhớ.
- Hàm máy chủ mới phải có tên kết thúc bằng `_`, nếu không ai mở link cũng gọi được hàm đó.
- Thêm cột vào `LUOC_DO_` thì chỉ thêm ở cuối bảng, vì app đọc Sheet theo thứ tự cột và Sheet đang dùng không tự đổi theo. Thêm bảng mới thì phải chạy lại `caiDat`.
- Thêm quyền vào `src/appsscript.json` thì sau khi cập nhật phải chạy lại một hàm trong trình soạn thảo để cấp quyền, nếu không app sẽ báo lỗi.
