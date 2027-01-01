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
