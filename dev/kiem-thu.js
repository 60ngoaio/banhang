// Kiểm thử phần máy chủ: node --test dev/kiem-thu.js
const test = require('node:test'), assert = require('node:assert/strict');
const ma = require('./build')()['Code.gs'], moiTruong = require('./gas-gia-lap');

function moi() {
  const m = moiTruong(ma);
  m.ctx.caiDat();
  const mk = m.nhatKy.join('\n').match(/Mật khẩu: (\S+)/)[1];
  const ql = m.goi('dangNhap', { tenDN: 'admin', matKhau: mk }).data.token;
  const ok = (fn, a, t = ql) => { const r = m.goi(fn, a, t); assert.ok(r.ok, fn + ': ' + r.error); return r.data; };
  const loi = (fn, a, t = ql) => { const r = m.goi(fn, a, t); assert.ok(!r.ok, fn + ' đáng lẽ phải báo lỗi'); return r; };
  ok('luuTaiKhoan', { tenDN: 'nv1', ten: 'Nhân viên 1', vaiTro: 'nhanvien', matKhau: 'matkhau1' });
  const nv = m.goi('dangNhap', { tenDN: 'nv1', matKhau: 'matkhau1' }).data.token;
  const kd = ok('khoiDong'), ban = t => kd.dm.dsBan.find(b => b.ten === t).id, sp = t => kd.dm.sanPham.find(s => s.ten === t).id;
  const mo = (t, ds, them = {}) => ok('luuDon', { banId: ban(t), mon: ds.map(([ten, sl, x]) => ({ sp: sp(ten), sl, ...x })), ...them }, nv);
  const don = () => ok('dongBo', { bv: '', cv: '' }).ban.don;
  const goiThu = (d, khachDua) => ({ id: d.id, rev: d.rev, giam: d.giam, baoBep: true, mon: d.mon.map(x => ({ id: x.id, sl: x.sl })), thu: { khachDua } });
  const thu = (d, khachDua) => ok('luuDon', goiThu(d, khachDua), nv).don;
  return { m, ql, nv, ok, loi, kd, ban, sp, mo, don, mk, thu, goiThu };
}

test('chỉ 5 hàm công khai gọi được từ trình duyệt', () => {
  const { m } = moi();
  const ham = [...ma.matchAll(/^function\s+([A-Za-z0-9_]+)/gm)].map(x => x[1]).filter(x => !x.endsWith('_'));
  assert.deepEqual(ham.sort(), ['api', 'caiDat', 'datLaiMatKhau', 'doGet', 'doPost']);
  m.phien.active = '';
  assert.throws(() => m.ctx.caiDat(), /chủ app/);
  assert.throws(() => m.ctx.datLaiMatKhau(), /chủ app/);
});

test('đăng nhập, phiên giả, khóa tài khoản', () => {
  const { m, ql, nv, ok, loi } = moi();
  assert.ok(!m.goi('dangNhap', { tenDN: 'admin', matKhau: 'sai' }).ok);
  assert.ok(!m.goi('dangNhap', { tenDN: 'khong-co', matKhau: 'sai' }).ok);
  for (const t of ['', 'a.b.c.d', ql.slice(0, -1) + (ql.endsWith('0') ? '1' : '0'), undefined]) assert.equal(m.goi('khoiDong', {}, t).code, 'DANG_NHAP');
  assert.equal(m.goi('constructor', {}, ql).ok, false);
  const id = ok('taiKhoan').find(x => x.tenDN === 'nv1').id;
  ok('luuTaiKhoan', { id, tenDN: 'nv1', ten: 'NV', vaiTro: 'nhanvien', khoa: true });
  assert.equal(loi('khoiDong', {}, nv).code, 'DANG_NHAP');
  for (let i = 0; i < 9; i++) m.goi('dangNhap', { tenDN: 'admin', matKhau: 'sai' });
  assert.match(m.goi('dangNhap', { tenDN: 'admin', matKhau: 'sai' }).error, /quá nhiều/);
  assert.ok(!JSON.stringify(ok('taiKhoan')).includes('bam'));
});

test('nhân viên chỉ dùng được trang bán hàng', () => {
  const { m, loi, nv, ok } = moi();
  const quanLy = vmKeys(m, x => x.quanLy);
  assert.ok(quanLy.length >= 20);
  for (const fn of quanLy) assert.match(loi(fn, {}, nv).error, /quản lý/);
  assert.equal(ok('khoiDong', {}, nv).dm.sanPham[0].giaVon, undefined);
  function vmKeys(m, loc) { return Object.keys(m.ctx.API_).filter(k => loc(m.ctx.API_[k])); }
});

