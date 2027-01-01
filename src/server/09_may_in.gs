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
