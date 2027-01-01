/**
 * Sổ Quầy: phần mềm bán hàng cho quán nước, chạy trên Google Apps Script,
 * dữ liệu nằm trong một Google Sheet.
 *
 * QUAN TRỌNG: mọi hàm toàn cục KHÔNG kết thúc bằng "_" đều gọi được từ trình duyệt
 * qua google.script.run, kể cả người chưa đăng nhập. Chỉ để công khai đúng 5 hàm:
 * doGet, doPost, api, caiDat, datLaiMatKhau. Hàm mới phải có "_" ở cuối tên.
 */
var TEN_APP = 'Sổ Quầy';
var MUI_GIO = 'Asia/Ho_Chi_Minh';
// Đổi thành true nếu muốn nhúng app vào trang khác bằng iframe (ví dụ tên miền riêng).
var CHO_NHUNG_IFRAME = false;

function doGet(e) {
  if (e && e.parameter && e.parameter.caidat) {
    PROPS_ = null;
    return ContentService.createTextOutput(boCai_(String(e.parameter.caidat))).setMimeType(ContentService.MimeType.TEXT);
  }
  var ra = HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(TEN_APP)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
  if (CHO_NHUNG_IFRAME) ra.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  return ra;
}

/** Cửa duy nhất cho trình duyệt. Nhận và trả chuỗi JSON. */
function api(chuoi) {
  BANG_ = {};
  PROPS_ = null;
  try {
    var yc = JSON.parse(chuoi);
    var lenh = Object.prototype.hasOwnProperty.call(API_, yc.fn) ? API_[yc.fn] : null;
    if (!lenh) throw loi_('Không có chức năng này.');
    if (!prop_('DB_ID')) throw loi_('App chưa được cài đặt. Mở trình soạn thảo Apps Script và chạy hàm caiDat.', 'CHUA_CAI');
    var nguoi = lenh.mo ? null : nguoiDung_(yc.token);
    if (lenh.quanLy && nguoi.vaiTro !== 'quanly') throw loi_('Chức năng này chỉ dành cho quản lý.');
    var chay = function () { return lenh.chay(yc.args || {}, nguoi); };
    return JSON.stringify({ ok: true, data: lenh.ghi ? coKhoa_(chay) : chay() });
  } catch (e) {
    if (!e.cuaApp) console.error(e && e.stack || e);
    return JSON.stringify({ ok: false, code: e.code || '', error: e.cuaApp ? e.message : 'Có lỗi khi xử lý: ' + e.message });
  }
}

/** quanLy: chỉ quản lý được gọi. ghi: có ghi dữ liệu nên phải chờ khóa. mo: không cần đăng nhập. */
var API_ = {
  dangNhap:      { mo: 1, chay: function (a) { return dangNhap_(a); } },
  khoiDong:      { chay: function (a, u) { return khoiDong_(u); } },
  anhMon:        { chay: function () { return anhMon_(); } },
  dongBo:        { chay: function (a) { return dongBo_(a); } },
  doiMatKhau:    { ghi: 1, chay: function (a, u) { return doiMatKhau_(a, u); } },

  luuDon:        { ghi: 1, chay: function (a, u) { return luuDon_(a, u); } },
  lenMon:        { ghi: 1, chay: function (a, u) { return lenMon_(a, u); } },
  huyDon:        { ghi: 1, chay: function (a, u) { return huyDon_(a, u); } },
  chuyenMon:     { ghi: 1, chay: function (a) { return chuyenMon_(a); } },
  traBan:        { ghi: 1, chay: function (a, u) { return traBan_(a, u); } },
  chuyenBan:     { ghi: 1, chay: function (a, u) { return chuyenBan_(a, u); } },
  gopBan:        { ghi: 1, chay: function (a, u) { return gopBan_(a, u); } },

  hoaDon:        { quanLy: 1, chay: function (a) { return hoaDon_(a); } },
  suaHoaDon:     { quanLy: 1, ghi: 1, chay: function (a, u) { return suaHoaDon_(a, u); } },
  xoaHoaDon:     { quanLy: 1, ghi: 1, chay: function (a, u) { return xoaHoaDon_(a, u); } },
  baoCao:        { quanLy: 1, chay: function (a) { return baoCao_(a); } },

  luuSanPham:    { quanLy: 1, ghi: 1, chay: function (a) { return luuSanPham_(a); } },
  xoaSanPham:    { quanLy: 1, ghi: 1, chay: function (a, u) { return xoaSanPham_(a, u); } },
  nhapSanPham:   { quanLy: 1, ghi: 1, chay: function (a) { return nhapSanPham_(a); } },
  luuBan:        { quanLy: 1, ghi: 1, chay: function (a) { return luuBan_(a); } },
  xoaBan:        { quanLy: 1, ghi: 1, chay: function (a) { return xoaBan_(a); } },
  luuDanhMuc:    { quanLy: 1, ghi: 1, chay: function (a) { return luuDanhMuc_(a); } },
  xoaDanhMuc:    { quanLy: 1, ghi: 1, chay: function (a) { return xoaDanhMuc_(a); } },
  luuCauHinh:    { quanLy: 1, ghi: 1, chay: function (a) { return luuCauHinh_(a); } },

  guiIn:         { chay: function (a) { return guiIn_(a); } },
  xemIn:         { chay: function (a) { return xemIn_(a); } },
  mayIn:         { quanLy: 1, chay: function () { return mayIn_(); } },
  taoBoCai:      { quanLy: 1, chay: function () { return taoBoCai_(); } },
  goMay:         { quanLy: 1, ghi: 1, chay: function (a) { return goMay_(a); } },

  bangLuong:     { quanLy: 1, chay: function (a) { return bangLuong_(a); } },
  luuNhanVien:   { quanLy: 1, ghi: 1, chay: function (a) { return luuNhanVien_(a); } },
  luuGioCong:    { quanLy: 1, ghi: 1, chay: function (a) { return luuGioCong_(a); } },
  luuLuongGio:   { quanLy: 1, ghi: 1, chay: function (a) { return luuLuongGio_(a); } },
  tamUng:        { quanLy: 1, chay: function (a) { return tamUng_(a); } },
  luuTamUng:     { quanLy: 1, ghi: 1, chay: function (a) { return luuTamUng_(a); } },
  xoaTamUng:     { quanLy: 1, ghi: 1, chay: function (a, u) { return xoaTamUng_(a, u); } },

  taiKhoan:      { quanLy: 1, chay: function () { return taiKhoan_(); } },
  luuTaiKhoan:   { quanLy: 1, ghi: 1, chay: function (a, u) { return luuTaiKhoan_(a, u); } }
};

