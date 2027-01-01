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
