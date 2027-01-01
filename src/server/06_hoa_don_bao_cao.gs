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
/** Quản lý sửa số lượng, giảm giá, tiền khách đưa. a.mon = [{id, sl}] */
function suaHoaDon_(a, u) {
  var t = timHoaDon_(a.id, a.rev), o = t.o, truoc = o.thanhTien + 'đ: ' + o.moTa, sl = {};
  (a.mon || []).forEach(function (x) { sl[x.id] = soLuong_(x.sl); });
  var mon = monCua_(o);
  mon.forEach(function (m) { if (sl[m.id] !== undefined) m.sl = sl[m.id]; });
  mon = mon.filter(function (m) { return m.sl > 0 || (!o.thuLuc && m.bep > 0 && !m.len); });
  o.giam = tien_(a.giam);
  if (!datMon_(o, mon)) throw loi_('Hóa đơn phải còn ít nhất một món. Muốn bỏ hẳn, bạn dùng Xóa.');
  if (o.thuLuc) {
    var dua = tien_(a.khachDua) || o.thanhTien;
    if (dua < o.thanhTien) throw loi_('Khách đưa chưa đủ tiền.');
    o.daThu = o.thanhTien;
    o.khachDua = dua;
    o.tienThoi = dua - o.thanhTien;
  }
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
