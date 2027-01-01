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
