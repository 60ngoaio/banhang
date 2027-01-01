// File này được tạo bằng "node dev/build.js" từ src/server. Đừng sửa trực tiếp.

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

/** Lớp đọc ghi Google Sheet. Mỗi sheet là một bảng, dòng 1 là tên cột. Kiểu cột: s = chữ, n = số, b = 1/0. */
var COT_DON_ = 'id:s,so:s,ngay:s,taoLuc:s,banId:s,ban:s,khuVuc:s,ghiChu:s,moTa:s,tong:n,giam:n,thanhTien:n,daThu:n,khachDua:n,tienThoi:n,thuLuc:s,dongLuc:s,nguoiTao:s,nguoiThu:s,rev:n,mon:s,hinhThuc:s';
var LUOC_DO_ = {
  CauHinh:  'khoa:s,giaTri:s',
  DanhMuc:  'id:s,loai:s,ten:s,thuTu:n',
  SanPham:  'id:s,ma:s,ten:s,nhom:s,dvt:s,giaVon:n,giaBan:n,tuyChon:s,topping:s,moTa:s,dangBan:b,luotBan:n',
  AnhMon:   'id:s,anh:s',
  Ban:      'id:s,ten:s,khuVuc:s,thuTu:n,hoatDong:b',
  DonMo:    COT_DON_,
  HoaDon:   COT_DON_,
  NhanVien: 'id:s,ten:s,ngaySinh:s,cccd:s,sdt:s,diaChi:s,gioNgay:n,luongGio:n,batDau:s,ketThuc:s,daNghi:b',
  ChamCong: 'id:s,nvId:s,nhanVien:s,ngay:s,gio:n,loai:s,ghiChu:s',
  LuongGio: 'id:s,nvId:s,nhanVien:s,thang:s,luongGio:n',
  TamUng:   'id:s,ngay:s,nvId:s,nhanVien:s,soTien:n,daTra:n,ghiChu:s',
  TaiKhoan: 'id:s,tenDN:s,ten:s,vaiTro:s,muoi:s,bam:s,khoa:b',
  NhatKy:   'luc:s,nguoi:s,viec:s,chiTiet:s'
};
var BANG_ = {};
var PROPS_ = null;
var SS_ = null;

function cot_(ten) {
  return LUOC_DO_[ten].split(',').map(function (c) { var p = c.split(':'); return { ten: p[0], kieu: p[1] }; });
}
/** Thuộc tính script, có nhớ tạm để không tốn hạn mức đọc mỗi lần máy khách hỏi dữ liệu mới. */
function prop_(k) {
  if (!PROPS_) {
    var nho = CacheService.getScriptCache(), s = nho.get('props');
    PROPS_ = s ? JSON.parse(s) : null;
    if (!PROPS_ || !PROPS_.DB_ID) {
      var p = PropertiesService.getScriptProperties();
      PROPS_ = { DB_ID: p.getProperty('DB_ID') || '', KHOA_KY: p.getProperty('KHOA_KY') || '' };
      if (PROPS_.DB_ID) nho.put('props', JSON.stringify(PROPS_), 3600);
    }
  }
  return PROPS_[k];
}
function sheet_(ten) {
  if (!SS_ || SS_.getId() !== prop_('DB_ID')) SS_ = SpreadsheetApp.openById(prop_('DB_ID'));
  var sh = SS_.getSheetByName(ten);
  if (!sh) throw loi_('Thiếu sheet "' + ten + '". Chạy lại hàm caiDat để tạo.');
  return sh;
}
/** Sheet tạo từ bản cũ thiếu tên cột mới thêm ở cuối: ghi bổ sung vào dòng tiêu đề, dữ liệu giữ nguyên. */
function buTieuDe_() {
  ['DonMo', 'HoaDon'].forEach(function (ten) {
    var sh = sheet_(ten), cot = cot_(ten), n = cot.length, co = sh.getRange(1, 1, 1, n).getValues()[0];
    cot.forEach(function (c, i) { if (!co[i]) sh.getRange(1, i + 1).setValues([[c.ten]]).setFontWeight('bold'); });
  });
}
function doiDoc_(v, kieu) {
  if (kieu === 'n') { var n = Number(v); return isFinite(n) ? n : 0; }
  if (kieu === 'b') return v === true || v === 1 || v === '1' || String(v).toUpperCase() === 'TRUE';
  // người dùng sửa tay trong Sheet có thể biến ngày thành kiểu Date
  if (v instanceof Date || Object.prototype.toString.call(v) === '[object Date]') {
    return Utilities.formatDate(v, MUI_GIO, 'yyyy-MM-dd');
  }
  return String(v);
}
function thanhDoiTuong_(cot, dong, soDong) {
  var o = { _r: soDong };
  for (var i = 0; i < cot.length; i++) o[cot[i].ten] = doiDoc_(dong[i], cot[i].kieu);
  return o;
}
function thanhDong_(ten, o) {
  return cot_(ten).map(function (c) {
    var v = o[c.ten];
    if (c.kieu === 'n') return Number(v) || 0;
    if (c.kieu === 'b') return v ? 1 : 0;
    return v === null || v === undefined ? '' : String(v);
  });
}
/** Đọc cả bảng (nhớ trong một lần chạy). Không dùng cho HoaDon vì bảng đó lớn dần. */
function doc_(ten) {
  if (!BANG_[ten]) {
    var sh = sheet_(ten), cuoi = sh.getLastRow(), cot = cot_(ten);
    var v = cuoi > 1 ? sh.getRange(2, 1, cuoi - 1, cot.length).getValues() : [];
    BANG_[ten] = [];
    v.forEach(function (d, i) { if (String(d[0]) !== '') BANG_[ten].push(thanhDoiTuong_(cot, d, i + 2)); });
  }
  return BANG_[ten];
}
function them_(ten, o) { themNhieu_(ten, [o]); return o; }
function themNhieu_(ten, ds) {
  if (!ds.length) return;
  var sh = sheet_(ten), dau = sh.getLastRow() + 1, thieu = dau + ds.length - 1 - sh.getMaxRows();
  if (thieu > 0) sh.insertRowsAfter(sh.getMaxRows(), thieu + 200);
  sh.getRange(dau, 1, ds.length, cot_(ten).length).setValues(ds.map(function (o) { return thanhDong_(ten, o); }));
  ds.forEach(function (o, i) { o._r = dau + i; if (BANG_[ten]) BANG_[ten].push(o); });
}
function sua_(ten, o) {
  sheet_(ten).getRange(o._r, 1, 1, cot_(ten).length).setValues([thanhDong_(ten, o)]);
  return o;
}
function xoa_(ten, o) {
  sheet_(ten).deleteRow(o._r);
  if (BANG_[ten]) {
    BANG_[ten] = BANG_[ten].filter(function (x) { return x !== o; });
    BANG_[ten].forEach(function (x) { if (x._r > o._r) x._r--; });
  }
}
function tim_(ten, id, thongBao) {
  var o = doc_(ten).filter(function (x) { return x.id === id; })[0];
  if (!o && thongBao) throw loi_(thongBao);
  return o;
}
function ghiNhatKy_(nguoi, viec, chiTiet) {
  them_('NhatKy', { luc: bayGio_(), nguoi: nguoi ? nguoi.ten : '', viec: viec, chiTiet: chu_(chiTiet, 500) });
}

/** Đổi dấu phiên bản để các máy khác biết cần tải lại. bv = đơn đang mở, cv = danh mục. */
function danhDau_(k) {
  var v = String(new Date().getTime()) + Math.floor(Math.random() * 1000);
  CacheService.getScriptCache().put(k, v, 21600);
  return v;
}
function dau_(k) { return CacheService.getScriptCache().get(k) || danhDau_(k); }

/** Đăng nhập, phiên làm việc và tài khoản. */
var PHIEN_NGAY_ = 7;