test('gọi món: giá lấy ở máy chủ, topping không cộng tiền, phiếu pha chế chỉ in phần mới', () => {
  const t = moi();
  let r = t.mo('1', [['Cà phê sữa', 2, { tc: 'Đá', tp: ['Kem muối'], gia: 1 }], ['Trà sen', 1]], { baoBep: true, giam: 4000 });
  assert.equal(r.don.so, '001');
  assert.equal(r.don.tong, 74000);
  assert.equal(r.don.thanhTien, 70000);
  assert.deepEqual(r.phieu.map(p => [p.ten, p.sl]), [['Cà phê sữa', 2], ['Trà sen', 1]]);
  const [cf, tra] = r.don.mon;
  r = t.ok('luuDon', { id: r.don.id, rev: r.don.rev, baoBep: true, mon: [{ id: cf.id, sl: 3 }, { sp: t.sp('Nước suối'), sl: 1 }] }, t.nv);
  assert.deepEqual(r.phieu.map(p => [p.ten, p.sl]), [['Cà phê sữa', 1], ['Nước suối', 1], ['Trà sen', -1]]);
  assert.equal(r.don.mon.length, 2);
  assert.equal(t.loi('luuDon', { id: r.don.id, rev: 1, mon: [] }, t.nv).code, 'CU');
  assert.match(t.loi('luuDon', { banId: t.ban('1'), mon: [{ sp: t.sp('Trà sen'), sl: 1 }] }, t.nv).error, /vừa có khách/);
  assert.match(t.loi('luuDon', { banId: t.ban('2'), mon: [{ sp: t.sp('Trà sen'), sl: 1, tp: ['Hạt dẻ'] }] }, t.nv).error, /không có topping/);
  assert.match(t.loi('luuDon', { banId: t.ban('2'), mon: [] }, t.nv).error, /chưa có món/);
});

test('món đã lên: nhân viên không bớt được, quản lý thì được', () => {
  const t = moi(), { don } = t.mo('1', [['Trà sen', 2], ['Nước suối', 1]]);
  t.ok('lenMon', { id: don.id, monId: don.mon[0].id, len: 1 }, t.nv);
  const d = t.don()[0], a = { id: d.id, rev: d.rev, mon: [{ id: d.mon[1].id, sl: 1 }] };
  assert.match(t.loi('luuDon', a, t.nv).error, /chỉ quản lý/);
  assert.equal(t.ok('luuDon', a).don.mon.length, 1);
});

test('thu tiền: phải báo pha chế trước, không nhập khách đưa thì tính là đưa đủ', () => {
  const t = moi(); let d = t.mo('1', [['Trà sen', 1], ['Nước suối', 2]]).don;
  const mon = them => d.mon.map(x => ({ id: x.id, sl: x.sl + (them || 0) })), goi = (m, them) => ({ id: d.id, rev: d.rev, mon: m, ...them });
  assert.match(t.loi('luuDon', goi(mon(), { thu: {} }), t.nv).error, /Pha chế trước/);
  assert.equal(t.don()[0].thuLuc, '');
  d = t.ok('luuDon', goi(mon(), { baoBep: 1 }), t.nv).don;
  assert.match(t.loi('luuDon', goi(mon(1), { thu: {} }), t.nv).error, /Pha chế trước/, 'đổi số lượng sau khi báo');
  assert.match(t.loi('luuDon', goi(mon().slice(1), { thu: {} }), t.nv).error, /Pha chế trước/, 'bỏ món sau khi báo');
  const r = t.ok('luuDon', goi(mon(), { thu: {} }), t.nv).don;
  assert.deepEqual([r.khachDua, r.tienThoi, r.daThu], [50000, 0, 50000]);
});

