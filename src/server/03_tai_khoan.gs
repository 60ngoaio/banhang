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