function hex_(mang) {
  return mang.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function bam_(matKhau, muoi) {
  var h = String(matKhau);
  for (var i = 0; i < 300; i++) h = hex_(Utilities.computeHmacSha256Signature(h, muoi, Utilities.Charset.UTF_8));
  return h;
}
function kyTen_(s) { return hex_(Utilities.computeHmacSha256Signature(s, prop_('KHOA_KY'), Utilities.Charset.UTF_8)); }
/** So sánh không lộ vị trí sai qua thời gian chạy. */
function bangNhau_(a, b) {
  if (a.length !== b.length) return false;
  for (var i = 0, r = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function taoPhien_(tk) {
  var than = tk.id + '.' + (new Date().getTime() + PHIEN_NGAY_ * 864e5) + '.' + tk.bam.slice(0, 12);
  return than + '.' + kyTen_(than);
}
function dsTaiKhoan_() {
  var nho = CacheService.getScriptCache(), s = nho.get('tk');
  if (s) return JSON.parse(s);
  var ds = doc_('TaiKhoan');
  nho.put('tk', JSON.stringify(ds), 600);
  return ds;
}
function nguoiDung_(token) {
  var het = loi_('Phiên đăng nhập đã hết, bạn đăng nhập lại nhé.', 'DANG_NHAP');
  var p = String(token || '').split('.');
  if (p.length !== 4 || !bangNhau_(kyTen_(p.slice(0, 3).join('.')), p[3])) throw het;
  if (Number(p[1]) < new Date().getTime()) throw het;
  var tk = dsTaiKhoan_().filter(function (x) { return x.id === p[0]; })[0];
  if (!tk || tk.khoa || tk.bam.slice(0, 12) !== p[2]) throw het;
  return { id: tk.id, ten: tk.ten, tenDN: tk.tenDN, vaiTro: tk.vaiTro };
}
function dangNhap_(a) {
  var ten = chu_(a.tenDN, 40).toLowerCase(), nho = CacheService.getScriptCache(), k = 'sai_' + hex_(Utilities.computeHmacSha256Signature(ten, 'sai', Utilities.Charset.UTF_8)).slice(0, 20);
  var sai = Number(nho.get(k)) || 0;
  if (sai >= 8) throw loi_('Nhập sai quá nhiều lần. Bạn chờ 5 phút rồi thử lại.');
  var tk = doc_('TaiKhoan').filter(function (x) { return x.tenDN.toLowerCase() === ten; })[0];
  var dung = bangNhau_(bam_(a.matKhau || '', tk ? tk.muoi : 'khong-co'), tk ? tk.bam : '');
  if (!dung) {
    nho.put(k, String(sai + 1), 300);
    throw loi_('Tên đăng nhập hoặc mật khẩu chưa đúng.');
  }
  if (tk.khoa) throw loi_('Tài khoản này đang bị khóa. Bạn liên hệ quản lý.');
  nho.remove(k);
  return { token: taoPhien_(tk) };
}
function kiemMatKhau_(mk) {
  if (String(mk || '').length < 6) throw loi_('Mật khẩu cần ít nhất 6 ký tự.');
  return String(mk);
}
function datMatKhau_(tk, mk) {
  tk.muoi = Utilities.getUuid();
  tk.bam = bam_(mk, tk.muoi);
}
function doiMatKhau_(a, u) {
  var tk = tim_('TaiKhoan', u.id, 'Không tìm thấy tài khoản.');
  if (!bangNhau_(bam_(a.cu || '', tk.muoi), tk.bam)) throw loi_('Mật khẩu hiện tại chưa đúng.');
  datMatKhau_(tk, kiemMatKhau_(a.moi));
  sua_('TaiKhoan', tk);
  CacheService.getScriptCache().remove('tk');
  return { token: taoPhien_(tk) };
}
function taiKhoan_() {
  return doc_('TaiKhoan').map(function (x) { return { id: x.id, tenDN: x.tenDN, ten: x.ten, vaiTro: x.vaiTro, khoa: x.khoa }; });
}
function luuTaiKhoan_(a, u) {
  var tenDN = batBuoc_(chu_(a.tenDN, 40).toLowerCase(), 'tên đăng nhập');
  if (!/^[a-z0-9._-]+$/.test(tenDN)) throw loi_('Tên đăng nhập chỉ gồm chữ không dấu, số, dấu chấm, gạch.');
  if (doc_('TaiKhoan').some(function (x) { return x.tenDN.toLowerCase() === tenDN && x.id !== a.id; })) throw loi_('Tên đăng nhập này đã có.');
  var tk = a.id ? tim_('TaiKhoan', a.id, 'Không tìm thấy tài khoản.') : { id: maMoi_('u') };
  tk.tenDN = tenDN;
  tk.ten = batBuoc_(chu_(a.ten, 60), 'tên người dùng');
  tk.vaiTro = a.vaiTro === 'quanly' ? 'quanly' : 'nhanvien';
  tk.khoa = !!a.khoa;
  if (tk.id === u.id && (tk.khoa || tk.vaiTro !== 'quanly')) throw loi_('Bạn không thể tự khóa hoặc tự hạ quyền tài khoản đang dùng.');
  if (!a.id || a.matKhau) datMatKhau_(tk, kiemMatKhau_(a.matKhau));
  if (a.id) sua_('TaiKhoan', tk); else them_('TaiKhoan', tk);
  CacheService.getScriptCache().remove('tk');
  return taiKhoan_();
}

/**
 * Đơn đang mở (sheet DonMo) và các thao tác trên bàn.
 * Một bàn có tối đa MỘT bill chưa thanh toán. Bàn chỉ có nhiều bill sau khi gộp bàn với bill đã thanh toán.
 * Khi trả bàn, bill chuyển từ DonMo sang HoaDon, nên DonMo luôn nhỏ và đọc nhanh.
 *
 * Món trong đơn: { id, sp, ten, dvt, gia, tp:[tên topping], tc, gc, sl, bep, len, luc }
 *   Topping và tùy chọn chỉ để ghi lên phiếu, không cộng tiền.
 *   bep = số lượng đã báo pha chế, len = 1 khi đã lên món.
 *   Món bị bỏ sau khi đã báo pha chế được giữ với sl = 0 cho tới phiếu pha chế kế tiếp, để báo hủy.
 */
function donRa_(o) {
  var r = {};
  cot_('DonMo').forEach(function (c) { r[c.ten] = o[c.ten]; });
  r.mon = monCua_(o);
  r.dong = !!o.dongLuc;
  return r;
}
function monCua_(o) { return o.mon ? (typeof o.mon === 'string' ? JSON.parse(o.mon) : o.mon) : []; }
function datMon_(o, mon) {
  var con = mon.filter(function (m) { return m.sl > 0; });
  o.mon = JSON.stringify(mon);
  if (o.mon.length > 45000) throw loi_('Bill này quá dài, bạn tách bớt sang bill khác.');
  o.moTa = con.map(function (m) { return m.sl + '× ' + m.ten; }).join('; ').slice(0, 1000);
  o.tong = con.reduce(function (s, m) { return s + m.sl * m.gia; }, 0);
  o.giam = Math.min(tien_(o.giam), o.tong);
  o.thanhTien = o.tong - o.giam;
  return con.length;
}
function donTaiBan_(banId) { return doc_('DonMo').filter(function (o) { return o.banId === banId; }); }
function chuaThu_(ds) { return ds.filter(function (o) { return !o.thuLuc; })[0]; }
function soMoi_() {
  var p = PropertiesService.getScriptProperties(), cu = String(p.getProperty('SO_HD') || '').split('|'), nay = homNay_();
  var n = cu[0] === nay ? Number(cu[1]) + 1 : 1;
  p.setProperty('SO_HD', nay + '|' + n);
  return ('00' + n).slice(-Math.max(3, String(n).length));
}
function donMoi_(ban, u) {
  var luc = bayGio_();
  return { id: maMoi_('d'), so: soMoi_(), ngay: luc.slice(0, 10), taoLuc: luc, banId: ban.id, ban: ban.ten, khuVuc: ban.khuVuc,
    ghiChu: '', giam: 0, daThu: 0, khachDua: 0, tienThoi: 0, thuLuc: '', hinhThuc: '', dongLuc: '', nguoiTao: u.ten, nguoiThu: '', rev: 0, mon: '[]' };
}
function datBan_(o, ban) { o.banId = ban.id; o.ban = ban.ten; o.khuVuc = ban.khuVuc; }
function banDung_(id) {
  var b = tim_('Ban', id, 'Không tìm thấy bàn.');
  if (!b.hoatDong) throw loi_('Bàn ' + b.ten + ' đang ngưng dùng.');
  return b;
}
function luu_(o) { o.rev = (o.rev || 0) + 1; return o._r ? sua_('DonMo', o) : them_('DonMo', o); }
function donMo_(id, rev) {
  var o = tim_('DonMo', id, 'Bill này không còn mở, có thể máy khác vừa xử lý.');
  if (rev !== undefined && Number(rev) !== o.rev) throw loi_('Máy khác vừa sửa bill này. Bạn mở lại để xem bản mới nhất.', 'CU');
  return o;
}
function tatCaDon_() { return { bv: dau_('bv'), don: doc_('DonMo').map(donRa_) }; }
function xongDon_() { danhDau_('bv'); return tatCaDon_(); }

/** Tạo món mới theo giá hiện tại trong thực đơn. Giá luôn lấy ở máy chủ, không tin giá từ trình duyệt. */
function monMoi_(x) {
  var sp = tim_('SanPham', x.sp, 'Có món không còn trong thực đơn.');
  if (!sp.dangBan) throw loi_('"' + sp.ten + '" đang ngưng bán.');
  var tc = chu_(x.tc, 60), choPhep = tachDs_(sp.topping);
  if (tc && tachDs_(sp.tuyChon).indexOf(tc) < 0) throw loi_('"' + sp.ten + '" không có lựa chọn "' + tc + '".');
  var tp = (x.tp || []).map(function (ten) {
    var d = doc_('DanhMuc').filter(function (k) { return k.loai === 'topping' && k.ten === ten; })[0];
    if (!d || choPhep.indexOf(ten) < 0) throw loi_('"' + sp.ten + '" không có topping "' + chu_(ten, 60) + '".');
    return d.ten;
  });
  return { id: maMoi_('m'), sp: sp.id, ten: sp.ten, dvt: sp.dvt, gia: sp.giaBan, tp: tp, tc: tc, gc: chu_(x.gc, 120), sl: 0, bep: 0, len: 0, luc: bayGio_().slice(11, 16) };
}
function soLuong_(v) {
  var n = Math.floor(Number(v));
  if (!(n >= 0 && n <= 999)) throw loi_('Số lượng chưa đúng.');
  return n;
}

/**
 * Lưu bill. a = { id?, rev?, banId, ghiChu, giam, mon:[{id?, sp, tc, tp, gc, sl}], baoBep?, thu?: {khachDua, hinhThuc} }
 * Trả về bill, phiếu pha chế (phần mới so với lần báo trước) và trạng thái mọi bàn.
 */
function luuDon_(a, u) {
  var o, cu = [];
  if (a.id) {
    o = donMo_(a.id, a.rev);
    if (o.thuLuc) throw loi_('Hóa đơn đã được thanh toán.', 'CU');
    cu = monCua_(o);
  } else {
    var ban = banDung_(a.banId);
    var dang = donTaiBan_(ban.id);
    if (chuaThu_(dang)) throw loi_('Bàn ' + ban.ten + ' vừa có khách ở máy khác. Bạn mở lại bàn để gọi thêm.', 'CU');
    if (dang.length) throw loi_('Hóa đơn bàn ' + ban.ten + ' đã được thanh toán. Trả bàn rồi mới gọi món mới.', 'CU');
    o = donMoi_(ban, u);
  }
  if (!Array.isArray(a.mon) || a.mon.length > 150) throw loi_('Danh sách món chưa đúng.');
  var daCo = {};
  var mon = a.mon.map(function (x) {
    var m = x.id ? cu.filter(function (k) { return k.id === x.id; })[0] : null, sl = soLuong_(x.sl);
    if (m) {
      if (daCo[m.id]) throw loi_('Danh sách món bị trùng.');
      daCo[m.id] = 1;
      if (m.len && sl > m.sl) throw loi_('"' + m.ten + '" đã lên, bạn thêm thành dòng mới.');
      if (m.len && sl < m.sl && u.vaiTro !== 'quanly') throw loi_('"' + m.ten + '" đã lên, chỉ quản lý được bớt.');
      if (!m.len) m.gc = chu_(x.gc, 120);
    } else {
      m = monMoi_(x);
    }
    m.sl = sl;
    return m;
  });
  cu.forEach(function (m) {
    if (daCo[m.id]) return;
    if (m.len && u.vaiTro !== 'quanly') throw loi_('"' + m.ten + '" đã lên, chỉ quản lý được bớt.');
    m.sl = 0;
    mon.push(m);
  });
  mon = mon.filter(function (m) { return m.sl > 0 || (m.bep > 0 && !m.len); });
  o.ghiChu = chu_(a.ghiChu, 200);
  o.giam = tien_(a.giam);
  var phieu = a.baoBep ? phieuBep_(mon) : [];
  if (a.baoBep) mon = mon.filter(function (m) { return m.sl > 0; });
  if (!datMon_(o, mon)) throw loi_('Bill chưa có món nào. Muốn bỏ hẳn bill, bạn bấm Hủy bill.');
  if (a.thu) {
    if (mon.some(function (m) { return !m.len && m.sl !== m.bep; })) throw loi_('Bạn bấm Pha chế trước nhé.');
    thu_(o, a.thu, u);
  }
  luu_(o);
  return { don: donRa_(o), phieu: phieu, ban: xongDon_() };
}
/** Phần chênh so với lần báo pha chế trước: số dương là làm thêm, số âm là hủy bớt. */
function phieuBep_(mon) {
  var ra = [];
  mon.forEach(function (m) {
    var lech = m.sl - m.bep;
    if (lech && !m.len) ra.push({ sp: m.sp, ten: m.ten, dvt: m.dvt, tc: m.tc, tp: m.tp, gc: m.gc, sl: lech });
    m.bep = m.sl;
  });
  return ra;
}
var CHUYEN_KHOAN_ = 'Chuyển khoản';
/** Ghi số tiền đã thu. Chuyển khoản, hoặc không nhập tiền khách đưa, thì tính là đưa đủ. */
function ghiThu_(o, khachDua, hinhThuc) {
  o.hinhThuc = hinhThuc === CHUYEN_KHOAN_ ? CHUYEN_KHOAN_ : 'Tiền mặt';
  var dua = o.hinhThuc === CHUYEN_KHOAN_ ? 0 : tien_(khachDua);
  if (dua && dua < o.thanhTien) throw loi_('Khách đưa chưa đủ tiền.');
  o.daThu = o.thanhTien;
  o.khachDua = dua || o.thanhTien;
  o.tienThoi = o.khachDua - o.thanhTien;
}
function thu_(o, a, u) {
  ghiThu_(o, a.khachDua, a.hinhThuc);
  o.thuLuc = bayGio_();
  o.nguoiThu = u.ten;
  congLuotBan_(monCua_(o));
}
function congLuotBan_(mon) {
  var them = {};
  mon.forEach(function (m) { them[m.sp] = (them[m.sp] || 0) + m.sl; });
  doc_('SanPham').forEach(function (sp) { if (them[sp.id]) { sp.luotBan += them[sp.id]; sua_('SanPham', sp); } });
}
function lenMon_(a) {
  var o = donMo_(a.id), mon = monCua_(o), m = mon.filter(function (x) { return x.id === a.monId && x.sl > 0; })[0];
  if (!m) throw loi_('Món này không còn trong bill.', 'CU');
  m.len = a.len ? 1 : 0;
  if (m.len) m.bep = m.sl;
  datMon_(o, mon);
  luu_(o);
  return xongDon_();
}
function huyDon_(a, u) {
  var o = donMo_(a.id, a.rev), mon = monCua_(o);
  if (o.thuLuc) throw loi_('Bill đã thanh toán, chỉ xóa được ở trang Hóa đơn.');
  if (u.vaiTro !== 'quanly' && mon.some(function (m) { return m.bep > 0 || m.len; })) throw loi_('Bill đã báo pha chế, chỉ quản lý được hủy.');
  ghiNhatKy_(u, 'Hủy bill', 'HĐ ' + o.so + ' ngày ' + o.ngay + ', bàn ' + o.ban + ', ' + o.thanhTien + 'đ: ' + o.moTa);
  xoa_('DonMo', o);
  return xongDon_();
}
/** Chuyển một món (hoặc một phần số lượng) sang bàn khác. Bàn nhận phải đang có bill chưa thanh toán. */
function chuyenMon_(a) {
  var o = donMo_(a.id, a.rev), sang = banDung_(a.sangId), mon = monCua_(o);
  if (o.thuLuc) throw loi_('Hóa đơn đã được thanh toán.');
  if (sang.id === o.banId) throw loi_('Bạn chọn một bàn khác.');
  var dich = chuaThu_(donTaiBan_(sang.id));
  if (!dich) throw loi_('Chỉ chuyển món được sang bàn đang có khách và chưa thanh toán.');
  var m = mon.filter(function (x) { return x.id === a.monId; })[0], sl = soLuong_(a.sl);
  if (!m || sl < 1 || sl > m.sl) throw loi_('Số lượng chuyển chưa đúng.');
  var phan = JSON.parse(JSON.stringify(m));
  phan.id = maMoi_('m');
  phan.sl = sl;
  phan.bep = Math.min(m.bep, sl);
  m.sl -= sl;
  m.bep -= phan.bep;
  datMon_(dich, monCua_(dich).concat([phan]));
  luu_(dich);
  mon = mon.filter(function (x) { return x.sl > 0 || x.bep > 0; });
  if (datMon_(o, mon)) luu_(o); else xoa_('DonMo', o);
  return xongDon_();
}
/** Trả bàn: còn bill chưa thanh toán thì không cho trả. Còn món chưa lên thì hỏi lại. */
function traBan_(a) {
  var ds = donTaiBan_(a.banId);
  if (!ds.length) throw loi_('Bàn này đang trống.', 'CU');
  var no = chuaThu_(ds);
  if (no) throw loi_('HĐ ' + no.so + ' chưa thanh toán nên chưa trả bàn được.');
  if (!a.chac && ds.some(function (o) { return monCua_(o).some(function (m) { return m.sl > 0 && !m.len; }); })) {
    throw loi_('Bàn còn món chưa lên. Vẫn trả bàn?', 'CHUA_LEN');
  }
  var luc = bayGio_();
  ds.forEach(function (o) { o.dongLuc = luc; });
  themNhieu_('HoaDon', ds.map(function (o) { return Object.assign({}, o); }));
  ds.forEach(function (o) { xoa_('DonMo', o); });
  return xongDon_();
}
/** Chuyển bàn: chỉ sang bàn đang trống, mang theo mọi bill. */
function chuyenBan_(a) {
  var ds = donTaiBan_(a.banId), sang = banDung_(a.sangId);
  if (!ds.length) throw loi_('Bàn này đang trống.', 'CU');
  if (donTaiBan_(sang.id).length) throw loi_('Bàn ' + sang.ten + ' đang có khách. Muốn nhập chung, bạn dùng Gộp bàn.');
  ds.forEach(function (o) { datBan_(o, sang); luu_(o); });
  return xongDon_();
}
/**
 * Gộp bàn: chỉ sang bàn đang có khách. Hai bên cùng chưa thanh toán thì nhập thành một bill
 * (giữ số bill của bàn nhận). Bill đã thanh toán luôn giữ nguyên, nằm riêng trên bàn nhận.
 */
function gopBan_(a, u) {
  if (a.banId === a.sangId) throw loi_('Bạn chọn một bàn khác.');
  var ds = donTaiBan_(a.banId), sang = banDung_(a.sangId), ben = donTaiBan_(sang.id);
  if (!ds.length) throw loi_('Bàn này đang trống.', 'CU');
  if (!ben.length) throw loi_('Bàn ' + sang.ten + ' đang trống. Bạn dùng Chuyển bàn.');
  var tu = chuaThu_(ds), vao = chuaThu_(ben);
  ds.forEach(function (o) {
    if (o === tu && vao) return;
    datBan_(o, sang);
    luu_(o);
  });
  if (tu && vao) {
    vao.giam = tien_(vao.giam) + tien_(tu.giam);
    vao.ghiChu = [vao.ghiChu, tu.ghiChu].filter(String).join(' / ').slice(0, 200);
    datMon_(vao, monCua_(vao).concat(monCua_(tu)));
    luu_(vao);
    ghiNhatKy_(u, 'Gộp bill', 'HĐ ' + tu.so + ' (bàn ' + tu.ban + ') vào HĐ ' + vao.so + ' (bàn ' + vao.ban + ')');
    xoa_('DonMo', tu);
  }
  return xongDon_();
}

/** Khởi động app, thực đơn, bàn, danh mục và cấu hình quán. */
var CAU_HINH_ = { tenQuan: 60, diaChi: 120, dienThoai: 30, loiCam: 120, wifi: 60, khoGiay: 2, temRong: 3, temCao: 3, nganHang: 6, soTk: 19, tenTk: 50,
  inBill: 240, inBep: 240, inTem: 240, kieuBill: 6, kieuBep: 6, kieuTem: 6, nhomTem: 2000, temTuDong: 1 };

function sach_(o) { var r = Object.assign({}, o); delete r._r; return r; }
function cauHinh_() {
  var r = {};
  Object.keys(CAU_HINH_).forEach(function (k) { r[k] = ''; });
  doc_('CauHinh').forEach(function (x) { if (k_(x.khoa)) r[x.khoa] = x.giaTri; });
  return r;
  function k_(k) { return Object.prototype.hasOwnProperty.call(CAU_HINH_, k); }
}
function danhMucRa_(u) {
  return {
    cv: dau_('cv'), cauHinh: cauHinh_(),
    danhMuc: doc_('DanhMuc').map(sach_),
    sanPham: doc_('SanPham').map(function (x) { var r = sach_(x); if (u.vaiTro !== 'quanly') delete r.giaVon; return r; }),
    dsBan: doc_('Ban').map(sach_)
  };
}
function khoiDong_(u) { return { toi: u, homNay: homNay_(), dm: danhMucRa_(u), ban: tatCaDon_() }; }
function anhMon_() {
  var r = {};
  doc_('AnhMon').forEach(function (x) { r[x.id] = x.anh; });
  return r;
}
/** Máy khách hỏi định kỳ. Không có gì mới thì không đụng tới Sheet. */
function dongBo_(a) {
  return { homNay: homNay_(), dmMoi: a.cv !== dau_('cv'), ban: a.bv === dau_('bv') ? null : tatCaDon_() };
}
function xongDm_() { danhDau_('cv'); return danhMucRa_({ vaiTro: 'quanly' }); }

function dsTheoDm_(loai, ds) {
  var co = doc_('DanhMuc').filter(function (d) { return d.loai === loai; }).map(function (d) { return d.ten; });
  return (Array.isArray(ds) ? ds : []).filter(function (t) { return co.indexOf(t) >= 0; }).join(', ');
}
function luuSanPham_(a) {
  var ten = batBuoc_(chu_(a.ten, 80), 'tên sản phẩm'), ma = chu_(a.ma, 30);
  doc_('SanPham').forEach(function (x) {
    if (x.id === a.id) return;
    if (x.ten.toLowerCase() === ten.toLowerCase()) throw loi_('Đã có sản phẩm tên "' + x.ten + '".');
    if (ma && x.ma.toLowerCase() === ma.toLowerCase()) throw loi_('Mã "' + ma + '" đang dùng cho "' + x.ten + '".');
  });
  var sp = a.id ? tim_('SanPham', a.id, 'Không tìm thấy sản phẩm.') : { id: maMoi_('s'), luotBan: 0 };
  sp.ten = ten;
  sp.ma = ma;
  sp.nhom = dsTheoDm_('nhom', [a.nhom]);
  sp.dvt = dsTheoDm_('donvi', [a.dvt]);
  sp.giaVon = tien_(a.giaVon);
  sp.giaBan = tien_(a.giaBan);
  sp.tuyChon = dsTheoDm_('tuychon', a.tuyChon);
  sp.topping = dsTheoDm_('topping', a.topping);
  sp.moTa = chu_(a.moTa, 300);
  sp.dangBan = !!a.dangBan;
  if (a.id) sua_('SanPham', sp); else them_('SanPham', sp);
  if (a.anh !== undefined) luuAnh_(sp.id, a.anh);
  return xongDm_();
}
/** Ảnh món đã được trình duyệt thu nhỏ, lưu thẳng vào ô (giới hạn một ô là 50.000 ký tự). */
function luuAnh_(id, anh) {
  var cu = tim_('AnhMon', id);
  if (!anh) { if (cu) xoa_('AnhMon', cu); return; }
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(anh) || anh.length > 45000) throw loi_('Ảnh chưa đúng định dạng hoặc quá lớn.');
  if (cu) { cu.anh = anh; sua_('AnhMon', cu); } else them_('AnhMon', { id: id, anh: anh });
}
function xoaSanPham_(a, u) {
  var sp = tim_('SanPham', a.id, 'Không tìm thấy sản phẩm.');
  if (doc_('DonMo').some(function (o) { return !o.thuLuc && monCua_(o).some(function (m) { return m.sp === sp.id; }); })) {
    throw loi_('"' + sp.ten + '" đang có trong bill chưa thanh toán. Bạn xóa sau, hoặc tắt "Đang bán".');
  }
  ghiNhatKy_(u, 'Xóa sản phẩm', sp.ten + ', giá ' + sp.giaBan);
  xoa_('SanPham', sp);
  luuAnh_(sp.id, '');
  return xongDm_();
}
/** Nhập nhiều món một lần: [{ten, giaBan, dvt, nhom}]. Trùng tên thì bỏ qua. Nhóm và đơn vị chưa có sẽ được tạo. */
function nhapSanPham_(a) {
  if (!Array.isArray(a.ds) || !a.ds.length || a.ds.length > 500) throw loi_('Mỗi lần nhập từ 1 đến 500 món.');
  var co = {}, moi = [], boQua = 0;
  doc_('SanPham').forEach(function (x) { co[x.ten.toLowerCase()] = 1; });
  a.ds.forEach(function (x) {
    var ten = chu_(x.ten, 80);
    if (!ten || co[ten.toLowerCase()]) { boQua++; return; }
    co[ten.toLowerCase()] = 1;
    moi.push({ id: maMoi_('s'), ma: '', ten: ten, nhom: timHoacTao_('nhom', x.nhom), dvt: timHoacTao_('donvi', x.dvt),
      giaVon: 0, giaBan: tien_(x.giaBan), tuyChon: '', topping: '', moTa: '', dangBan: true, luotBan: 0 });
  });
  themNhieu_('SanPham', moi);
  return { dm: xongDm_(), them: moi.length, boQua: boQua };
}
function timHoacTao_(loai, ten) {
  ten = tenMuc_(ten);
  if (!ten) return '';
  var d = doc_('DanhMuc').filter(function (x) { return x.loai === loai && x.ten.toLowerCase() === ten.toLowerCase(); })[0];
  return (d || them_('DanhMuc', { id: maMoi_('k'), loai: loai, ten: ten, thuTu: doc_('DanhMuc').length + 1 })).ten;
}

function luuBan_(a) {
  var ten = batBuoc_(chu_(a.ten, 30), 'tên bàn'), kv = batBuoc_(dsTheoDm_('khuvuc', [a.khuVuc]), 'khu vực');
  if (doc_('Ban').some(function (b) { return b.id !== a.id && b.ten.toLowerCase() === ten.toLowerCase(); })) throw loi_('Đã có bàn tên "' + ten + '".');
  var b = a.id ? tim_('Ban', a.id, 'Không tìm thấy bàn.') : { id: maMoi_('b'), thuTu: doc_('Ban').length + 1 };
  var dangNgoi = a.id ? donTaiBan_(b.id) : [];
  if (!a.hoatDong && dangNgoi.length) throw loi_('Bàn đang có khách nên chưa ngưng dùng được.');
  b.ten = ten;
  b.khuVuc = kv;
  b.hoatDong = !!a.hoatDong;
  if (a.id) sua_('Ban', b); else them_('Ban', b);
  dangNgoi.forEach(function (o) { datBan_(o, b); luu_(o); });
  if (dangNgoi.length) danhDau_('bv');
  return xongDm_();
}
function xoaBan_(a) {
  var b = tim_('Ban', a.id, 'Không tìm thấy bàn.');
  if (donTaiBan_(b.id).length) throw loi_('Bàn đang có khách nên chưa xóa được.');
  xoa_('Ban', b);
  return xongDm_();
}

var LOAI_DM_ = { nhom: 'nhom', donvi: 'dvt', tuychon: 'tuyChon', topping: 'topping', khuvuc: null };
function luuDanhMuc_(a) {
  if (!Object.prototype.hasOwnProperty.call(LOAI_DM_, a.loai)) throw loi_('Danh mục chưa đúng.');
  var ten = batBuoc_(tenMuc_(a.ten), 'tên');
  if (doc_('DanhMuc').some(function (x) { return x.loai === a.loai && x.id !== a.id && x.ten.toLowerCase() === ten.toLowerCase(); })) throw loi_('"' + ten + '" đã có.');
  if (!a.id) {
    them_('DanhMuc', { id: maMoi_('k'), loai: a.loai, ten: ten, thuTu: doc_('DanhMuc').length + 1 });
    return xongDm_();
  }
  var d = tim_('DanhMuc', a.id, 'Không tìm thấy mục này.'), cu = d.ten;
  d.ten = ten;
  sua_('DanhMuc', d);
  if (cu !== ten) doiTenDm_(d.loai, cu, ten);
  return xongDm_();
}
/** Đổi (hoặc bỏ, khi moi = '') tên danh mục ở mọi nơi đang dùng. */
function doiTenDm_(loai, cu, moi) {
  var bang = loai === 'khuvuc' ? 'Ban' : 'SanPham', cot = loai === 'khuvuc' ? 'khuVuc' : LOAI_DM_[loai];
  doc_(bang).forEach(function (x) {
    var ds = tachDs_(x[cot]), i = ds.indexOf(cu);
    if (i < 0) return;
    if (moi) ds[i] = moi; else ds.splice(i, 1);
    x[cot] = ds.join(', ');
    sua_(bang, x);
  });
  if (loai === 'nhom') {
    var tem = tachDs_(cauHinh_().nhomTem), vt = tem.indexOf(cu);
    if (vt >= 0) { if (moi) tem[vt] = moi; else tem.splice(vt, 1); luuCauHinh_({ nhomTem: tem.join(', ') }); }
  }
  if (loai === 'khuvuc') {
    doc_('DonMo').forEach(function (o) { if (o.khuVuc === cu) { o.khuVuc = moi; luu_(o); } });
    danhDau_('bv');
  }
}
function xoaDanhMuc_(a) {
  var d = tim_('DanhMuc', a.id, 'Không tìm thấy mục này.');
  if (d.loai === 'khuvuc' && doc_('Ban').some(function (b) { return b.khuVuc === d.ten; })) throw loi_('Khu vực "' + d.ten + '" còn bàn. Bạn chuyển bàn sang khu khác trước.');
  xoa_('DanhMuc', d);
  if (d.loai !== 'khuvuc') doiTenDm_(d.loai, d.ten, '');
  return xongDm_();
}
/** Tài khoản nhận chuyển khoản để in mã QR lên bill: phải đủ cả 3 mục, hoặc bỏ trống cả 3 để không in mã. */
function taiKhoanNhan_(a) {
  a.nganHang = chu_(a.nganHang);
  a.soTk = chu_(a.soTk).replace(/[\s.\-]/g, '');
  a.tenTk = chu_(a.tenTk).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'D').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/ +/g, ' ').trim();
  buTieuDe_();
  if (!a.nganHang && !a.soTk && !a.tenTk) return;
  if (!/^\d{6}$/.test(a.nganHang)) throw loi_('Bạn chọn ngân hàng nhận chuyển khoản.');
  if (!/^[0-9A-Za-z]{4,19}$/.test(a.soTk)) throw loi_('Số tài khoản phải từ 4 đến 19 ký tự, chỉ gồm chữ và số.');
  if (!a.tenTk) throw loi_('Bạn nhập tên chủ tài khoản.');
}
function luuCauHinh_(a) {
  ['temRong', 'temCao'].forEach(function (k) {
    if (a[k] === undefined) return;
    var n = Math.round(Number(a[k]));
    if (!(n >= 15 && n <= 150)) throw loi_('Khổ tem dán ly phải từ 15 đến 150 mm.');
    a[k] = n;
  });
  if (a.soTk !== undefined) taiKhoanNhan_(a);
  kiemCauHinhIn_(a);
  Object.keys(CAU_HINH_).forEach(function (k) {
    if (a[k] === undefined) return;
    var v = chu_(a[k], CAU_HINH_[k]), x = doc_('CauHinh').filter(function (c) { return c.khoa === k; })[0];
    if (k === 'khoGiay') v = v === '58' ? '58' : '80';
    if (x) { x.giaTri = v; sua_('CauHinh', x); } else them_('CauHinh', { khoa: k, giaTri: v });
  });
  CacheService.getScriptCache().remove('ganin');
  return xongDm_();
}