test('hình thức thanh toán: mặc định tiền mặt, chuyển khoản thì tính đúng số tiền', () => {
  const t = moi(), thu = (b, them) => t.mo(b, [['Trà sen', 1]], { baoBep: true, thu: them }).don;
  const xem = d => [d.hinhThuc, d.khachDua, d.tienThoi, d.daThu];
  assert.equal(t.mo('4', [['Trà sen', 1]]).don.hinhThuc, '');
  assert.deepEqual(xem(thu('1', { khachDua: 50000 })), ['Tiền mặt', 50000, 20000, 30000]);
  const d = thu('2', { khachDua: 50000, hinhThuc: 'Chuyển khoản' });
  assert.deepEqual(xem(d), ['Chuyển khoản', 30000, 0, 30000]);
  assert.equal(thu('3', { hinhThuc: '<b>lạ</b>' }).hinhThuc, 'Tiền mặt');
  // quản lý sửa lại sau khi đã trả bàn
  t.ok('traBan', { banId: t.ban('2'), chac: 1 });
  let r = t.ok('suaHoaDon', { id: d.id, rev: d.rev, giam: 0, khachDua: 100000, hinhThuc: 'Tiền mặt' });
  assert.deepEqual(xem(r), ['Tiền mặt', 100000, 70000, 30000]);
  r = t.ok('suaHoaDon', { id: r.id, rev: r.rev, giam: 0, hinhThuc: 'Chuyển khoản' });
  r = t.ok('suaHoaDon', { id: r.id, rev: r.rev, giam: 1000 });
  assert.deepEqual(xem(r), ['Chuyển khoản', 29000, 0, 29000], 'không gửi hình thức thì giữ nguyên');
});

test('sheet tạo từ bản cũ, chưa có cột hình thức thanh toán', () => {
  const t = moi(), ds = Object.values(t.m.files)[0].ds, cot = ds.DonMo.o[0].length;
  const cu = t.mo('1', [['Trà sen', 1]], { baoBep: true, thu: {} }).don;
  for (const k of ['DonMo', 'HoaDon']) ds[k].o.forEach(d => { d.length = cot - 1; });
  t.m.ctx.BANG_ = {};
  assert.equal(t.don()[0].hinhThuc, '');
  t.ok('luuCauHinh', { nganHang: '970436', soTk: '0123456789', tenTk: 'QUAN THU' });
  for (const k of ['DonMo', 'HoaDon']) assert.equal(ds[k].o[0][cot - 1], 'hinhThuc');
  t.ok('traBan', { banId: t.ban('1'), chac: 1 });
  const n = t.ok('hoaDon', { tu: cu.ngay, den: cu.ngay });
  assert.deepEqual([n.length, n[0].thanhTien, n[0].mon.length], [1, 30000, 1]);
});

test('tài khoản nhận chuyển khoản', () => {
  const t = moi(), xem = () => { const c = t.ok('khoiDong', {}, t.nv).dm.cauHinh; return [c.nganHang, c.soTk, c.tenTk]; };
  assert.deepEqual(xem(), ['', '', '']);
  t.ok('luuCauHinh', { nganHang: '970436', soTk: ' 0123 456.789 ', tenTk: 'Nguyễn Thị Đẹp' });
  assert.deepEqual(xem(), ['970436', '0123456789', 'NGUYEN THI DEP'], 'giữ số 0 đầu, bỏ dấu tên');
  const du = { nganHang: '970436', soTk: '0123456789', tenTk: 'A' };
  for (const [sai, loi] of [[{ nganHang: '' }, /ngân hàng/], [{ nganHang: 'abc' }, /ngân hàng/], [{ soTk: '12' }, /4 đến 19/], [{ soTk: '1'.repeat(20) }, /4 đến 19/], [{ soTk: '12<b>45' }, /4 đến 19/], [{ tenTk: ' ' }, /tên chủ/]])
    assert.match(t.loi('luuCauHinh', { ...du, ...sai }).error, loi);
  t.ok('luuCauHinh', { tenQuan: 'Quán A' });
  assert.equal(xem()[1], '0123456789', 'lưu mục khác không làm mất tài khoản');
  t.ok('luuCauHinh', { nganHang: '', soTk: '', tenTk: '' });
  assert.deepEqual(xem(), ['', '', '']);
  assert.match(t.loi('luuCauHinh', du, t.nv).error, /quản lý/);
});

