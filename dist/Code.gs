// File này được tạo bằng "node dev/build.js" từ src/server. Đừng sửa trực tiếp.

/**
 * Sổ Quầy: phần mềm bán hàng cho quán nước, chạy trên Google Apps Script,
 * dữ liệu nằm trong một Google Sheet.
 *
 * QUAN TRỌNG: mọi hàm toàn cục KHÔNG kết thúc bằng "_" đều gọi được từ trình duyệt
 * qua google.script.run, kể cả người chưa đăng nhập. Chỉ để công khai đúng 4 hàm:
 * doGet, api, caiDat, datLaiMatKhau. Hàm mới phải có "_" ở cuối tên.
 */
var TEN_APP = 'Sổ Quầy';
var MUI_GIO = 'Asia/Ho_Chi_Minh';
// Đổi thành true nếu muốn nhúng app vào trang khác bằng iframe (ví dụ tên miền riêng).
var CHO_NHUNG_IFRAME = false;

function doGet() {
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
function coKhoa_(viec) {
  var khoa = LockService.getScriptLock();
  if (!khoa.tryLock(20000)) throw loi_('Nhiều máy đang lưu cùng lúc, bạn thử lại sau vài giây.');
  try {
    var kq = viec();
    SpreadsheetApp.flush(); // ghi xong hẳn rồi mới nhả khóa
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
    if (lech && !m.len) ra.push({ ten: m.ten, dvt: m.dvt, tc: m.tc, tp: m.tp, gc: m.gc, sl: lech });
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
var CAU_HINH_ = { tenQuan: 60, diaChi: 120, dienThoai: 30, loiCam: 120, wifi: 60, khoGiay: 2, temRong: 3, temCao: 3, nganHang: 6, soTk: 19, tenTk: 50 };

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
  Object.keys(CAU_HINH_).forEach(function (k) {
    if (a[k] === undefined) return;
    var v = chu_(a[k], CAU_HINH_[k]), x = doc_('CauHinh').filter(function (c) { return c.khoa === k; })[0];
    if (k === 'khoGiay') v = v === '58' ? '58' : '80';
    if (x) { x.giaTri = v; sua_('CauHinh', x); } else them_('CauHinh', { khoa: k, giaTri: v });
  });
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
  CacheService.getScriptCache().removeAll(['props', 'tk', 'bv', 'cv']);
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