// ---------- tiện ích chung ----------
function loi_(thongBao, code) {
  var e = new Error(thongBao);
  e.cuaApp = true;
  e.code = code || '';
  return e;
}
/** nhe: việc không đụng tới Sheet nên không phải đợi Sheet ghi xong. */
function coKhoa_(viec, nhe) {
  var khoa = LockService.getScriptLock();
  if (!khoa.tryLock(20000)) throw loi_('Nhiều máy đang lưu cùng lúc, bạn thử lại sau vài giây.');
  try {
    var kq = viec();
    if (!nhe) SpreadsheetApp.flush(); // ghi xong hẳn rồi mới nhả khóa
    return kq;
  } finally {
    khoa.releaseLock();
  }
}
function bayGio_() { return Utilities.formatDate(new Date(), MUI_GIO, 'yyyy-MM-dd HH:mm:ss'); }
function homNay_() { return bayGio_().slice(0, 10); }
function maMoi_(dau) { return dau + Utilities.getUuid().replace(/-/g, '').slice(0, 10); }
/** Chuỗi an toàn để ghi vào ô: bỏ ký tự điều khiển và dấu "=" ở đầu (tránh bị hiểu là công thức). */
function chu_(v, dai) {
  return String(v === null || v === undefined ? '' : v)
    .replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').replace(/^[\s=]+/, '').trim().slice(0, dai || 200);
}
/** Tên trong danh mục: không có dấu phẩy, vì sản phẩm lưu nhiều tên cách nhau bằng dấu phẩy. */
function tenMuc_(v) { return chu_(v, 60).replace(/\s*,\s*/g, ' '); }
function tien_(v) {
  var n = Math.round(Number(v));
  return isFinite(n) && n > 0 ? Math.min(n, 1e11) : 0;
}
function batBuoc_(v, ten) {
  if (!v) throw loi_('Bạn chưa nhập ' + ten + '.');
  return v;
}
function ngay_(v, ten) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))) throw loi_((ten || 'Ngày') + ' chưa đúng.');
  return String(v);
}
function ngayHoacTrong_(v, ten) { return v ? ngay_(v, ten) : ''; }
function thang_(v) {
  if (!/^\d{4}-\d{2}$/.test(String(v || ''))) throw loi_('Tháng chưa đúng.');
  return String(v);
}
function khoang_(a) {
  var tu = ngay_(a.tu, 'Từ ngày'), den = ngay_(a.den, 'Đến ngày');
  if (tu > den) throw loi_('"Từ ngày" phải trước "Đến ngày".');
  if ((new Date(den) - new Date(tu)) / 864e5 > 366) throw loi_('Mỗi lần xem tối đa 1 năm.');
  return { tu: tu, den: den };
}
function tachDs_(v) {
  return String(v || '').split(',').map(function (s) { return s.trim(); }).filter(String);
}