test('mã QR chuyển khoản đúng chuẩn VietQR', () => {
  const ma = ['1_chung.js', '2_ma_qr.js'].map(f => require('fs').readFileSync(__dirname + '/../src/ui/' + f, 'utf8'));
  const c = require('vm').createContext({});
  require('vm').runInContext(ma[0].match(/^const khongDau = .*$/m)[0] + ma[1] + ';this.T = { noiDungQr, bangQr, chuNganHang, NGAN_HANG };', c);
  const s = c.T.noiDungQr({ nganHang: '970436', soTk: '0123456789' }, 45000, '001 QUAN THU');
  assert.equal(s, '00020101021238540010A00000072701240006970436011001234567890208QRIBFTTA53037045405450005802VN62160812001 QUAN THU6304C32C');
  // bảng ô đã đối chiếu từng ô với thư viện qrcode
  const o = c.T.bangQr(s);
  assert.equal(o.length, 45);
  assert.equal(require('crypto').createHash('sha256').update(o.map(d => d.map(Number).join('')).join('')).digest('hex').slice(0, 16), 'a353fd0a8066c072');
  assert.throws(() => c.T.bangQr('x'.repeat(214)), /quá dài/);
  assert.equal(c.T.chuNganHang('001 Ngoài Đường – quán "đẹp" nhất phố', 25), '001 NGOAI DUONG QUAN DEP');
  assert.ok(c.T.NGAN_HANG.every(([ma]) => /^\d{6}$/.test(ma)) && new Set(c.T.NGAN_HANG.map(x => x[0])).size === c.T.NGAN_HANG.length);
});

test('khổ tem dán ly', () => {
  const t = moi(), kho = () => { const c = t.ok('khoiDong').dm.cauHinh; return [Number(c.temRong), Number(c.temCao)]; };
  assert.deepEqual(kho(), [50, 30]);
  t.ok('luuCauHinh', { tenQuan: 'A', temRong: '40', temCao: '25' });
  assert.deepEqual(kho(), [40, 25]);
  for (const sai of ['', '0', '999', 'abc']) assert.match(t.loi('luuCauHinh', { tenQuan: 'B', temRong: sai }).error, /15 đến 150/);
  assert.equal(t.ok('khoiDong').dm.cauHinh.tenQuan, 'A');
  assert.match(t.loi('luuCauHinh', { temRong: 40 }, t.nv).error, /quản lý/);
});

test('trả bàn: chưa thanh toán thì chặn, còn món chưa lên thì hỏi lại', () => {
  const t = moi(), { don } = t.mo('1', [['Trà sen', 1]]), b = t.ban('1');
  assert.match(t.loi('traBan', { banId: b }, t.nv).error, /chưa thanh toán/);
  assert.match(t.loi('luuDon', t.goiThu(don, 1000), t.nv).error, /chưa đủ/);
  const p = t.thu(don, 50000);
  assert.equal(p.tienThoi, 20000);
  assert.match(t.loi('luuDon', t.goiThu(p), t.nv).error, /đã được thanh toán/);
  assert.match(t.loi('luuDon', { banId: b, mon: [{ sp: t.sp('Trà sen'), sl: 1 }] }, t.nv).error, /đã được thanh toán/);
  assert.match(t.loi('luuDon', { id: p.id, rev: p.rev, mon: [] }, t.nv).error, /đã được thanh toán/);
  assert.equal(t.loi('traBan', { banId: b }, t.nv).code, 'CHUA_LEN');
  t.ok('traBan', { banId: b, chac: 1 }, t.nv);
  assert.equal(t.don().length, 0);
  assert.equal(t.ok('hoaDon', { tu: p.ngay, den: p.ngay })[0].so, '001');
  assert.equal(t.mo('1', [['Trà sen', 1]]).don.so, '002');
});

test('chuyển bàn chỉ sang bàn trống', () => {
  const t = moi();
  t.mo('1', [['Trà sen', 1]]); t.mo('2', [['Nước suối', 1]]);
  assert.match(t.loi('chuyenBan', { banId: t.ban('1'), sangId: t.ban('2') }, t.nv).error, /đang có khách/);
  t.ok('chuyenBan', { banId: t.ban('1'), sangId: t.ban('7') }, t.nv);
  const d = t.don().find(x => x.ban === '7');
  assert.equal(d.khuVuc, 'Sân');
  assert.ok(!t.don().some(x => x.ban === '1'));
});

test('gộp bàn: cùng chưa thanh toán thì nhập một bill', () => {
  const t = moi();
  t.mo('1', [['Trà sen', 1]], { giam: 1000 }); t.mo('2', [['Nước suối', 2]], { giam: 500 });
  assert.match(t.loi('gopBan', { banId: t.ban('1'), sangId: t.ban('3') }, t.nv).error, /đang trống/);
  t.ok('gopBan', { banId: t.ban('1'), sangId: t.ban('2') }, t.nv);
  const ds = t.don();
  assert.equal(ds.length, 1);
  assert.deepEqual([ds[0].so, ds[0].ban, ds[0].tong, ds[0].giam], ['002', '2', 50000, 1500]);
});