/** Tra cứu, sửa hóa đơn và báo cáo. */
/**
 * Hóa đơn trong khoảng ngày, gồm cả bill đang mở. Sheet HoaDon lớn dần theo năm nên
 * chỉ đọc cột ngày trước, rồi đọc đúng đoạn dòng có ngày cần xem.
 */
function donTrongKhoang_(tu, den) {
  var sh = sheet_('HoaDon'), cuoi = sh.getLastRow(), cot = cot_('HoaDon'), ra = [];
  if (cuoi > 1) {
    var iNgay = cot.map(function (c) { return c.ten; }).indexOf('ngay');
    var ds = sh.getRange(2, iNgay + 1, cuoi - 1, 1).getValues(), dau = -1, het = -1;
    ds.forEach(function (d, i) {
      var n = doiDoc_(d[0], 's');
      if (n >= tu && n <= den) { if (dau < 0) dau = i; het = i; }
    });
    if (dau >= 0) {
      sh.getRange(dau + 2, 1, het - dau + 1, cot.length).getValues().forEach(function (d, i) {
        var o = thanhDoiTuong_(cot, d, dau + 2 + i);
        if (o.id && o.ngay >= tu && o.ngay <= den) ra.push(o);
      });
    }
  }
  return ra.concat(doc_('DonMo').filter(function (o) { return o.ngay >= tu && o.ngay <= den; }));
}
function hoaDon_(a) {
  var k = khoang_(a);
  return donTrongKhoang_(k.tu, k.den).map(donRa_)
    .sort(function (x, y) { return x.taoLuc < y.taoLuc ? 1 : x.taoLuc > y.taoLuc ? -1 : 0; });
}
/** Tìm một hóa đơn ở cả hai sheet theo mã. */
function timHoaDon_(id, rev) {
  var o = tim_('DonMo', id), bang = 'DonMo';
  if (!o) {
    var sh = sheet_('HoaDon'), cuoi = sh.getLastRow(), cot = cot_('HoaDon');
    var ids = cuoi > 1 ? sh.getRange(2, 1, cuoi - 1, 1).getValues() : [];
    for (var i = ids.length - 1; i >= 0 && !o; i--) {
      if (String(ids[i][0]) === id) o = thanhDoiTuong_(cot, sh.getRange(i + 2, 1, 1, cot.length).getValues()[0], i + 2);
    }
    bang = 'HoaDon';
  }
  if (!o) throw loi_('Không tìm thấy hóa đơn.');
  if (Number(rev) !== o.rev) throw loi_('Hóa đơn vừa được sửa ở máy khác. Bạn tải lại danh sách.', 'CU');
  return { o: o, bang: bang };
}
/** Quản lý sửa số lượng, giảm giá, tiền khách đưa, hình thức thanh toán. a.mon = [{id, sl}] */
function suaHoaDon_(a, u) {
  var t = timHoaDon_(a.id, a.rev), o = t.o, truoc = o.thanhTien + 'đ: ' + o.moTa, sl = {};
  (a.mon || []).forEach(function (x) { sl[x.id] = soLuong_(x.sl); });
  var mon = monCua_(o);
  mon.forEach(function (m) { if (sl[m.id] !== undefined) m.sl = sl[m.id]; });
  mon = mon.filter(function (m) { return m.sl > 0 || (!o.thuLuc && m.bep > 0 && !m.len); });
  o.giam = tien_(a.giam);
  if (!datMon_(o, mon)) throw loi_('Hóa đơn phải còn ít nhất một món. Muốn bỏ hẳn, bạn dùng Xóa.');
  if (o.thuLuc) ghiThu_(o, a.khachDua, a.hinhThuc === undefined ? o.hinhThuc : a.hinhThuc);
  o.rev++;
  sua_(t.bang, o);
  ghiNhatKy_(u, 'Sửa hóa đơn', 'HĐ ' + o.so + ' ngày ' + o.ngay + ' | trước: ' + truoc + ' | sau: ' + o.thanhTien + 'đ: ' + o.moTa);
  if (t.bang === 'DonMo') danhDau_('bv');
  return donRa_(o);
}
function xoaHoaDon_(a, u) {
  var t = timHoaDon_(a.id, a.rev), o = t.o;
  ghiNhatKy_(u, 'Xóa hóa đơn', 'HĐ ' + o.so + ' ngày ' + o.ngay + ', bàn ' + o.ban + ', ' + o.thanhTien + 'đ: ' + o.moTa);
  xoa_(t.bang, o);
  if (t.bang === 'DonMo') danhDau_('bv');
  return true;
}

