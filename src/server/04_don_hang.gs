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