test('gộp bàn: một bên đã thanh toán thì giữ nguyên hai bill', () => {
  for (const daTra of [0, 1]) {
    const t = moi(), d = [t.mo('1', [['Trà sen', 1]]).don, t.mo('2', [['Nước suối', 2]]).don];
    t.thu(d[daTra]);
    t.ok('gopBan', { banId: t.ban('1'), sangId: t.ban('2') }, t.nv);
    const ds = t.don();
    assert.equal(ds.length, 2);
    assert.ok(ds.every(x => x.ban === '2'));
    assert.equal(ds.find(x => !x.thuLuc).thanhTien, d[1 - daTra].thanhTien);
    assert.equal(ds.find(x => x.thuLuc).thanhTien, d[daTra].thanhTien);
    assert.match(t.loi('traBan', { banId: t.ban('2'), chac: 1 }, t.nv).error, /chưa thanh toán/);
  }
});

test('chuyển món chỉ sang bàn có khách chưa thanh toán', () => {
  const t = moi(), a = t.mo('1', [['Trà sen', 3], ['Nước suối', 1]]).don, b = t.mo('2', [['Cà phê đen', 1]]).don;
  const c = t.mo('3', [['Cà phê đen', 1]]).don;
  t.thu(c);
  const q = (ban, sl) => ({ id: a.id, rev: a.rev, monId: a.mon[0].id, sangId: t.ban(ban), sl });
  assert.match(t.loi('chuyenMon', q('4', 1), t.nv).error, /chưa thanh toán/);
  assert.match(t.loi('chuyenMon', q('3', 1), t.nv).error, /chưa thanh toán/);
  assert.match(t.loi('chuyenMon', q('2', 4), t.nv).error, /Số lượng/);
  t.ok('chuyenMon', q('2', 2), t.nv);
  let ds = t.don();
  assert.equal(ds.find(x => x.id === a.id).thanhTien, 40000);
  assert.equal(ds.find(x => x.id === b.id).thanhTien, 78000);
  // chuyển hết món thì bàn cũ trống
  for (let d; (d = t.don().find(x => x.id === a.id));) t.ok('chuyenMon', { id: d.id, rev: d.rev, monId: d.mon[0].id, sangId: t.ban('2'), sl: d.mon[0].sl }, t.nv);
  assert.equal(t.don().find(x => x.id === b.id).thanhTien, 118000);
});

test('hủy bill: nhân viên chỉ hủy được bill chưa báo pha chế', () => {
  const t = moi(), a = t.mo('1', [['Trà sen', 1]]).don, b = t.mo('2', [['Trà sen', 1]], { baoBep: true }).don;
  t.ok('huyDon', { id: a.id, rev: a.rev }, t.nv);
  assert.match(t.loi('huyDon', { id: b.id, rev: b.rev }, t.nv).error, /chỉ quản lý/);
  t.ok('huyDon', { id: b.id, rev: b.rev });
  assert.equal(t.don().length, 0);
});

test('hóa đơn và báo cáo', () => {
  const t = moi(), a = t.mo('1', [['Trà sen', 2]], { baoBep: true, thu: { khachDua: 100000 } }).don, n = a.ngay;
  t.mo('2', [['Nước suối', 1]]);
  t.ok('lenMon', { id: a.id, monId: a.mon[0].id, len: 1 }, t.nv);
  t.ok('traBan', { banId: t.ban('1') }, t.nv);
  let r = t.ok('baoCao', { tu: n, den: n });
  assert.deepEqual([r.doanhSo, r.daThu, r.chuaThu, r.soBill, r.soMon, r.cot.length], [70000, 60000, 10000, 2, 2, 24]);
  let h = t.ok('hoaDon', { tu: n, den: n }).find(x => x.id === a.id);
  h = t.ok('suaHoaDon', { id: h.id, rev: h.rev, mon: [{ id: h.mon[0].id, sl: 1 }], giam: 0, khachDua: 50000 });
  assert.deepEqual([h.thanhTien, h.daThu, h.tienThoi], [30000, 30000, 20000]);
  assert.equal(t.loi('suaHoaDon', { id: h.id, rev: 0, mon: [] }).code, 'CU');
  t.ok('xoaHoaDon', { id: h.id, rev: h.rev });
  r = t.ok('baoCao', { tu: '2026-12-01', den: '2027-02-01' });
  assert.equal(r.cot.length, 63);
  assert.equal(t.ok('hoaDon', { tu: n, den: n }).length, 1);
  const nk = Object.values(t.m.files)[0].ds.NhatKy.o.slice(1).map(x => x[2]);
  assert.deepEqual(nk, ['Sửa hóa đơn', 'Xóa hóa đơn']);
});

