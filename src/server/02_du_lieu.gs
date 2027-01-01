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