function baoCao_(a) {
  var k = khoang_(a), ds = donTrongKhoang_(k.tu, k.den), motNgay = k.tu === k.den;
  var r = { doanhSo: 0, daThu: 0, chuaThu: 0, soBill: ds.length, soMon: 0, giam: 0, luong: 0, theoGio: motNgay, cot: [], mon: [] };
  var cot = {}, mon = {}, i;
  if (motNgay) for (i = 0; i < 24; i++) cot[('0' + i).slice(-2)] = 0;
  else for (var d = new Date(k.tu + 'T00:00:00Z'), het = new Date(k.den + 'T00:00:00Z'); d <= het; d = new Date(d.getTime() + 864e5)) cot[d.toISOString().slice(0, 10)] = 0;
  ds.forEach(function (o) {
    r.doanhSo += o.thanhTien;
    r.daThu += o.daThu;
    r.giam += o.giam;
    cot[motNgay ? o.taoLuc.slice(11, 13) : o.ngay] += o.thanhTien;
    monCua_(o).forEach(function (m) {
      if (!m.sl) return;
      if (m.len) r.soMon += m.sl;
      var x = mon[m.sp] || (mon[m.sp] = { id: m.sp, ten: m.ten, sl: 0, tien: 0 });
      x.sl += m.sl;
      x.tien += m.sl * m.gia;
    });
  });
  r.chuaThu = r.doanhSo - r.daThu;
  r.cot = Object.keys(cot).sort().map(function (x) { return { k: x, v: cot[x] }; });
  r.mon = Object.keys(mon).map(function (x) { return mon[x]; }).sort(function (x, y) { return y.tien - x.tien || y.sl - x.sl; });
  doc_('ChamCong').forEach(function (c) { if (c.ngay >= k.tu && c.ngay <= k.den) r.luong += c.gio * luongGioCua_(c.nvId, c.ngay.slice(0, 7)); });
  r.luong = Math.round(r.luong);
  return r;
}

/** Nhân viên, chấm công, tạm ứng, bảng lương. */
var LOAI_CONG_ = ['Đi làm', 'Nghỉ có phép', 'Nghỉ không phép'];

/** Lương giờ của tháng = mức đặt gần nhất tính tới tháng đó, chưa đặt lần nào thì lấy ở hồ sơ. */
function luongGioCua_(nvId, thang) {
  var gan = null;
  doc_('LuongGio').forEach(function (x) { if (x.nvId === nvId && x.thang <= thang && (!gan || x.thang > gan.thang)) gan = x; });
  if (gan) return gan.luongGio;
  var nv = tim_('NhanVien', nvId);
  return nv ? nv.luongGio : 0;
}
function bangLuong_(a) {
  var thang = thang_(a.thang), cong = {}, ung = {};
  doc_('ChamCong').forEach(function (c) {
    if (c.ngay.slice(0, 7) === thang) (cong[c.nvId] = cong[c.nvId] || {})[Number(c.ngay.slice(8))] = { gio: c.gio, loai: c.loai, ghiChu: c.ghiChu };
  });
  doc_('TamUng').forEach(function (t) { if (t.ngay.slice(0, 7) === thang) ung[t.nvId] = (ung[t.nvId] || 0) + t.soTien - t.daTra; });
  return {
    thang: thang, loaiCong: LOAI_CONG_,
    nhanVien: doc_('NhanVien').map(function (n) {
      var r = sach_(n), c = cong[n.id] || {};
      r.cong = c;
      r.tongGio = Object.keys(c).reduce(function (s, k) { return s + c[k].gio; }, 0);
      r.luongThang = luongGioCua_(n.id, thang);
      r.tamUng = ung[n.id] || 0;
      r.tienCong = Math.round(r.tongGio * r.luongThang);
      r.thucLinh = r.tienCong - r.tamUng;
      return r;
    })
  };
}
function soGio_(v) {
  var n = Math.round(Number(String(v === undefined || v === '' ? 0 : v).replace(',', '.')) * 100) / 100;
  if (!(n >= 0 && n <= 24)) throw loi_('Số giờ phải từ 0 đến 24.');
  return n;
}
function luuNhanVien_(a) {
  var nv = a.id ? tim_('NhanVien', a.id, 'Không tìm thấy nhân viên.') : { id: maMoi_('n') }, cu = nv.ten;
  nv.ten = batBuoc_(chu_(a.ten, 60), 'tên nhân viên');
  nv.ngaySinh = ngayHoacTrong_(a.ngaySinh, 'Ngày sinh');
  nv.cccd = chu_(a.cccd, 20);
  nv.sdt = chu_(a.sdt, 20);
  nv.diaChi = chu_(a.diaChi, 200);
  nv.gioNgay = soGio_(a.gioNgay);
  nv.luongGio = tien_(a.luongGio);
  nv.batDau = ngayHoacTrong_(a.batDau, 'Ngày bắt đầu');
  nv.ketThuc = ngayHoacTrong_(a.ketThuc, 'Ngày nghỉ việc');
  nv.daNghi = !!a.daNghi;
  if (!a.id) { them_('NhanVien', nv); return bangLuong_(a); }
  sua_('NhanVien', nv);
  if (cu !== nv.ten) ['ChamCong', 'LuongGio', 'TamUng'].forEach(function (b) {
    doc_(b).forEach(function (x) { if (x.nvId === nv.id) { x.nhanVien = nv.ten; sua_(b, x); } });
  });
  return bangLuong_(a);
}
function luuGioCong_(a) {
  var nv = tim_('NhanVien', a.nvId, 'Không tìm thấy nhân viên.'), ngay = ngay_(a.ngay), id = nv.id + '_' + ngay, c = tim_('ChamCong', id);
  a.thang = ngay.slice(0, 7);
  if (a.xoa) { if (c) xoa_('ChamCong', c); return bangLuong_(a); }
  var moi = c || { id: id, nvId: nv.id, ngay: ngay };
  moi.nhanVien = nv.ten;
  moi.loai = LOAI_CONG_.indexOf(a.loai) >= 0 ? a.loai : LOAI_CONG_[0];
  moi.gio = soGio_(a.gio);
  moi.ghiChu = chu_(a.ghiChu, 200);
  if (c) sua_('ChamCong', moi); else them_('ChamCong', moi);
  return bangLuong_(a);
}
/** a.ds = [{nvId, luongGio}], áp dụng từ tháng a.thang trở đi, không đổi các tháng trước. */
function luuLuongGio_(a) {
  var thang = thang_(a.thang);
  (a.ds || []).forEach(function (d) {
    var nv = tim_('NhanVien', d.nvId, 'Không tìm thấy nhân viên.'), id = nv.id + '_' + thang, x = tim_('LuongGio', id), gia = tien_(d.luongGio);
    if (x) { x.luongGio = gia; sua_('LuongGio', x); }
    else if (gia !== luongGioCua_(nv.id, thang)) them_('LuongGio', { id: id, nvId: nv.id, nhanVien: nv.ten, thang: thang, luongGio: gia });
  });
  return bangLuong_(a);
}
function tamUng_(a) {
  var k = khoang_(a);
  return doc_('TamUng').filter(function (t) { return t.ngay >= k.tu && t.ngay <= k.den; }).map(sach_)
    .sort(function (x, y) { return x.ngay < y.ngay ? 1 : -1; });
}
function luuTamUng_(a) {
  var nv = tim_('NhanVien', a.nvId, 'Bạn chưa chọn nhân viên.');
  var t = a.id ? tim_('TamUng', a.id, 'Không tìm thấy khoản tạm ứng.') : { id: maMoi_('t') };
  t.ngay = ngay_(a.ngay, 'Ngày tạm ứng');
  t.nvId = nv.id;
  t.nhanVien = nv.ten;
  t.soTien = tien_(a.soTien);
  t.daTra = tien_(a.daTra);
  t.ghiChu = chu_(a.ghiChu, 200);
  if (!t.soTien) throw loi_('Bạn chưa nhập số tiền tạm ứng.');
  if (t.daTra > t.soTien) throw loi_('Số đã trả lớn hơn số tạm ứng.');
  if (a.id) sua_('TamUng', t); else them_('TamUng', t);
  return true;
}
function xoaTamUng_(a, u) {
  var t = tim_('TamUng', a.id, 'Không tìm thấy khoản tạm ứng.');
  ghiNhatKy_(u, 'Xóa tạm ứng', t.nhanVien + ', ngày ' + t.ngay + ', ' + t.soTien + 'đ');
  xoa_('TamUng', t);
  return true;
}

/**
 * Chạy MỘT LẦN trong trình soạn thảo Apps Script. Tạo các sheet, dữ liệu mẫu và tài khoản quản lý.
 * Chạy lại không làm mất dữ liệu: chỉ tạo phần còn thiếu.
 * Mật khẩu quản lý hiện trong Nhật ký thực thi (Execution log).
 */
function caiDat() {
  chiChuApp_();
  var p = PropertiesService.getScriptProperties(), ss;
  if (p.getProperty('DB_ID')) ss = SpreadsheetApp.openById(p.getProperty('DB_ID'));
  else {
    ss = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.create(TEN_APP + ' - dữ liệu');
    p.setProperty('DB_ID', ss.getId());
  }
  if (!p.getProperty('KHOA_KY')) p.setProperty('KHOA_KY', Utilities.getUuid() + Utilities.getUuid());
  CacheService.getScriptCache().removeAll(['props', 'tk', 'bv', 'cv', 'mayin', 'ganin']);
  BANG_ = {}; PROPS_ = null; SS_ = null;
  ss.setSpreadsheetTimeZone(MUI_GIO);
  Object.keys(LUOC_DO_).forEach(function (ten) { if (!ss.getSheetByName(ten)) taoSheet_(ss, ten); });
  if (!doc_('DanhMuc').length && !doc_('SanPham').length) duLieuMau_();
  if (!doc_('TaiKhoan').length) {
    var mk = matKhauNgauNhien_(), tk = { id: maMoi_('u'), tenDN: 'admin', ten: 'Quản lý', vaiTro: 'quanly', khoa: false };
    datMatKhau_(tk, mk);
    them_('TaiKhoan', tk);
    console.log('TÀI KHOẢN QUẢN LÝ\nTên đăng nhập: admin\nMật khẩu: ' + mk + '\nĐăng nhập xong hãy đổi mật khẩu trong mục Tài khoản.');
  }
  SpreadsheetApp.flush();
  console.log('Cài đặt xong. Dữ liệu nằm ở: ' + ss.getUrl());
}