test('lương = giờ × lương/giờ − (tạm ứng − đã trả), đổi lương không ảnh hưởng tháng trước', () => {
  const t = moi();
  let r = t.ok('luuNhanVien', { thang: '2027-01', ten: 'Nhân viên A', luongGio: 18000, sdt: '0900000555', ngaySinh: '2000-02-03' });
  const nv = r.nhanVien[0];
  assert.deepEqual([nv.sdt, nv.ngaySinh], ['0900000555', '2000-02-03']);
  t.ok('luuGioCong', { nvId: nv.id, ngay: '2027-01-02', gio: '7,5', loai: 'Đi làm' });
  t.ok('luuGioCong', { nvId: nv.id, ngay: '2027-02-02', gio: 10 });
  t.ok('luuTamUng', { nvId: nv.id, ngay: '2027-01-05', soTien: 100000, daTra: 40000 });
  t.ok('luuLuongGio', { thang: '2027-02', ds: [{ nvId: nv.id, luongGio: 20000 }] });
  const th = m => { const x = t.ok('bangLuong', { thang: m }).nhanVien[0]; return [x.tongGio, x.tienCong, x.tamUng, x.thucLinh]; };
  assert.deepEqual(th('2027-01'), [7.5, 135000, 60000, 75000]);
  assert.deepEqual(th('2027-02'), [10, 200000, 0, 200000]);
  assert.equal(t.ok('baoCao', { tu: '2027-01-01', den: '2027-02-28' }).luong, 335000);
  assert.ok(!t.m.goi('luuGioCong', { nvId: nv.id, ngay: '2027-01-02', gio: 25 }, t.ql).ok);
});

test('danh mục: đổi tên lan sang sản phẩm, chặn công thức, nhập hàng loạt', () => {
  const t = moi(), tim = (r, ten) => r.sanPham.find(s => s.ten === ten);
  const id = (l, n) => t.kd.dm.danhMuc.find(d => d.loai === l && d.ten === n).id;
  let r = t.ok('luuDanhMuc', { id: id('topping', 'Kem muối'), loai: 'topping', ten: 'Kem, mặn' });
  assert.equal(tim(r, 'Cà phê sữa').topping, 'Thạch cà phê, Kem mặn');
  r = t.ok('xoaDanhMuc', { id: id('tuychon', 'Nóng') });
  assert.equal(tim(r, 'Cà phê đen').tuyChon, 'Đá');
  assert.match(t.loi('xoaDanhMuc', { id: id('khuvuc', 'Sân') }).error, /còn bàn/);
  const x = t.ok('nhapSanPham', { ds: [{ ten: '=HYPERLINK("x")', giaBan: 1000, nhom: 'Mới', dvt: 'ly' }, { ten: 'trà sen', giaBan: 1 }] });
  assert.deepEqual([x.them, x.boQua], [1, 1]);
  const s = x.dm.sanPham.at(-1);
  assert.deepEqual([s.ten, s.nhom, s.dvt], ['HYPERLINK("x")', 'Mới', 'Ly']);
  assert.match(t.loi('luuSanPham', { ten: 'Trà Sen' }).error, /Đã có/);
  assert.match(t.loi('luuSanPham', { ten: 'Z', anh: 'javascript:alert(1)' }).error, /Ảnh/);
});

test('máy khách hỏi định kỳ không đọc Sheet khi chưa có gì mới', () => {
  const t = moi(), kd = t.ok('khoiDong', {}, t.nv), truoc = t.m.dem.doc;
  const r = t.ok('dongBo', { bv: kd.ban.bv, cv: kd.dm.cv }, t.nv);
  assert.deepEqual([r.ban, r.dmMoi, t.m.dem.doc - truoc], [null, false, 0]);
  t.mo('1', [['Trà sen', 1]]);
  assert.equal(t.ok('dongBo', { bv: kd.ban.bv, cv: kd.dm.cv }, t.nv).ban.don.length, 1);
});

test('chạy lại caiDat không mất dữ liệu, datLaiMatKhau đổi được mật khẩu', () => {
  const t = moi();
  t.mo('1', [['Trà sen', 1]]);
  t.m.ctx.caiDat();
  assert.equal(t.don().length, 1);
  t.m.ctx.datLaiMatKhau();
  assert.ok(!t.m.goi('dangNhap', { tenDN: 'admin', matKhau: t.mk }).ok);
  const mk = t.m.nhatKy.at(-1).match(/mới: (\S+)/)[1];
  assert.ok(t.m.goi('dangNhap', { tenDN: 'admin', matKhau: mk }).ok);
});

// ---------- in thẳng ra máy in ----------
const PNG1 = 'iVBORw0KGgo' + 'A'.repeat(40);
function coMayIn(ten = 'QUAY-1') {
  const x = moi(), may = yc => JSON.parse(x.m.ctx.doPost({ postData: { contents: JSON.stringify(yc) } }).chu);
  const ma = () => x.ok('taoBoCai').than.match(/caidat=(\w+)/)[1];
  const r = may({ viec: 'ghep', ma: ma(), ten, ban: '1.0.0' }); assert.ok(r.ok, r.loi);
  const k = { id: r.id, khoa: r.khoa }, hoi = (them = {}) => may({ viec: 'cho', ...k, ban: '1.0.0', in: [{ t: 'XP-80C', l: '', ao: false }], ...them });
  hoi();
  x.ok('luuCauHinh', { inBill: k.id + ':XP-80C', inTem: k.id + ':Tem' });
  return { ...x, may, ma, k, hoi, gui: (them = {}, t = x.nv) => x.ok('guiIn', { loai: 'bill', ten: 'bill 001', rong: 80, cao: 190, trang: [[PNG1]], ...them }, t) };
}

test('bộ cài phần mềm in: mã dùng một lần, hết hạn sau 60 phút, chỉ quản lý lấy được', () => {
  const { m, nv, ok, loi, may, ma } = coMayIn(), tai = k => m.ctx.doGet({ parameter: { caidat: k } }).chu;
  loi('taoBoCai', {}, nv); loi('mayIn', {}, nv); loi('goMay', { id: 'x' }, nv);
  const a = ma(), bo = tai(a);
  assert.ok(bo.includes(`--ghep 'http://localhost/exec' '${a}'`) && bo.includes('namespace SoQuayIn') && !bo.includes('__NGUON__'));
  assert.match(bo, /@'\n\/\/ Phần mềm in[\s\S]+\n'@\n/);
  assert.ok(may({ viec: 'ghep', ma: a, ten: 'B' }).ok);
  assert.match(may({ viec: 'ghep', ma: a, ten: 'C' }).loi, /đã dùng rồi/);
  assert.match(tai(a), /^Write-Host/); assert.match(tai("x'; rm"), /^Write-Host/);
  const b = ma(); m.gio.lech += 61 * 60000;
  assert.equal(may({ viec: 'ghep', ma: b, ten: 'C' }).ok, false);
  assert.equal(may({ viec: 'ghep', ten: 'C' }).ok, false);
  assert.deepEqual(ok('mayIn').may.map(x => [x.ten, x.song]), [['QUAY-1', false], ['B', false]]);
});

test('gửi lệnh in: máy tính nhận đúng nội dung một lần, báo kết quả về', () => {
  const { m, ok, may, k, hoi, gui } = coMayIn();
  assert.deepEqual(ok('mayIn').may[0].in, [{ t: 'XP-80C', l: '', ao: 0 }]);
  const dai = 'iVBOR' + 'B'.repeat(250000), g = gui({ trang: [[PNG1, dai], [PNG1]] }), r = hoi();
  assert.equal(r.viec.length, 1);
  assert.deepEqual([r.viec[0].id, r.viec[0].in, r.viec[0].loai, r.viec[0].rong, r.viec[0].cao], [g.id, 'XP-80C', 'bill', 80, 190]);
  assert.deepEqual(r.viec[0].trang, [[PNG1, dai], [PNG1]]);
  assert.deepEqual(hoi().viec, []); // không giao lại lần hai
  may({ viec: 'kq', ...k, ma: g.id, loi: '' });
  assert.deepEqual(ok('xemIn', g), { xong: true });
  const h = gui(); hoi(); may({ viec: 'kq', ...k, ma: h.id, loi: 'Máy in XP-80C: hết giấy.' });
  assert.deepEqual(ok('xemIn', h), { loi: 'Máy in XP-80C: hết giấy.' });
  // việc tới trong lúc máy tính đang chờ thì được giao ngay trong lượt hỏi đó
  let moiGui; m.gio.khiNgu = () => { m.gio.khiNgu = null; moiGui = gui(); };
  assert.deepEqual(hoi().viec.map(v => v.id), [moiGui.id]);
});