/** Quên mật khẩu: chạy hàm này trong trình soạn thảo, mật khẩu mới của tài khoản quản lý hiện ở Nhật ký thực thi. */
function datLaiMatKhau() {
  chiChuApp_();
  BANG_ = {}; PROPS_ = null;
  var tk = doc_('TaiKhoan').filter(function (x) { return x.vaiTro === 'quanly'; })[0];
  if (!tk) throw new Error('Chưa có tài khoản quản lý. Hãy chạy caiDat.');
  var mk = matKhauNgauNhien_();
  datMatKhau_(tk, mk);
  tk.khoa = false;
  sua_('TaiKhoan', tk);
  CacheService.getScriptCache().remove('tk');
  console.log('Tên đăng nhập: ' + tk.tenDN + '\nMật khẩu mới: ' + mk);
}

/** Hai hàm trên là hàm công khai, nên chặn mọi người trừ chủ script (người lạ mở web app có email rỗng). */
function chiChuApp_() {
  var chu = Session.getEffectiveUser().getEmail();
  if (!chu || Session.getActiveUser().getEmail() !== chu) throw new Error('Chỉ chủ app được chạy hàm này.');
}
function matKhauNgauNhien_() {
  var chu = 'abcdefghjkmnpqrstuvwxyz23456789', h = hex_(Utilities.computeHmacSha256Signature(Utilities.getUuid(), Utilities.getUuid(), Utilities.Charset.UTF_8)), r = '';
  for (var i = 0; i < 10; i++) r += chu[parseInt(h.substr(i * 4, 4), 16) % chu.length];
  return r;
}
function taoSheet_(ss, ten) {
  var sh = ss.insertSheet(ten), cot = cot_(ten);
  cot.forEach(function (c, i) {
    // cột chữ để dạng văn bản, nếu không Sheet sẽ đổi "001" thành 1 và đổi ngày thành kiểu ngày
    sh.getRange(1, i + 1, sh.getMaxRows(), 1).setNumberFormat(c.kieu === 's' ? '@' : c.kieu === 'n' ? '#,##0.##' : '0');
  });
  sh.getRange(1, 1, 1, cot.length).setNumberFormat('@').setValues([cot.map(function (c) { return c.ten; })]).setFontWeight('bold');
  sh.setFrozenRows(1);
}
function duLieuMau_() {
  var n = 0, dm = [];
  function muc(loai, ds) { ds.forEach(function (x) { n++; dm.push({ id: maMoi_('k'), loai: loai, ten: x, thuTu: n }); }); }
  muc('nhom', ['Cà phê', 'Trà', 'Đá xay', 'Ăn kèm']);
  muc('donvi', ['Ly', 'Chai', 'Phần']);
  muc('tuychon', ['Đá', 'Ít đá', 'Nóng']);
  muc('topping', ['Thạch cà phê', 'Hạt sen', 'Kem muối']);
  muc('khuvuc', ['Trong nhà', 'Sân', 'Mang về']);
  themNhieu_('DanhMuc', dm);
  var sp = [
    ['Cà phê đen', 'Cà phê', 'Ly', 18000, 'Đá, Nóng', ''], ['Cà phê sữa', 'Cà phê', 'Ly', 22000, 'Đá, Nóng', 'Thạch cà phê, Kem muối'],
    ['Cà phê muối', 'Cà phê', 'Ly', 28000, 'Đá, Ít đá', 'Thạch cà phê'], ['Cà phê cốt dừa', 'Cà phê', 'Ly', 32000, '', ''],
    ['Trà sen', 'Trà', 'Ly', 30000, 'Đá, Ít đá, Nóng', 'Hạt sen, Kem muối'], ['Trà chanh sả', 'Trà', 'Ly', 25000, 'Đá, Nóng', ''],
    ['Trà mận', 'Trà', 'Ly', 28000, 'Đá, Ít đá', 'Hạt sen'], ['Trà ô long sữa', 'Trà', 'Ly', 32000, 'Đá, Ít đá', 'Hạt sen, Kem muối'],
    ['Bơ đá xay', 'Đá xay', 'Ly', 38000, '', 'Kem muối'], ['Ca cao đá xay', 'Đá xay', 'Ly', 36000, '', 'Kem muối'],
    ['Nước suối', 'Ăn kèm', 'Chai', 10000, '', ''], ['Hạt hướng dương', 'Ăn kèm', 'Phần', 15000, '', '']
  ];
  themNhieu_('SanPham', sp.map(function (x) {
    return { id: maMoi_('s'), ma: '', ten: x[0], nhom: x[1], dvt: x[2], giaVon: 0, giaBan: x[3], tuyChon: x[4], topping: x[5], moTa: '', dangBan: true, luotBan: 0 };
  }));
  var ban = [];
  [['Trong nhà', ['1', '2', '3', '4', '5', '6']], ['Sân', ['7', '8', '9', '10']], ['Mang về', ['MV1', 'MV2', 'MV3']]].forEach(function (k) {
    k[1].forEach(function (t) { ban.push({ id: maMoi_('b'), ten: t, khuVuc: k[0], thuTu: ban.length + 1, hoatDong: true }); });
  });
  themNhieu_('Ban', ban);
  themNhieu_('CauHinh', [['tenQuan', 'Quán của bạn'], ['diaChi', ''], ['dienThoai', ''], ['loiCam', 'Xin cảm ơn quý khách!'], ['wifi', ''], ['khoGiay', '80'], ['temRong', '50'], ['temCao', '30']]
    .map(function (x) { return { khoa: x[0], giaTri: x[1] }; }));
}

/**
 * In thẳng ra máy in. Trình duyệt vẽ tờ cần in thành ảnh rồi gửi lên đây, phần mềm trên máy tính ở quầy
 * (may-in/PhanMemIn.cs) hỏi liên tục để lấy về in. Lệnh in chỉ nằm trong bộ nhớ tạm, quá 1 phút thì bỏ.
 */
var LINK_APP_ = ''; // dev/trien-khai.js điền link /exec khi đẩy lên Apps Script
var CHO_LAU_ = 25000;   // mỗi lần hỏi được giữ lại tối đa bấy nhiêu, có việc thì trả lời ngay
var MAT_MAY_ = 50000;   // không thấy máy tính hỏi lâu hơn mức này thì coi là đã tắt
var CHO_NHAN_ = 12000;  // máy tính không nhận lệnh sau bấy lâu thì hủy lệnh
var CHO_IN_ = 32000;    // nhận rồi mà không báo lại sau bấy lâu thì thôi chờ
var MANH_ = 90000;      // mỗi mục trong bộ nhớ tạm chứa tối đa 100 KB
var PHIEU_ = { bill: 'Bill', bep: 'Bep', tem: 'Tem' };
var MAY_API_ = { ghep: ghepMay_, cho: choViec_, kq: kqIn_ };

function nho_() { return CacheService.getScriptCache(); }
function luc_() { return new Date().getTime(); }
function docNho_(k) { var s = nho_().get(k); return s ? JSON.parse(s) : null; }
function ghiNho_(k, v, giay) { nho_().put(k, JSON.stringify(v), giay); }