test('máy tính tắt: báo ngay, lệnh đã báo hỏng không bao giờ tự in về sau', () => {
  const { m, ok, loi, hoi, gui, may, k } = coMayIn();
  const g = gui(); // vừa gửi xong thì máy tính mất điện
  assert.match(ok('xemIn', g).loi, /không trả lời/);
  assert.deepEqual(hoi().viec, []);
  const h = gui(); hoi(); // nhận rồi nhưng im luôn
  let r; do r = ok('xemIn', h); while (r.cho); assert.match(r.loi, /chưa báo lại/);
  const c = gui(); m.gio.lech += 61000; assert.deepEqual(hoi().viec, []); assert.ok(ok('xemIn', c).loi);
  m.gio.lech += 60000;
  assert.match(loi('guiIn', { loai: 'bill', ten: 'x', rong: 80, cao: 100, trang: [[PNG1]] }).error, /QUAY-1 đang tắt/);
  assert.equal(ok('mayIn').may[0].song, false);
  assert.equal(may({ viec: 'cho', id: k.id, khoa: 'sai' }).go, true);
  for (const viec of ['constructor', '', undefined]) assert.equal(may({ viec }).ok, false);
});

test('gửi in sai nội dung hoặc chưa chọn máy in thì bị từ chối', () => {
  const { loi } = coMayIn(), dung = { loai: 'bill', ten: 'x', rong: 80, cao: 100, trang: [[PNG1]] };
  for (const sai of [{ loai: 'constructor' }, { trang: [] }, { trang: [[]] }, { trang: ['a'] }, { trang: [['<svg>']] }, { cao: 0 }, { rong: 'x' }, { trang: [['iVBOR' + 'A'.repeat(2e6)]] }]) loi('guiIn', { ...dung, ...sai });
  assert.match(loi('guiIn', { ...dung, loai: 'bep' }).error, /Chưa chọn máy in/);
});

test('cấu hình máy in: kiểm tra giá trị, nhóm in tem đổi tên theo, gỡ máy thì quay về in trình duyệt', () => {
  const { m, ql, ok, loi, hoi, may, k, ma, kd } = coMayIn();
  loi('luuCauHinh', { inBill: 'khongco:XP-80C' }); loi('luuCauHinh', { kieuBill: 'bay' });
  let c = ok('luuCauHinh', { nhomTem: 'Cà phê, Trà, Không có', temTuDong: true, kieuBill: 'driver' }).cauHinh;
  assert.deepEqual([c.nhomTem, c.temTuDong, c.kieuBill], ['Cà phê, Trà', '1', 'driver']);
  const nhom = t => kd.dm.danhMuc.find(x => x.loai === 'nhom' && x.ten === t).id;
  assert.equal(ok('luuDanhMuc', { loai: 'nhom', id: nhom('Trà'), ten: 'Trà lạnh' }).cauHinh.nhomTem, 'Cà phê, Trà lạnh');
  assert.equal(ok('xoaDanhMuc', { id: nhom('Cà phê') }).cauHinh.nhomTem, 'Trà lạnh');
  // cài lại trên cùng máy tính: giữ nguyên máy in đã chọn, khóa cũ hết dùng được
  const r = may({ viec: 'ghep', ma: ma(), ten: 'QUAY-1', cu: k }); assert.equal(r.id, k.id); assert.equal(hoi().go, true);
  const k2 = { id: r.id, khoa: r.khoa }; assert.ok(may({ viec: 'cho', ...k2 }).ok); assert.equal(ok('mayIn').may.length, 1);
  c = ok('goMay', { id: k.id }).cauHinh; assert.deepEqual([c.inBill, c.inTem], ['', '']);
  assert.equal(may({ viec: 'cho', ...k2 }).go, true); assert.deepEqual(ok('mayIn').may, []);
  assert.ok(!JSON.stringify([m.props, ok('khoiDong', {}, ql).dm.cauHinh]).includes(r.khoa)); // khóa chỉ nằm trên máy tính đó
});