/** Cửa cho phần mềm in. Không có phiên đăng nhập: mỗi máy tính có khóa riêng, lấy được nhờ mã cài đặt dùng một lần. */
function doPost(e) {
  BANG_ = {};
  PROPS_ = null;
  var ra;
  try {
    var a = JSON.parse(e.postData.contents);
    if (!prop_('DB_ID')) throw loi_('App chưa được cài đặt.');
    if (!Object.prototype.hasOwnProperty.call(MAY_API_, a.viec)) throw loi_('Không có chức năng này.');
    ra = MAY_API_[a.viec](a);
  } catch (x) {
    if (!x.cuaApp) console.error(x && x.stack || x);
    ra = { ok: false, go: x.code === 'GO', loi: x.cuaApp ? x.message : 'Máy chủ đang bận, bạn thử lại sau.' };
  }
  return ContentService.createTextOutput(JSON.stringify(ra)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- danh sách máy tính ----------
function docMay_() { return JSON.parse(PropertiesService.getScriptProperties().getProperty('MAY_IN') || '[]'); }
function dsMay_() {
  var ds = docNho_('mayin');
  if (!ds) { ds = docMay_(); ghiNho_('mayin', ds, 600); }
  return ds;
}
function luuMay_(ds) {
  PropertiesService.getScriptProperties().setProperty('MAY_IN', JSON.stringify(ds));
  ghiNho_('mayin', ds, 600);
}
function bamKhoa_(khoa) { return kyTen_('mayin.' + String(khoa || '')); }
function dungMay_(ds, a) {
  return ds.filter(function (m) { return m.id === a.id && bangNhau_(m.bam, bamKhoa_(a.khoa)); })[0];
}
function kiemMay_(a) {
  // bản nhớ tạm có thể cũ, phải đọc lại bản gốc trước khi bảo máy tính tự gỡ
  var m = dungMay_(dsMay_(), a || {}) || dungMay_(docMay_(), a || {});
  if (!m) throw loi_('Máy tính này không còn kết nối với app.', 'GO');
  return m;
}
function ghepMay_(a) {
  return coKhoa_(function () {
    var k = 'ghep_' + bamKhoa_(a.ma).slice(0, 40);
    if (!a.ma || !nho_().get(k)) throw loi_('File cài đặt đã dùng rồi hoặc quá 60 phút. Bạn bấm tải lại ở trang Máy in.');
    nho_().remove(k);
    var ds = docMay_(), cu = a.cu && dungMay_(ds, a.cu), khoa = Utilities.getUuid() + Utilities.getUuid();
    var m = cu || { id: maMoi_('t') };
    if (!cu && ds.length >= 10) throw loi_('Đã kết nối 10 máy tính. Bạn gỡ bớt ở trang Máy in.');
    m.ten = chu_(a.ten, 60) || 'Máy tính';
    m.bam = bamKhoa_(khoa);
    if (!cu) ds.push(m);
    nho_().remove('in_h_' + m.id);
    luuMay_(ds);
    return { ok: true, id: m.id, khoa: khoa };
  });
}

// ---------- hàng chờ in của từng máy tính ----------
function docHang_(may) { return docNho_('in_h_' + may) || { luc: 0, ds: [] }; }
function suaHang_(may, viec) {
  return coKhoa_(function () {
    var h = docHang_(may), kq = viec(h), gio = luc_();
    h.ds = h.ds.filter(function (x) { return gio - x.t < 120000; });
    ghiNho_('in_h_' + may, h, 21600);
    return kq;
  }, true);
}
function conCho_(x) { return !x.nhan && luc_() - x.t < 60000; }

/** Phần mềm in hỏi việc. Giữ câu hỏi lại tới khi có việc để in ra ngay, và để đỡ tốn lượt gọi. */
function choViec_(a) {
  var m = kiemMay_(a), dau = luc_();
  ghiNho_('may_' + m.id, { t: dau, ban: chu_(a.ban, 20), in: (Array.isArray(a.in) ? a.in : []).slice(0, 40).map(function (x) { return { t: String(x.t).slice(0, 220), l: chu_(x.l, 80), ao: x.ao ? 1 : 0 }; }) }, 21600);
  for (;;) {
    var h = docHang_(m.id);
    if (h.go) throw loi_('Máy tính này đã được gỡ khỏi app.', 'GO');
    if (h.ds.some(conCho_)) {
      var viec = nhanViec_(m.id);
      if (viec.length) return { ok: true, viec: viec };
    }
    if (luc_() - dau >= CHO_LAU_) return { ok: true, viec: [] };
    Utilities.sleep(luc_() - h.luc < 600000 ? 400 : 1200); // quán đang vắng thì hỏi thưa hơn
  }
}
function nhanViec_(may) {
  var ds = suaHang_(may, function (h) {
    return h.ds.filter(conCho_).map(function (x) { x.nhan = luc_(); return x; });
  });
  return ds.map(function (x) {
    var s = '';
    for (var i = 0; i < x.n; i++) {
      var p = nho_().get('in_v_' + x.id + '_' + i);
      if (p === null) { ghiNho_('in_k_' + x.id, { loi: 'Lệnh in bị mất giữa đường.' }, 300); return null; }
      s += p;
    }
    return JSON.parse(s);
  }).filter(Boolean);
}
function kqIn_(a) {
  kiemMay_(a);
  ghiNho_('in_k_' + chu_(a.ma, 40), { loi: chu_(a.loi, 300) }, 300);
  return { ok: true };
}

// ---------- gọi từ trình duyệt ----------
function ganIn_(loai) {
  var g = docNho_('ganin');
  if (!g) { g = cauHinh_(); ghiNho_('ganin', g, 600); }
  var v = g['in' + PHIEU_[loai]], i = v.indexOf(':');
  return i < 0 ? null : { may: v.slice(0, i), in: v.slice(i + 1), kieu: g['kieu' + PHIEU_[loai]] };
}
/** Nhận một tờ (hoặc một loạt tem) đã vẽ thành ảnh, xếp vào hàng chờ của máy tính được chọn cho loại phiếu đó. */
function guiIn_(a) {
  if (!Object.prototype.hasOwnProperty.call(PHIEU_, a.loai)) throw loi_('Loại phiếu chưa đúng.');
  var g = ganIn_(a.loai), rong = soLuong_(a.rong), cao = Math.ceil(Number(a.cao));
  if (!g) throw loi_('Chưa chọn máy in cho loại phiếu này ở trang Máy in.');
  var dung = Array.isArray(a.trang) && a.trang.length && a.trang.length <= 200 && rong && cao > 0 && cao < 20000 && a.trang.every(function (t) {
    return Array.isArray(t) && t.length && t.length <= 20 && t.every(function (s) { return typeof s === 'string' && /^iVBOR[A-Za-z0-9+\/]+=*$/.test(s); });
  });
  if (!dung) throw loi_('Nội dung in chưa đúng.');
  var m = dsMay_().filter(function (x) { return x.id === g.may; })[0], mat = m && docNho_('may_' + m.id);
  if (!m) throw loi_('Máy tính nối máy in đã bị gỡ. Quản lý chọn lại ở trang Máy in.');
  if (!mat || luc_() - mat.t > MAT_MAY_) throw loi_('Máy tính ' + m.ten + ' đang tắt, mất mạng hoặc chưa mở phần mềm in.');
  var id = maMoi_('i'), s = JSON.stringify({ id: id, loai: a.loai, ten: chu_(a.ten, 60), in: g.in, kieu: g.kieu, rong: rong, cao: cao, trang: a.trang }), n = Math.ceil(s.length / MANH_);
  if (n > 20) throw loi_('Tờ in dài quá.');
  for (var i = 0; i < n; i++) nho_().put('in_v_' + id + '_' + i, s.slice(i * MANH_, (i + 1) * MANH_), 180);
  suaHang_(m.id, function (h) { h.luc = luc_(); h.ds.push({ id: id, t: h.luc, n: n }); });
  return { id: id, may: m.id };
}
/** Chờ kết quả một lệnh in: { xong } hoặc { loi } hoặc { cho } nếu cần hỏi tiếp. */
function xemIn_(a) {
  var id = chu_(a.id, 40), may = chu_(a.may, 40), dau = luc_(), tim = function (h) { return h.ds.filter(function (x) { return x.id === id; })[0]; };
  for (;;) {
    var kq = docNho_('in_k_' + id);
    if (kq) return kq.loi ? { loi: kq.loi } : { xong: true };
    var x = tim(docHang_(may));
    if (!x) return { loi: 'Lệnh in đã quá hạn.' };
    if (!x.nhan && luc_() - x.t > CHO_NHAN_) {
      // hủy trong khóa: máy tính có bật lại ngay lúc này cũng không in tờ đã báo là hỏng
      var huy = suaHang_(may, function (h) { var y = tim(h); if (y && y.nhan) return false; h.ds = h.ds.filter(function (z) { return z !== y; }); return true; });
      if (huy) return { loi: 'Máy tính nối máy in không trả lời. Xem máy tính có bật và có mạng không.' };
    }
    if (x.nhan && luc_() - x.nhan > CHO_IN_) return { loi: 'Máy in chưa báo lại. Bạn xem giấy đã ra chưa rồi hãy in lại.' };
    if (luc_() - dau >= CHO_LAU_) return { cho: true };
    Utilities.sleep(400);
  }
}

// ---------- trang Máy in ----------
function mayIn_() {
  return { ban: BAN_MAY_IN_, may: dsMay_().map(function (m) {
    var mat = docNho_('may_' + m.id) || { t: 0, in: [] };
    return { id: m.id, ten: m.ten, song: luc_() - mat.t < MAT_MAY_, ban: mat.ban || '', in: mat.in };
  }) };
}
function goMay_(a) {
  luuMay_(docMay_().filter(function (m) { return m.id !== a.id; }));
  nho_().remove('may_' + chu_(a.id, 40));
  ghiNho_('in_h_' + chu_(a.id, 40), { go: 1, luc: 0, ds: [] }, 600);
  var c = cauHinh_(), bo = {};
  Object.keys(PHIEU_).forEach(function (k) { if (c['in' + PHIEU_[k]].indexOf(a.id + ':') === 0) bo['in' + PHIEU_[k]] = ''; });
  return luuCauHinh_(bo);
}
/** Kiểm tra các mục cấu hình của trang Máy in trước khi ghi. */
function kiemCauHinhIn_(a) {
  Object.keys(PHIEU_).forEach(function (k) {
    var i = 'in' + PHIEU_[k], kieu = 'kieu' + PHIEU_[k];
    if (a[i] && !docMay_().some(function (m) { return String(a[i]).indexOf(m.id + ':') === 0; })) throw loi_('Máy in vừa chọn không còn kết nối. Bạn tải lại trang Máy in.');
    if (a[kieu] !== undefined && ['', 'tho', 'driver'].indexOf(a[kieu]) < 0) throw loi_('Kiểu in chưa đúng.');
  });
  if (a.nhomTem !== undefined) a.nhomTem = dsTheoDm_('nhom', tachDs_(a.nhomTem));
  if (a.temTuDong !== undefined) a.temTuDong = a.temTuDong ? '1' : '';
}

// ---------- bộ cài ----------
function linkApp_() {
  var s = LINK_APP_;
  if (!s) try { s = ScriptApp.getService().getUrl(); } catch (e) { s = ''; }
  if (!/^https?:\/\/[\w.:-]+\/[\w.\/-]*$/.test(s || '') || /\/dev$/.test(s)) throw loi_('App chưa biết link của chính nó nên chưa tạo được file cài. Bạn mở app bằng link kết thúc bằng /exec.');
  return s;
}
/** File .cmd ngắn: nó tải bộ cài từ app về chạy, kèm mã dùng một lần trong 60 phút. */
function taoBoCai_() {
  var ma = hex_(Utilities.computeHmacSha256Signature(Utilities.getUuid(), Utilities.getUuid(), Utilities.Charset.UTF_8)), link = linkApp_();
  nho_().put('ghep_' + bamKhoa_(ma).slice(0, 40), '1', 3600);
  return { ten: 'CaiDat-PhanMemIn-SoQuay.cmd', than: ['@echo off', 'chcp 65001 >nul', 'title Cai phan mem in So Quay', 'echo Dang cai phan mem in So Quay...',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; $w=New-Object Net.WebClient; $w.Encoding=[Text.Encoding]::UTF8; iex $w.DownloadString(\'' + link + '?caidat=' + ma + '\')"',
    'echo.', 'pause', ''].join('\r\n') };
}
/** Nội dung bộ cài cho đường dẫn ?caidat=... Mã sai hoặc hết hạn thì chỉ in ra một câu nhắc. */
function boCai_(ma) {
  var dung = /^[0-9a-f]{64}$/.test(ma) && prop_('DB_ID') && nho_().get('ghep_' + bamKhoa_(ma).slice(0, 40));
  return dung ? BO_CAI_.split('__LINK__').join(linkApp_()).split('__MA__').join(ma)
    : "Write-Host 'File cài đặt này đã dùng rồi hoặc quá 60 phút. Bạn quay lại trang Máy in và bấm tải lại.' -ForegroundColor Red";
}

var BAN_MAY_IN_ = "1.0.0";
var BO_CAI_ = "# Bộ cài phần mềm in của Sổ Quầy. App điền link, mã cài đặt và mã nguồn vào các chỗ có hai gạch dưới rồi đưa cho file .cmd tải về chạy.\n$ErrorActionPreference = 'Stop'\n$ProgressPreference = 'SilentlyContinue'\ntry { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { }\n$nguon = @'\n// Phần mềm in của Sổ Quầy, chạy nền trên máy tính Windows ở quầy.\n// Nó hỏi app xem có gì cần in, nhận hình đã vẽ sẵn rồi đưa thẳng ra máy in, không hiện cửa sổ in.\n// Được biên dịch ngay trên máy lúc cài bằng .NET Framework có sẵn trong Windows nên chỉ dùng cú pháp C# 5.\nusing System;\nusing System.Collections;\nusing System.Collections.Concurrent;\nusing System.Collections.Generic;\nusing System.Diagnostics;\nusing System.Drawing;\nusing System.Drawing.Drawing2D;\nusing System.Drawing.Imaging;\nusing System.Drawing.Printing;\nusing System.IO;\nusing System.Linq;\nusing System.Net;\nusing System.Reflection;\nusing System.Runtime.InteropServices;\nusing System.Security.Cryptography;\nusing System.Text;\nusing System.Text.RegularExpressions;\nusing System.Threading;\nusing System.Web.Script.Serialization;\nusing System.Windows.Forms;\nusing Microsoft.Win32;\n\n[assembly: AssemblyTitle(\"Sổ Quầy - phần mềm in\")]\n[assembly: AssemblyProduct(\"Sổ Quầy\")]\n[assembly: AssemblyVersion(SoQuayIn.Chinh.BAN + \".0\")]\n\nnamespace SoQuayIn\n{\n    static class Chinh\n    {\n        public const string BAN = \"1.0.0\";\n        const string KHOA_RUN = @\"Software\\Microsoft\\Windows\\CurrentVersion\\Run\", TEN = \"SoQuayIn\";\n        static readonly string thuMuc = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), TEN);\n        static readonly string tepCauHinh = Path.Combine(thuMuc, \"cau-hinh.dat\");\n        public static readonly string TepNhatKy = Path.Combine(thuMuc, \"nhat-ky.txt\");\n\n        [STAThread]\n        static int Main(string[] a)\n        {\n            ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072; // TLS 1.2\n            ServicePointManager.Expect100Continue = false;\n            ServicePointManager.DefaultConnectionLimit = 16;\n            Directory.CreateDirectory(thuMuc);\n            if (a.Length == 3 && a[0] == \"--ghep\") return Ghep(a[1], a[2]);\n\n            bool moi;\n            using (var mot = new Mutex(true, @\"Local\\\" + TEN, out moi))\n            {\n                if (!moi) return 0;\n                var c = DocCauHinh();\n                if (c == null) { NhatKy(\"Chưa kết nối với app nào nên không chạy.\"); return 1; }\n                Application.EnableVisualStyles();\n                new Khay(new App(c)).Chay();\n                GC.KeepAlive(mot);\n            }\n            return 0;\n        }\n\n        /// <summary>Đổi mã cài đặt dùng một lần lấy khóa riêng của máy tính này. Bộ cài đọc câu trả lời qua stdout.</summary>\n        static int Ghep(string link, string ma)\n        {\n            string loi = \"\";\n            try\n            {\n                var yc = new Dictionary<string, object> { { \"viec\", \"ghep\" }, { \"ma\", ma }, { \"ten\", Environment.MachineName }, { \"ban\", BAN } };\n                var cu = DocCauHinh();\n                if (cu != null && cu[\"link\"] == link) yc[\"cu\"] = new Dictionary<string, object> { { \"id\", cu[\"id\"] }, { \"khoa\", cu[\"khoa\"] } };\n                var r = Mang.Goi(link, yc, 60000);\n                if (!Mang.Dung(r, \"ok\")) loi = Mang.Chu(r, \"loi\");\n                else\n                {\n                    var c = new Dictionary<string, string> { { \"link\", link }, { \"id\", Mang.Chu(r, \"id\") }, { \"khoa\", Mang.Chu(r, \"khoa\") } };\n                    var than = Encoding.UTF8.GetBytes(new JavaScriptSerializer().Serialize(c));\n                    File.WriteAllBytes(tepCauHinh, ProtectedData.Protect(than, null, DataProtectionScope.CurrentUser));\n                    using (var k = Registry.CurrentUser.CreateSubKey(KHOA_RUN)) k.SetValue(TEN, \"\\\"\" + Application.ExecutablePath + \"\\\"\");\n                    NhatKy(\"Đã kết nối, bản \" + BAN);\n                }\n            }\n            catch (Exception e) { loi = e.Message; NhatKy(\"Kết nối hỏng: \" + e); }\n            using (var w = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false))) w.Write(loi);\n            return loi == \"\" ? 0 : 1;\n        }\n\n        static Dictionary<string, string> DocCauHinh()\n        {\n            try\n            {\n                if (!File.Exists(tepCauHinh)) return null;\n                var than = ProtectedData.Unprotect(File.ReadAllBytes(tepCauHinh), null, DataProtectionScope.CurrentUser);\n                return new JavaScriptSerializer().Deserialize<Dictionary<string, string>>(Encoding.UTF8.GetString(than));\n            }\n            catch (Exception e) { NhatKy(\"Không đọc được cấu hình: \" + e.Message); return null; }\n        }\n\n        /// <summary>Quản lý bấm gỡ trong app: thôi chạy cùng Windows và quên khóa.</summary>\n        public static void GoBo()\n        {\n            NhatKy(\"Máy tính này đã được gỡ khỏi app.\");\n            try { using (var k = Registry.CurrentUser.OpenSubKey(KHOA_RUN, true)) if (k != null) k.DeleteValue(TEN, false); } catch (Exception e) { NhatKy(e.Message); }\n            try { File.Delete(tepCauHinh); } catch (Exception e) { NhatKy(e.Message); }\n        }\n\n        static readonly object khoaNk = new object();\n        public static void NhatKy(string s)\n        {\n            lock (khoaNk)\n                try\n                {\n                    var f = new FileInfo(TepNhatKy);\n                    if (f.Exists && f.Length > 500000) { File.Copy(TepNhatKy, TepNhatKy + \".cu\", true); File.Delete(TepNhatKy); }\n                    File.AppendAllText(TepNhatKy, DateTime.Now.ToString(\"yyyy-MM-dd HH:mm:ss \") + s + Environment.NewLine, new UTF8Encoding(true));\n                }\n                catch { /* không ghi được nhật ký thì vẫn phải in */ }\n        }\n    }\n\n    /// <summary>Biểu tượng cạnh đồng hồ.</summary>\n    class Khay : ApplicationContext\n    {\n        readonly App app;\n        readonly NotifyIcon bt;\n        readonly SynchronizationContext giaoDien;\n\n        public Khay(App app)\n        {\n            this.app = app;\n            using (new Control()) { } // tạo SynchronizationContext của WinForms cho luồng này\n            giaoDien = SynchronizationContext.Current ?? new WindowsFormsSynchronizationContext();\n            bt = new NotifyIcon { Icon = VeBieuTuong(), Visible = true, Text = \"Sổ Quầy - phần mềm in: đang kết nối\" };\n            var m = new ContextMenuStrip();\n            m.Items.Add(new ToolStripMenuItem(\"Sổ Quầy - phần mềm in \" + Chinh.BAN) { Enabled = false });\n            m.Items.Add(\"Mở nhật ký\", null, (s, e) => { try { Process.Start(Chinh.TepNhatKy); } catch (Exception x) { Chinh.NhatKy(x.Message); } });\n            m.Items.Add(\"Tắt phần mềm in\", null, (s, e) => ExitThread());\n            bt.ContextMenuStrip = m;\n            app.DoiTrangThai += duoc => giaoDien.Post(_ => { bt.Text = \"Sổ Quầy - phần mềm in: \" + (duoc ? \"đang chạy\" : \"mất kết nối\"); }, null);\n            app.BiGo += () => giaoDien.Post(_ => ExitThread(), null);\n        }\n        public void Chay() { app.BatDau(); Application.Run(this); }\n        protected override void ExitThreadCore() { bt.Visible = false; bt.Dispose(); base.ExitThreadCore(); }\n\n        static Icon VeBieuTuong()\n        {\n            using (var b = new Bitmap(32, 32))\n            {\n                using (var g = Graphics.FromImage(b))\n                using (var xanh = new SolidBrush(Color.FromArgb(39, 111, 214)))\n                {\n                    g.SmoothingMode = SmoothingMode.AntiAlias;\n                    g.FillRectangle(xanh, 2, 11, 28, 14);\n                    g.FillRectangle(Brushes.White, 8, 3, 16, 10); g.DrawRectangle(Pens.SteelBlue, 8, 3, 16, 10);\n                    g.FillRectangle(Brushes.White, 8, 18, 16, 11); g.DrawRectangle(Pens.SteelBlue, 8, 18, 16, 11);\n                }\n                return Icon.FromHandle(b.GetHicon());\n            }\n        }\n    }\n\n    static class Mang\n    {\n        public static Dictionary<string, object> Goi(string link, Dictionary<string, object> yc, int hanMs)\n        {\n            var js = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };\n            var than = Encoding.UTF8.GetBytes(js.Serialize(yc));\n            var rq = (HttpWebRequest)WebRequest.Create(link);\n            rq.Method = \"POST\";\n            rq.ContentType = \"application/json; charset=utf-8\";\n            rq.UserAgent = \"SoQuayIn/\" + Chinh.BAN;\n            rq.Timeout = rq.ReadWriteTimeout = hanMs;\n            rq.ContentLength = than.Length;\n            using (var s = rq.GetRequestStream()) s.Write(than, 0, than.Length);\n            string t;\n            using (var tl = rq.GetResponse())\n            using (var d = new StreamReader(tl.GetResponseStream(), Encoding.UTF8)) t = d.ReadToEnd();\n            if (!t.TrimStart().StartsWith(\"{\")) throw new Exception(\"App trả lời không đúng. Kiểm tra lại link app có mở được khi chưa đăng nhập Google không.\");\n            return js.Deserialize<Dictionary<string, object>>(t);\n        }\n        public static string Chu(Dictionary<string, object> d, string k) { object v; return d.TryGetValue(k, out v) && v != null ? Convert.ToString(v) : \"\"; }\n        public static bool Dung(Dictionary<string, object> d, string k) { object v; return d.TryGetValue(k, out v) && v is bool && (bool)v; }\n        public static int So(Dictionary<string, object> d, string k) { object v; return d.TryGetValue(k, out v) && v != null ? Convert.ToInt32(v) : 0; }\n    }\n\n    class ViecIn\n    {\n        public string Id, Ten, Loai, May, Kieu;\n        public int Rong, Cao;                 // khổ trang, mm\n        public List<List<string>> Trang = new List<List<string>>(); // mỗi trang gồm nhiều mảnh ảnh PNG xếp từ trên xuống\n        public DateTime Nhan = DateTime.UtcNow;\n\n        public ViecIn(Dictionary<string, object> d)\n        {\n            Id = Mang.Chu(d, \"id\"); Ten = Mang.Chu(d, \"ten\"); Loai = Mang.Chu(d, \"loai\"); May = Mang.Chu(d, \"in\"); Kieu = Mang.Chu(d, \"kieu\");\n            Rong = Mang.So(d, \"rong\"); Cao = Mang.So(d, \"cao\");\n            foreach (IEnumerable t in (IEnumerable)d[\"trang\"]) Trang.Add(t.Cast<object>().Select(x => (string)x).ToList());\n        }\n        public IEnumerable<Bitmap> DocTrang()\n        {\n            foreach (var manh in Trang)\n            {\n                var ds = manh.Select(s => { using (var m = new MemoryStream(Convert.FromBase64String(s))) using (var b = new Bitmap(m)) return new Bitmap(b); }).ToList();\n                var ca = new Bitmap(ds.Max(b => b.Width), ds.Sum(b => b.Height), PixelFormat.Format24bppRgb);\n                using (var g = Graphics.FromImage(ca))\n                {\n                    g.Clear(Color.White);\n                    int y = 0;\n                    foreach (var b in ds) { g.DrawImage(b, new Rectangle(0, y, b.Width, b.Height)); y += b.Height; b.Dispose(); }\n                }\n                yield return ca;\n            }\n        }\n    }\n\n    /// <summary>Hỏi app liên tục để nhận việc. Mỗi máy in có một hàng riêng, máy này kẹt thì máy kia vẫn in.</summary>\n    class App\n    {\n        public event Action<bool> DoiTrangThai = delegate { };\n        public event Action BiGo = delegate { };\n        readonly string link, id, khoa;\n        readonly ConcurrentDictionary<string, BlockingCollection<ViecIn>> tho = new ConcurrentDictionary<string, BlockingCollection<ViecIn>>();\n        readonly ManualResetEvent coMayIn = new ManualResetEvent(false);\n        volatile List<TinhTrang> mayIn = new List<TinhTrang>();\n\n        public App(Dictionary<string, string> c) { link = c[\"link\"]; id = c[\"id\"]; khoa = c[\"khoa\"]; }\n\n        public void BatDau()\n        {\n            Chinh.NhatKy(\"Bắt đầu chạy, bản \" + Chinh.BAN);\n            Luong(XemMayIn); Luong(HoiViec);\n        }\n        static void Luong(ThreadStart f) { new Thread(f) { IsBackground = true }.Start(); }\n\n        Dictionary<string, object> YeuCau(string viec) { return new Dictionary<string, object> { { \"viec\", viec }, { \"id\", id }, { \"khoa\", khoa }, { \"ban\", Chinh.BAN } }; }\n\n        /// <summary>Máy in mạng đang tắt có thể làm Windows trả lời chậm, nên xem tình trạng ở luồng riêng.</summary>\n        void XemMayIn()\n        {\n            for (;;)\n            {\n                try { mayIn = TinhTrang.TatCa(); } catch (Exception e) { Chinh.NhatKy(\"Không đọc được danh sách máy in: \" + e.Message); }\n                coMayIn.Set();\n                Thread.Sleep(10000);\n            }\n        }\n\n        void HoiViec()\n        {\n            coMayIn.WaitOne(15000);\n            int loi = 0;\n            for (;;)\n            {\n                try\n                {\n                    var yc = YeuCau(\"cho\");\n                    yc[\"ten\"] = Environment.MachineName;\n                    yc[\"in\"] = mayIn.Select(m => new Dictionary<string, object> { { \"t\", m.Ten }, { \"l\", m.Loi }, { \"ao\", m.Ao } }).ToList();\n                    var r = Mang.Goi(link, yc, 90000);\n                    if (Mang.Dung(r, \"go\")) { Chinh.GoBo(); BiGo(); return; }\n                    if (!Mang.Dung(r, \"ok\")) throw new Exception(Mang.Chu(r, \"loi\"));\n                    if (loi > 0) Chinh.NhatKy(\"Đã kết nối lại\");\n                    loi = 0; DoiTrangThai(true);\n                    foreach (Dictionary<string, object> d in (IEnumerable)r[\"viec\"]) Giao(new ViecIn(d));\n                }\n                catch (Exception e)\n                {\n                    if (++loi == 1) Chinh.NhatKy(\"Mất kết nối: \" + e.Message);\n                    DoiTrangThai(false);\n                    Thread.Sleep(Math.Min(30, 2 * loi) * 1000);\n                }\n            }\n        }\n\n        void Giao(ViecIn v)\n        {\n            tho.GetOrAdd(v.May, ten =>\n            {\n                var hang = new BlockingCollection<ViecIn>();\n                Luong(() => { foreach (var x in hang.GetConsumingEnumerable()) Lam(x); });\n                return hang;\n            }).Add(v);\n        }\n\n        void Lam(ViecIn v)\n        {\n            string loi;\n            try\n            {\n                // app chờ 30 giây là báo chưa in được và mời bấm In lại, nên việc kẹt quá lâu thì bỏ, không để in hai lần\n                loi = (DateTime.UtcNow - v.Nhan).TotalSeconds > 10 ? TenGoi(v.May) + \" đang bận in tờ khác.\" : MayIn.In(v, () => BaoKq(v, \"\"));\n            }\n            catch (Exception e) { loi = TenGoi(v.May) + \" báo lỗi: \" + e.Message; Chinh.NhatKy(e.ToString()); }\n            Chinh.NhatKy((loi == \"\" ? \"Đã in \" : \"Chưa in được \") + v.Ten + \" ra \" + v.May + (loi == \"\" ? \"\" : \": \" + loi));\n            BaoKq(v, loi);\n        }\n\n        /// <summary>\"Máy in XP-80C\", nhưng máy in đặt tên sẵn là \"Máy tem\" thì giữ nguyên.</summary>\n        public static string TenGoi(string may) { return may.StartsWith(\"Máy \", StringComparison.CurrentCultureIgnoreCase) ? may : \"Máy in \" + may; }\n\n        void BaoKq(ViecIn v, string loi)\n        {\n            if (v.Id == \"\") return; // đã báo rồi\n            var yc = YeuCau(\"kq\"); yc[\"ma\"] = v.Id; yc[\"loi\"] = loi;\n            v.Id = \"\";\n            for (int k = 0; k < 3; k++)\n                try { Mang.Goi(link, yc, 30000); return; }\n                catch (Exception e) { Chinh.NhatKy(\"Chưa báo được kết quả: \" + e.Message); Thread.Sleep(1000); }\n        }\n    }\n\n    /// <summary>Một máy in cài trong Windows và tình trạng hiện tại. Loi rỗng là sẵn sàng.</summary>\n    class TinhTrang\n    {\n        public string Ten, Loi;\n        public bool Ao, Nhiet;\n        static readonly ConcurrentDictionary<string, bool> nhoNhiet = new ConcurrentDictionary<string, bool>();\n\n        public static List<TinhTrang> TatCa()\n        {\n            return PrinterSettings.InstalledPrinters.Cast<string>().Select(Doc).Where(x => x != null).ToList();\n        }\n\n        public static TinhTrang Doc(string ten)\n        {\n            IntPtr h;\n            if (!Spool.OpenPrinter(ten, out h, IntPtr.Zero)) return null;\n            try\n            {\n                int can;\n                Spool.GetPrinter(h, 2, IntPtr.Zero, 0, out can);\n                if (can <= 0) return null;\n                var o = Marshal.AllocHGlobal(can);\n                try\n                {\n                    if (!Spool.GetPrinter(h, 2, o, can, out can)) return null;\n                    var p = (Spool.PRINTER_INFO_2)Marshal.PtrToStructure(o, typeof(Spool.PRINTER_INFO_2));\n                    string cong = p.pPortName ?? \"\", driver = p.pDriverName ?? \"\";\n                    return new TinhTrang\n                    {\n                        Ten = ten, Loi = ChuLoi(p.Status, p.Attributes),\n                        Ao = Regex.IsMatch(cong, @\"^(PORTPROMPT|NUL|SHRFAX|XPSPORT|FILE):\", RegexOptions.IgnoreCase) || Regex.IsMatch(ten + \"|\" + driver, @\"OneNote|Print to PDF|XPS Document|\\bFax\\b|PDF (Writer|Printer|Creator)\", RegexOptions.IgnoreCase),\n                        Nhiet = nhoNhiet.GetOrAdd(ten + \"|\" + driver, _ => LaMayNhiet(ten, driver))\n                    };\n                }\n                finally { Marshal.FreeHGlobal(o); }\n            }\n            finally { Spool.ClosePrinter(h); }\n        }\n\n        static string ChuLoi(uint s, uint thuocTinh)\n        {\n            if ((thuocTinh & 0x400) != 0 || (s & 0x80) != 0 || (s & 0x1000) != 0) return \"Đang tắt hoặc chưa cắm dây\";\n            if ((s & 0x10) != 0) return \"Hết giấy\";\n            if ((s & 0x8) != 0) return \"Kẹt giấy\";\n            if ((s & 0x400000) != 0) return \"Nắp máy đang mở\";\n            if ((s & 0x1) != 0) return \"Đang tạm dừng trong Windows\";\n            if ((s & (0x2 | 0x40 | 0x100000)) != 0) return \"Đang báo lỗi\";\n            return \"\";\n        }\n\n        /// <summary>Máy in bill dùng giấy cuộn hẹp thì nhận lệnh ESC/POS. Máy in văn phòng khổ A4 mà nhận lệnh này sẽ in ra chữ rác.</summary>\n        static bool LaMayNhiet(string ten, string driver)\n        {\n            if (Regex.IsMatch(ten + \"|\" + driver, @\"\\bPOS|XP-|xprinter|receipt|thermal|EPSON TM|Generic / Text|bixolon|\\bbill\\b\", RegexOptions.IgnoreCase)) return true;\n            try { var s = new PrinterSettings { PrinterName = ten }; int r = s.DefaultPageSettings.PaperSize.Width; return r > 0 && r <= 472; } // 120 mm\n            catch { return false; }\n        }\n    }\n\n    static class MayIn\n    {\n        /// <summary>In một việc. Trả về \"\" nếu xong, hoặc câu báo lỗi cho người ở quầy đọc.</summary>\n        public static string In(ViecIn v, Action daGui)\n        {\n            var tt = TinhTrang.Doc(v.May);\n            if (tt == null) return \"Máy tính không còn thấy \" + App.TenGoi(v.May).ToLower()[0] + App.TenGoi(v.May).Substring(1) + \".\";\n            if (tt.Loi != \"\") return App.TenGoi(v.May) + \": \" + char.ToLower(tt.Loi[0]) + tt.Loi.Substring(1) + \".\";\n            if (v.Kieu == \"tho\" || (v.Kieu == \"\" && v.Loai != \"tem\" && tt.Nhiet && !tt.Ao)) return InTho(v);\n            // máy in ảo (PDF, OneNote) còn hỏi chỗ lưu trên máy tính, không chờ được\n            if (tt.Ao) daGui();\n            return InDriver(v, tt.Ao);\n        }\n\n        static string TenLenh(ViecIn v) { return \"Sổ Quầy \" + v.Ten + \" \" + Guid.NewGuid().ToString(\"N\").Substring(0, 6); }\n\n        // ---------- gửi thẳng lệnh ESC/POS: đúng từng chấm, tự cắt giấy, không phụ thuộc cài đặt driver ----------\n        static string InTho(ViecIn v)\n        {\n            var lenh = new MemoryStream();\n            foreach (var b in v.DocTrang()) using (b) LenhEscPos(b, lenh);\n            var than = lenh.ToArray();\n            IntPtr h;\n            if (!Spool.OpenPrinter(v.May, out h, IntPtr.Zero)) return LoiWindows(\"mở máy in \" + v.May);\n            try\n            {\n                var d = new Spool.DOC_INFO_1 { pDocName = TenLenh(v), pDatatype = \"RAW\" };\n                int so = Spool.StartDocPrinter(h, 1, d);\n                // driver kiểu mới (v4) không nhận RAW\n                if (so == 0) { d.pDatatype = \"XPS_PASS\"; so = Spool.StartDocPrinter(h, 1, d); }\n                if (so == 0) return LoiWindows(\"gửi lệnh tới \" + v.May);\n                bool duoc = Spool.StartPagePrinter(h);\n                for (int i = 0; duoc && i < than.Length; )\n                {\n                    int ghi, n = Math.Min(65536, than.Length - i);\n                    var manh = new byte[n]; Buffer.BlockCopy(than, i, manh, 0, n);\n                    duoc = Spool.WritePrinter(h, manh, n, out ghi) && ghi > 0;\n                    i += ghi;\n                }\n                Spool.EndPagePrinter(h);\n                if (!duoc) { string loi = LoiWindows(\"gửi dữ liệu tới \" + v.May); Spool.SetJob(h, so, 0, IntPtr.Zero, 5); Spool.EndDocPrinter(h); return loi; }\n                Spool.EndDocPrinter(h);\n                return ChoXong(h, so, v.May);\n            }\n            finally { Spool.ClosePrinter(h); }\n        }\n\n        public static void LenhEscPos(Bitmap b, Stream ra)\n        {\n            const int DAI = 200; // chia từng dải cho máy in bộ nhớ nhỏ\n            int rongByte = (b.Width + 7) / 8;\n            var k = b.LockBits(new Rectangle(0, 0, b.Width, b.Height), ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);\n            try\n            {\n                Ghi(ra, 0x1B, 0x40); // khởi động lại máy in\n                var dong = new byte[b.Width * 3];\n                for (int y0 = 0; y0 < b.Height; y0 += DAI)\n                {\n                    int cao = Math.Min(DAI, b.Height - y0);\n                    Ghi(ra, 0x1D, 0x76, 0x30, 0, rongByte & 255, rongByte >> 8, cao & 255, cao >> 8);\n                    for (int y = y0; y < y0 + cao; y++)\n                    {\n                        Marshal.Copy(IntPtr.Add(k.Scan0, y * k.Stride), dong, 0, dong.Length);\n                        var bit = new byte[rongByte];\n                        for (int x = 0; x < b.Width; x++)\n                            if (dong[x * 3] + dong[x * 3 + 1] + dong[x * 3 + 2] < 384) bit[x >> 3] |= (byte)(0x80 >> (x & 7));\n                        ra.Write(bit, 0, rongByte);\n                    }\n                }\n                Ghi(ra, 0x1D, 0x56, 0x42, 0); // kéo giấy tới dao rồi cắt\n            }\n            finally { b.UnlockBits(k); }\n        }\n        static void Ghi(Stream s, params int[] b) { foreach (int x in b) s.WriteByte((byte)x); }\n\n        // ---------- in qua driver Windows: máy in tem, máy in văn phòng, máy in ảo ----------\n        static string InDriver(ViecIn v, bool ao)\n        {\n            var trang = v.DocTrang().ToList();\n            string ten = TenLenh(v);\n            try\n            {\n                using (var d = new PrintDocument { DocumentName = ten, PrintController = new StandardPrintController(), OriginAtMargins = false })\n                {\n                    d.PrinterSettings.PrinterName = v.May;\n                    if (!d.PrinterSettings.IsValid) return \"Máy tính không còn thấy \" + App.TenGoi(v.May).ToLower()[0] + App.TenGoi(v.May).Substring(1) + \".\";\n                    d.DefaultPageSettings.Margins = new Margins(0, 0, 0, 0);\n                    d.DefaultPageSettings.Landscape = false;\n                    d.DefaultPageSettings.PaperSize = ChonKho(d.PrinterSettings, v.Rong, v.Cao);\n                    int i = 0, daIn = 0; // trang đang in và số chấm đã in của trang đó\n                    d.PrintPage += (s, e) =>\n                    {\n                        var b = trang[i];\n                        var g = e.Graphics;\n                        float dx = g.DpiX, dy = g.DpiY;\n                        g.PageUnit = GraphicsUnit.Pixel;\n                        g.InterpolationMode = InterpolationMode.NearestNeighbor;\n                        g.PixelOffsetMode = PixelOffsetMode.Half;\n                        // ảnh vẽ 8 chấm mỗi mm, đặt giữa bề rộng giấy; gốc tọa độ của máy in nằm ở mép vùng in được\n                        float tl = 1 / 8f / 25.4f, lech = (v.Rong - b.Width / 8f) / 2 / 25.4f;\n                        float x = lech * dx - e.PageSettings.HardMarginX * dx / 100, y = -e.PageSettings.HardMarginY * dy / 100;\n                        int vua = Math.Max(8, (int)(e.PageBounds.Height / 100f * 25.4f * 8 + 4)), cao = Math.Min(b.Height - daIn, vua);\n                        g.DrawImage(b, new RectangleF((float)Math.Round(x), (float)Math.Round(y), (float)Math.Round(b.Width * tl * dx), (float)Math.Round(cao * tl * dy)), new RectangleF(0, daIn, b.Width, cao), GraphicsUnit.Pixel);\n                        daIn += cao;\n                        if (daIn >= b.Height) { i++; daIn = 0; }\n                        e.HasMorePages = i < trang.Count;\n                    };\n                    d.Print();\n                }\n                if (ao) return \"\";\n                IntPtr h;\n                if (!Spool.OpenPrinter(v.May, out h, IntPtr.Zero)) return \"\";\n                try { int so = TimLenh(h, ten); return so == 0 ? \"\" : ChoXong(h, so, v.May); }\n                finally { Spool.ClosePrinter(h); }\n            }\n            finally { trang.ForEach(b => b.Dispose()); }\n        }\n\n        /// <summary>Ưu tiên khổ có sẵn trong driver (lệch dưới 1,5 mm), không có mới dùng khổ tự đặt.</summary>\n        static PaperSize ChonKho(PrinterSettings s, int rong, int cao)\n        {\n            int r = (int)Math.Round(rong / 0.254), c = (int)Math.Round(cao / 0.254);\n            foreach (PaperSize p in s.PaperSizes) if (Math.Abs(p.Width - r) <= 6 && Math.Abs(p.Height - c) <= 6) return p;\n            return new PaperSize(\"SoQuay \" + rong + \"x\" + cao, r, c);\n        }\n\n        static int TimLenh(IntPtr h, string ten)\n        {\n            int can, n;\n            Spool.EnumJobs(h, 0, 200, 1, IntPtr.Zero, 0, out can, out n);\n            if (can <= 0) return 0;\n            var o = Marshal.AllocHGlobal(can);\n            try\n            {\n                if (!Spool.EnumJobs(h, 0, 200, 1, o, can, out can, out n)) return 0;\n                int co = Marshal.SizeOf(typeof(Spool.JOB_INFO_1));\n                for (int i = 0; i < n; i++)\n                {\n                    var j = (Spool.JOB_INFO_1)Marshal.PtrToStructure(IntPtr.Add(o, i * co), typeof(Spool.JOB_INFO_1));\n                    if (j.pDocument == ten) return (int)j.JobId;\n                }\n                return 0;\n            }\n            finally { Marshal.FreeHGlobal(o); }\n        }\n\n        /// <summary>Đợi lệnh in ra khỏi hàng chờ của Windows. Kẹt thì hủy luôn, để lát nữa máy in bật lại không tự in tờ cũ.</summary>\n        static string ChoXong(IntPtr h, int so, string may)\n        {\n            var bd = Stopwatch.StartNew();\n            while (bd.Elapsed.TotalSeconds < 18)\n            {\n                int can;\n                Spool.GetJob(h, so, 1, IntPtr.Zero, 0, out can);\n                if (can <= 0) return \"\"; // không còn trong hàng chờ: đã in xong\n                var o = Marshal.AllocHGlobal(can);\n                uint t;\n                try\n                {\n                    if (!Spool.GetJob(h, so, 1, o, can, out can)) return \"\";\n                    t = ((Spool.JOB_INFO_1)Marshal.PtrToStructure(o, typeof(Spool.JOB_INFO_1))).Status;\n                }\n                finally { Marshal.FreeHGlobal(o); }\n                if ((t & (0x80 | 0x1000)) != 0) return \"\"; // đã in\n                string loi = (t & 0x40) != 0 ? \"hết giấy\" : (t & 0x20) != 0 ? \"đang tắt hoặc chưa cắm dây\" : (t & (0x2 | 0x200 | 0x400)) != 0 ? \"đang báo lỗi\" : (t & 0x1) != 0 ? \"đang tạm dừng trong Windows\" : \"\";\n                if (loi != \"\" && bd.Elapsed.TotalSeconds > 2) { Spool.SetJob(h, so, 0, IntPtr.Zero, 5); Chinh.NhatKy(\"Lệnh in \" + so + \" ở \" + may + \" bị Windows báo mã 0x\" + t.ToString(\"X\")); return App.TenGoi(may) + \" \" + loi + \".\"; }\n                Thread.Sleep(200);\n            }\n            Spool.SetJob(h, so, 0, IntPtr.Zero, 5);\n            return App.TenGoi(may) + \" không in xong sau 18 giây nên lệnh đã được hủy. Xem máy in có bật, cắm dây và còn giấy không.\";\n        }\n\n        static string LoiWindows(string viec) { return \"Không \" + viec + \" được: \" + new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error()).Message; }\n    }\n\n    static class Spool\n    {\n        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]\n        public class DOC_INFO_1 { public string pDocName; public string pOutputFile; public string pDatatype; }\n\n        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]\n        public struct PRINTER_INFO_2\n        {\n            public string pServerName, pPrinterName, pShareName, pPortName, pDriverName, pComment, pLocation;\n            public IntPtr pDevMode;\n            public string pSepFile, pPrintProcessor, pDatatype, pParameters;\n            public IntPtr pSecurityDescriptor;\n            public uint Attributes, Priority, DefaultPriority, StartTime, UntilTime, Status, cJobs, AveragePPM;\n        }\n\n        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]\n        public struct JOB_INFO_1\n        {\n            public uint JobId;\n            public string pPrinterName, pMachineName, pUserName, pDocument, pDatatype, pStatus;\n            public uint Status, Priority, Position, TotalPages, PagesPrinted;\n            public long luc1, luc2; // SYSTEMTIME, 16 byte\n        }\n\n        const string DLL = \"winspool.drv\";\n        [DllImport(DLL, EntryPoint = \"OpenPrinterW\", CharSet = CharSet.Unicode, SetLastError = true)] public static extern bool OpenPrinter(string ten, out IntPtr h, IntPtr md);\n        [DllImport(DLL, SetLastError = true)] public static extern bool ClosePrinter(IntPtr h);\n        [DllImport(DLL, EntryPoint = \"GetPrinterW\", SetLastError = true)] public static extern bool GetPrinter(IntPtr h, int muc, IntPtr o, int co, out int can);\n        [DllImport(DLL, EntryPoint = \"StartDocPrinterW\", CharSet = CharSet.Unicode, SetLastError = true)] public static extern int StartDocPrinter(IntPtr h, int muc, [In] DOC_INFO_1 d);\n        [DllImport(DLL, SetLastError = true)] public static extern bool EndDocPrinter(IntPtr h);\n        [DllImport(DLL, SetLastError = true)] public static extern bool StartPagePrinter(IntPtr h);\n        [DllImport(DLL, SetLastError = true)] public static extern bool EndPagePrinter(IntPtr h);\n        [DllImport(DLL, SetLastError = true)] public static extern bool WritePrinter(IntPtr h, byte[] b, int n, out int ghi);\n        [DllImport(DLL, EntryPoint = \"GetJobW\", SetLastError = true)] public static extern bool GetJob(IntPtr h, int so, int muc, IntPtr o, int co, out int can);\n        [DllImport(DLL, EntryPoint = \"SetJobW\", SetLastError = true)] public static extern bool SetJob(IntPtr h, int so, int muc, IntPtr o, int lenh);\n        [DllImport(DLL, EntryPoint = \"EnumJobsW\", SetLastError = true)] public static extern bool EnumJobs(IntPtr h, int tu, int n, int muc, IntPtr o, int co, out int can, out int so);\n    }\n}\n'@\ntry {\n  $thu = Join-Path $env:LOCALAPPDATA 'SoQuayIn'\n  $exe = Join-Path $thu 'SoQuayIn.exe'\n  New-Item -ItemType Directory -Force $thu | Out-Null\n  Write-Host '1/3 Chuẩn bị phần mềm in...'\n  Get-Process SoQuayIn -ErrorAction SilentlyContinue | Stop-Process -Force\n  for ($i = 0; (Test-Path $exe) -and $i -lt 20; $i++) { try { Remove-Item $exe -Force } catch { Start-Sleep -Milliseconds 250 } }\n  Add-Type -TypeDefinition $nguon -Language CSharp -IgnoreWarnings -OutputAssembly $exe -OutputType WindowsApplication -ReferencedAssemblies System.Core, System.Drawing, System.Windows.Forms, System.Web.Extensions, System.Security\n  Write-Host '2/3 Kết nối với Sổ Quầy...'\n  $loi = (& $exe --ghep '__LINK__' '__MA__' | Out-String).Trim()\n  if ($LASTEXITCODE -ne 0) { throw $loi }\n  Write-Host '3/3 Khởi động...'\n  Start-Process $exe\n  Write-Host ''\n  Write-Host 'XONG. Bạn đóng cửa sổ này và quay lại trang Máy in để chọn máy in.' -ForegroundColor Green\n} catch {\n  Write-Host ''\n  Write-Host ('CHƯA CÀI ĐƯỢC: ' + $_.Exception.Message) -ForegroundColor Red\n  Write-Host 'Bạn chụp màn hình này lại để được hỗ trợ.'\n}\n";
