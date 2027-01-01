// ---------- bộ lọc ngày dùng chung ----------
const K = { tu: '', den: '' };
function oNgay() {
  if (!K.tu) K.tu = K.den = S.homNay;
  const n = S.homNay, dauThang = n.slice(0, 8) + '01', cuoiTruoc = congNgay(dauThang, -1);
  const ds = [['Hôm nay', n, n], ['Hôm qua', congNgay(n, -1), congNgay(n, -1)], ['7 ngày', congNgay(n, -6), n], ['Tháng này', dauThang, n], ['Tháng trước', cuoiTruoc.slice(0, 8) + '01', cuoiTruoc]];
  const dang = ds.findIndex(([, a, b]) => a === K.tu && b === K.den);
  return `<div class="chips">${ds.map(([t, a, b], k) => `<button class="chip" data-a="khoang" data-tu="${a}" data-den="${b}" aria-pressed="${k === dang}">${t}</button>`).join('')}</div>
    <div class="hang"><input type="date" style="width:160px" value="${K.tu}" data-n="tuNgay" aria-label="Từ ngày"><span>đến</span><input type="date" style="width:160px" value="${K.den}" data-n="denNgay" aria-label="Đến ngày"></div>`;
}
H.khoang = d => { K.tu = d.tu; K.den = d.den; VE[S.trang](); };
const doiNgay = k => v => { if (!v) return; K[k] = v; if (K.tu > K.den) K[k === 'tu' ? 'den' : 'tu'] = v; VE[S.trang](); };
N.tuNgay = doiNgay('tu'); N.denNgay = doiNgay('den');
/** Tải dữ liệu cho một trang rồi vẽ, bỏ kết quả nếu người dùng đã sang trang khác. */
async function taiTrang(fn, a, ve) {
  const t = S.trang, lan = taiTrang.lan = (taiTrang.lan || 0) + 1;
  try { const r = await goi(fn, a); if (S.trang === t && lan === taiTrang.lan) ve(r); } catch (e) { bao(e.message, 1); }
}
const dauTrang = (ten, them = '') => `<div class="dau"><h1>${ten}</h1>${them}</div>`;

// ---------- hóa đơn ----------
const HD = { ds: [], tim: '', no: false, ct: true, p: 1 };
VE.hoadon = () => {
  $('main').innerHTML = dauTrang('Hóa đơn', oNgay()) + '<div id="vung"><div class="cho">Đang tải…</div></div>';
  taiTrang('hoaDon', { tu: K.tu, den: K.den }, r => { HD.ds = r; HD.p = 1; veHoaDon(); });
};
function locHoaDon() { const t = khongDau(HD.tim); return HD.ds.filter(o => (!HD.no || !o.thuLuc) && (!t || khongDau(`${o.so} ${o.ban} ${o.moTa} ${o.nguoiThu} ${o.nguoiTao}`).includes(t))); }
function veHoaDon() {
  const cong = (ds, k) => ds.reduce((s, o) => s + o[k], 0), no = HD.ds.filter(o => !o.thuLuc);
  $('#vung').innerHTML = `<section class="the"><div class="kpi"><div>Doanh số<b class="so">${tien(cong(HD.ds, 'thanhTien'))}</b>${HD.ds.length} hóa đơn</div><div>Đã thu<b class="so">${tien(cong(HD.ds, 'daThu'))}</b>${HD.ds.length - no.length} hóa đơn</div><div>Chưa thu<b class="so">${tien(cong(no, 'thanhTien'))}</b>${no.length} hóa đơn</div></div></section>
    <section class="the"><div class="hang" style="margin-bottom:10px"><input type="search" style="width:240px" placeholder="Số HĐ, bàn, món, nhân viên" aria-label="Tìm hóa đơn" value="${esc(HD.tim)}" data-n="timHd"><label class="tich"><input type="checkbox" data-n="noHd"${HD.no ? ' checked' : ''}>Chỉ chưa thanh toán</label><label class="tich"><input type="checkbox" data-n="ctHd"${HD.ct ? ' checked' : ''}>Xem chi tiết món</label><button class="nut day" data-a="csv">Tải file CSV</button></div><div id="bangHd"></div></section>`;
  veBangHd();
}
function veBangHd() {
  const ds = locHoaDon(), t = phanTrang(ds, HD, 15); latTrang = n => { HD.p += n; veBangHd(); };
  $('#bangHd').innerHTML = !ds.length ? '<p class="nhat" style="padding:18px 0">Không có hóa đơn nào trong khoảng này.</p>' : `<div class="cuon"><table><thead><tr><th>HĐ</th><th>Ngày giờ</th><th>Bàn</th>${HD.ct ? '<th>Món</th>' : ''}<th class="phai">Tổng</th><th class="phai">Giảm</th><th class="phai">Thành tiền</th><th class="phai">Khách đưa</th><th class="phai">Thối lại</th><th>Trạng thái</th><th></th></tr></thead><tbody>${t.ds.map(o => `<tr><td><b>${esc(o.so)}</b></td><td class="so" style="white-space:nowrap">${ngayVn(o.ngay)}<br>${gio(o.taoLuc)}</td><td>${esc(o.ban)}</td>
    ${HD.ct ? `<td style="min-width:210px">${monCon(o).map(m => `<div>${m.sl} × ${esc(m.ten)}${m.len ? '' : ' <span class="nhan cho1">Chưa lên</span>'}</div>`).join('')}</td>` : ''}
    <td class="phai">${tien(o.tong)}</td><td class="phai">${tien(o.giam)}</td><td class="phai"><b>${tien(o.thanhTien)}</b></td><td class="phai">${o.thuLuc ? tien(o.khachDua) : ''}</td><td class="phai">${o.thuLuc ? tien(o.tienThoi) : ''}</td><td><span class="nhan ${o.thuLuc ? 'xong' : 'no'}" style="white-space:nowrap">${o.thuLuc ? 'Đã thanh toán' : 'Chưa thanh toán'}</span></td>
    <td><div class="hang" style="flex-wrap:nowrap;gap:6px">${[['inHd', 'in', 'In'], ['suaHd', 'but', 'Sửa'], ['xoaHd', 'rac', 'Xóa']].map(([a, h, n]) => `<button class="vuong" data-a="${a}" data-id="${esc(o.id)}" aria-label="${n} hóa đơn ${esc(o.so)}" title="${n}">${i(h)}</button>`).join('')}</div></td></tr>`).join('')}</tbody></table></div>${t.html}`;
}
N.timHd = v => { HD.tim = v; HD.p = 1; veBangHd(); };
N.noHd = v => { HD.no = v; HD.p = 1; veBangHd(); };
N.ctHd = v => { HD.ct = v; veBangHd(); };
const timHd = id => HD.ds.find(o => o.id === id);
H.inHd = d => inGiay([giayBill(timHd(d.id))]);
H.xoaHd = async d => {
  const o = timHd(d.id);
  if (!await hoi(`Xóa hóa đơn ${o.so} ngày ${ngayVn(o.ngay)}?`, 'Xóa hóa đơn', `<p>${tien(o.thanhTien)}đ sẽ không còn tính vào báo cáo. Việc xóa được ghi lại trong sheet NhatKy.</p>`)) return;
  if (await lam(() => goi('xoaHoaDon', { id: o.id, rev: o.rev }))) { HD.ds = HD.ds.filter(x => x !== o); veHoaDon(); bao('Đã xóa hóa đơn'); }
};
H.suaHd = d => {
  const o = timHd(d.id), mon = monCon(o);
  const h = hop(`Sửa hóa đơn ${o.so}, bàn ${o.ban}`, `<table><tbody>${mon.map(m => `<tr><td>${esc(m.ten)}<div class="nho nhat so">${tien(m.gia)}</div></td><td style="width:100px"><input type="number" min="0" max="999" value="${m.sl}" data-mon="${esc(m.id)}" aria-label="Số lượng ${esc(m.ten)}"></td></tr>`).join('')}</tbody></table>
    <div class="luoi2" style="margin-top:14px">${oTien('Giảm giá', 'giam', o.giam)}${o.thuLuc ? oTien('Khách đưa', 'khachDua', o.khachDua) : ''}</div><div class="tong lon" style="margin-top:16px"><span>Thành tiền</span><span class="so" id="hdCan"></span></div><p class="nhat nho" style="margin-top:8px">Đặt số lượng 0 để bỏ món.</p>`, nutLuu(),
    { luu: async f => { const r = await goi('suaHoaDon', { id: o.id, rev: o.rev, giam: f.giam, khachDua: f.khachDua, mon: $$('[data-mon]', h).map(x => ({ id: x.dataset.mon, sl: Number(x.value) })) }); HD.ds[HD.ds.indexOf(o)] = r; veHoaDon(); bao('Đã sửa hóa đơn'); } });
  const tinh = () => { const t = $$('[data-mon]', h).reduce((s, x, k) => s + (Number(x.value) || 0) * mon[k].gia, 0); $('#hdCan', h).textContent = tien(Math.max(0, t - soTien($('[name=giam]', h).value))); };
  h.addEventListener('input', tinh); tinh();
};
H.csv = () => {
  // ô bắt đầu bằng = + - @ được thêm dấu nháy để Excel không hiểu là công thức
  const o = v => { v = String(v ?? ''); return '"' + (/^[=+\-@]/.test(v) ? "'" + v : v).replace(/"/g, '""') + '"'; };
  const dong = [['Số HĐ', 'Ngày', 'Giờ vào', 'Bàn', 'Khu vực', 'Món', 'Tổng', 'Giảm giá', 'Thành tiền', 'Đã thu', 'Khách đưa', 'Thối lại', 'Trạng thái', 'Nhân viên'], ...locHoaDon().map(x => [x.so, ngayVn(x.ngay), gio(x.taoLuc), x.ban, x.khuVuc, x.moTa, x.tong, x.giam, x.thanhTien, x.daThu, x.khachDua, x.tienThoi, x.thuLuc ? 'Đã thanh toán' : 'Chưa thanh toán', x.nguoiThu || x.nguoiTao])];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + dong.map(d => d.map(o).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = `hoa-don_${K.tu}_${K.den}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

// ---------- báo cáo ----------
const BC = { r: null, tim: '', p: 1, so: false };
VE.baocao = () => {
  $('main').innerHTML = dauTrang('Báo cáo', oNgay()) + '<div id="vung"><div class="cho">Đang tính…</div></div>';
  taiTrang('baoCao', { tu: K.tu, den: K.den }, r => { BC.r = r; BC.p = 1; veBaoCao(); });
};
/** Khoảng dài hơn 2 tháng thì gom cột theo tháng cho dễ đọc. */
function cotBieuDo(r) {
  if (r.theoGio) return r.cot.map(c => ({ n: c.k + 'h', d: `${c.k}:00 đến ${c.k}:59`, v: c.v }));
  if (r.cot.length <= 62) return r.cot.map(c => ({ n: c.k.slice(8) + '/' + c.k.slice(5, 7), d: ngayVn(c.k), v: c.v }));
  const g = new Map(); r.cot.forEach(c => g.set(c.k.slice(0, 7), (g.get(c.k.slice(0, 7)) || 0) + c.v));
  return [...g].map(([k, v]) => ({ n: k.slice(5) + '/' + k.slice(2, 4), d: 'Tháng ' + k.slice(5) + '/' + k.slice(0, 4), v }));
}
function veBaoCao() {
  const r = BC.r, cot = cotBieuDo(r), max = Math.max(...cot.map(c => c.v)), mu = 10 ** Math.floor(Math.log10(max || 1)), buoc = [1, 2, 2.5, 5, 10].map(x => x * mu).find(x => max / x <= 4) || mu * 10, tran = Math.max(buoc, Math.ceil(max / buoc) * buoc);
  const ke = []; for (let v = 0; v <= tran + 1; v += buoc) ke.push(v);
  const ngan = v => v >= 1e6 ? (v / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tr' : v >= 1e3 ? tien(v / 1e3) + 'k' : tien(v), nhip = Math.ceil(cot.length / 12), top = r.mon.slice(0, 5);
  $('#vung').innerHTML = `<section class="the"><div class="kpi"><div class="lon">Doanh số<b class="so">${tien(r.doanhSo)}</b>${r.giam ? 'Đã trừ giảm giá ' + tien(r.giam) : ''}</div><div>Đã thu<b class="so">${tien(r.daThu)}</b></div><div>Chưa thu<b class="so">${tien(r.chuaThu)}</b></div><div>Số hóa đơn<b class="so">${r.soBill}</b></div><div>Món đã lên<b class="so">${r.soMon}</b></div><div>Lương nhân viên<b class="so">${tien(r.luong)}</b>Theo giờ công đã chấm</div></div></section>
    <section class="the"><div class="hang"><h2>Doanh số ${r.theoGio ? 'theo giờ' : r.cot.length > 62 ? 'theo tháng' : 'theo ngày'}</h2><button class="nut gon day" data-a="bangSo" aria-pressed="${BC.so}">${BC.so ? 'Xem biểu đồ' : 'Xem bảng số'}</button></div>
    ${!max ? '<p class="nhat" style="padding:30px 0">Chưa có doanh số trong khoảng này.</p>' : BC.so ? `<div class="cuon"><table style="max-width:420px"><thead><tr><th>Thời gian</th><th class="phai">Doanh số</th></tr></thead><tbody>${cot.map(c => `<tr><td>${c.d}</td><td class="phai">${tien(c.v)}</td></tr>`).join('')}</tbody></table></div>`
      : `<div class="bd"><div class="truc">${ke.map(v => `<span class="so" style="bottom:${v / tran * 100}%">${ngan(v)}</span>`).join('')}</div><div class="ve">${ke.slice(1).map(v => `<div class="ke" style="bottom:${v / tran * 100}%"></div>`).join('')}${cot.map(c => `<button class="cot" data-d="${c.d}" data-v="${c.v}" aria-label="${c.d}: ${tien(c.v)}"><i style="height:${c.v / tran * 100}%"></i></button>`).join('')}</div><div class="nhanx">${cot.map((c, k) => `<span>${k % nhip ? '' : c.n}</span>`).join('')}</div></div>`}</section>
    <div class="haicot"><section class="the"><h2>Bán chạy nhất</h2>${top.length ? `<div class="top">${top.map(m => `<div><div class="hang"><b>${esc(m.ten)}</b><span class="day so">${m.sl} phần, ${tien(m.tien)}</span></div><div class="thanhngang" style="width:${m.tien / (top[0].tien || 1) * 100}%"></div></div>`).join('')}</div>` : '<p class="nhat" style="padding-top:10px">Chưa bán món nào.</p>'}</section>
    <section class="the"><div class="hang"><h2>Doanh số theo món</h2><input class="day" type="search" style="width:180px" placeholder="Tìm món" aria-label="Tìm món" data-n="timBc" value="${esc(BC.tim)}"></div><div id="bangMon"></div><p class="nho nhat" style="margin-top:8px">Tính theo giá món, chưa trừ giảm giá của hóa đơn.</p></section></div>`;
  veBangMon();
  const ve = $('.bd .ve'); if (!ve) return;
  const hien = e => { $('.ghi', ve)?.remove(); const c = e.target.closest('.cot'); if (!c) return; const g = document.createElement('div'); g.className = 'ghi'; g.textContent = c.dataset.d + ': ' + tien(c.dataset.v); ve.append(g); g.style.left = Math.min(Math.max(c.offsetLeft + c.offsetWidth / 2, g.offsetWidth / 2), ve.clientWidth - g.offsetWidth / 2) + 'px'; g.style.top = Math.max(28, $('i', c).offsetTop - 6) + 'px'; };
  ve.addEventListener('pointerover', hien); ve.addEventListener('focusin', hien); ve.addEventListener('pointerleave', () => $('.ghi', ve)?.remove());
}
function veBangMon() {
  const t = khongDau(BC.tim), ds = BC.r.mon.filter(m => !t || khongDau(m.ten).includes(t)), p = phanTrang(ds, BC, 10); latTrang = n => { BC.p += n; veBangMon(); };
  $('#bangMon').innerHTML = `<div class="cuon"><table><thead><tr><th>Món</th><th class="phai">Số lượng</th><th class="phai">Doanh số</th></tr></thead><tbody>${p.ds.map(m => `<tr><td>${esc(m.ten)}</td><td class="phai">${m.sl}</td><td class="phai">${tien(m.tien)}</td></tr>`).join('')}</tbody><tfoot><tr><td>Tổng cộng</td><td class="phai">${ds.reduce((s, m) => s + m.sl, 0)}</td><td class="phai">${tien(ds.reduce((s, m) => s + m.tien, 0))}</td></tr></tfoot></table></div>${p.html}`;
}
N.timBc = v => { BC.tim = v; BC.p = 1; veBangMon(); };
H.bangSo = () => { BC.so = !BC.so; veBaoCao(); };

// ---------- nhân viên, chấm công, lương ----------
const NV = { thang: '', r: null, loc: 'lam' };
VE.nhanvien = () => {
  NV.thang = NV.thang || S.homNay.slice(0, 7);
  const [y, m] = NV.thang.split('-'), nay = Number(S.homNay.slice(0, 4));
  $('main').innerHTML = dauTrang('Nhân viên', `<div class="hang day"><button class="nut" data-a="tamUng">${i('tienhinh')}Tạm ứng</button><button class="nut chinh" data-a="suaNv">${i('them')}Thêm nhân viên</button></div>`) + `<section class="the" id="dsNv"></section>
    <section class="the"><div class="hang" style="margin-bottom:12px"><h2>Chấm công và lương</h2><select style="width:130px" data-n="thangNv" aria-label="Tháng">${luaChon(Array.from({ length: 12 }, (_, k) => [String(k + 1).padStart(2, '0'), 'Tháng ' + (k + 1)]), m)}</select><select style="width:100px" data-n="namNv" aria-label="Năm">${luaChon(Array.from({ length: 5 }, (_, k) => nay - 3 + k), y)}</select><button class="nut day" data-a="suaLuong">Sửa lương/giờ</button></div><div id="bangCong"><div class="cho">Đang tải…</div></div></section>`;
  taiTrang('bangLuong', { thang: NV.thang }, veNv);
};
N.thangNv = v => { NV.thang = NV.thang.slice(0, 5) + v; VE.nhanvien(); };
N.namNv = v => { NV.thang = v + NV.thang.slice(4); VE.nhanvien(); };
function veNv(r) {
  NV.r = r; if (S.trang !== 'nhanvien') return;
  const ds = r.nhanVien.filter(n => NV.loc === 'tat' || n.daNghi === (NV.loc === 'nghi'));
  $('#dsNv').innerHTML = `<div class="chips" style="margin-bottom:8px">${[['lam', 'Đang làm'], ['nghi', 'Đã nghỉ'], ['tat', 'Tất cả']].map(([k, t]) => `<button class="chip" data-a="locNv" data-k="${k}" aria-pressed="${k === NV.loc}">${t}</button>`).join('')}</div>
    ${ds.length ? `<div class="cuon"><table><thead><tr><th>Tên</th><th>Ngày sinh</th><th>Điện thoại</th><th>Bắt đầu làm</th><th>Trạng thái</th></tr></thead><tbody>${ds.map(n => `<tr class="bam" data-a="suaNv" data-id="${esc(n.id)}"><td><button class="lien">${esc(n.ten)}</button></td><td>${ngayVn(n.ngaySinh)}</td><td>${esc(n.sdt)}</td><td>${ngayVn(n.batDau)}</td><td><span class="nhan ${n.daNghi ? 'cho1' : 'xong'}">${n.daNghi ? 'Đã nghỉ' : 'Đang làm'}</span></td></tr>`).join('')}</tbody></table></div>` : '<p class="nhat" style="padding:10px 0">Chưa có nhân viên nào ở mục này.</p>'}`;
  const [y, m] = r.thang.split('-').map(Number), soNgay = new Date(Date.UTC(y, m, 0)).getUTCDate(), ngay = Array.from({ length: soNgay }, (_, k) => k + 1);
  const bang = r.nhanVien.filter(n => !n.daNghi || n.tongGio || n.tamUng), cong = f => bang.reduce((s, n) => s + f(n), 0), so = v => v.toLocaleString('vi-VN');
  $('#bangCong').innerHTML = !bang.length ? '<p class="nhat">Thêm nhân viên để bắt đầu chấm công.</p>' : `<div class="cuon"><table class="cong"><thead><tr><th>Nhân viên</th>${ngay.map(d => `<th>${d}</th>`).join('')}<th class="phai">Tổng giờ</th><th class="phai">Lương/giờ</th><th class="phai">Tiền công</th><th class="phai">Tạm ứng còn</th><th class="phai">Thực lĩnh</th></tr></thead>
    <tbody>${bang.map(n => `<tr><td><b>${esc(n.ten)}</b></td>${ngay.map(d => { const c = n.cong[d], nghi = c && c.loai !== r.loaiCong[0]; return `<td><button data-a="cham" data-id="${esc(n.id)}" data-d="${d}" class="so${c ? nghi ? ' nghi' : ' co' : ''}" aria-label="${esc(n.ten)}, ngày ${d}: ${c ? esc(c.loai) + ' ' + c.gio + ' giờ' : 'chưa chấm'}"${c?.ghiChu ? ` title="${esc(c.ghiChu)}"` : ''}>${c ? (nghi && !c.gio ? 'N' : so(c.gio)) : ''}</button></td>`; }).join('')}<td class="phai">${so(n.tongGio)}</td><td class="phai">${tien(n.luongThang)}</td><td class="phai">${tien(n.tienCong)}</td><td class="phai">${tien(n.tamUng)}</td><td class="phai"><b>${tien(n.thucLinh)}</b></td></tr>`).join('')}</tbody>
    <tfoot><tr><td>Tổng cộng</td>${ngay.map(d => `<td class="so nho">${so(cong(n => n.cong[d]?.gio || 0)) || ''}</td>`).join('')}<td class="phai">${so(cong(n => n.tongGio))}</td><td></td><td class="phai">${tien(cong(n => n.tienCong))}</td><td class="phai">${tien(cong(n => n.tamUng))}</td><td class="phai">${tien(cong(n => n.thucLinh))}</td></tr></tfoot></table></div><p class="nho nhat" style="margin-top:10px">Bấm vào ô ngày để chấm công. Thực lĩnh = tiền công trừ tạm ứng còn lại trong tháng.</p>`;
}
H.locNv = d => { NV.loc = d.k; veNv(NV.r); };
H.suaNv = d => {
  const n = NV.r?.nhanVien.find(x => x.id === d.id) || {};
  hop(n.id ? 'Sửa nhân viên' : 'Thêm nhân viên', `<div class="luoi2"><div class="ca">${oNhap('Tên nhân viên', 'ten', n.ten, 'maxlength="60"')}</div>${oNhap('Ngày sinh', 'ngaySinh', n.ngaySinh, 'type="date"')}${oNhap('CCCD', 'cccd', n.cccd, 'inputmode="numeric"')}${oNhap('Số giờ làm mỗi ngày', 'gioNgay', n.gioNgay || '', 'inputmode="decimal"')}${oTien('Lương mỗi giờ', 'luongGio', n.luongGio)}${oNhap('Ngày bắt đầu làm', 'batDau', n.batDau, 'type="date"')}${oNhap('Ngày nghỉ việc', 'ketThuc', n.ketThuc, 'type="date"')}${oNhap('Số điện thoại', 'sdt', n.sdt, 'inputmode="tel"')}<label class="tich" style="align-self:end"><input type="checkbox" name="daNghi"${n.daNghi ? ' checked' : ''}>Đã nghỉ việc</label><label class="o ca">Địa chỉ<textarea name="diaChi" rows="2">${esc(n.diaChi)}</textarea></label></div>`, nutLuu(),
    { luu: async f => { veNv(await goi('luuNhanVien', { ...f, id: n.id, thang: NV.thang })); bao('Đã lưu'); } });
};
H.cham = d => {
  const n = NV.r.nhanVien.find(x => x.id === d.id), c = n.cong[d.d], ngay = NV.thang + '-' + String(d.d).padStart(2, '0');
  const h = hop(`${n.ten}, ${ngayVn(ngay)}`, `<div class="luoi2">${oChon('Loại', 'loai', NV.r.loaiCong, c?.loai)}${oNhap('Số giờ làm', 'gio', c ? c.gio : n.gioNgay || '', 'inputmode="decimal"')}<label class="o ca">Ghi chú<textarea name="ghiChu" rows="2">${esc(c?.ghiChu)}</textarea></label></div>`, nutLuu(c ? '<button type="button" class="nut xoa" data-x>Xóa công</button>' : ''),
    { luu: async f => { veNv(await goi('luuGioCong', { ...f, nvId: n.id, ngay })); } });
  $('[name=loai]', h).onchange = e => { $('[name=gio]', h).value = e.target.value === NV.r.loaiCong[0] ? n.gioNgay || '' : 0; };
  if (c) $('[data-x]', h).onclick = async () => { const r = await lam(() => goi('luuGioCong', { nvId: n.id, ngay, xoa: 1 })); if (r) { h.close(); veNv(r); } };
};
H.suaLuong = () => {
  const ds = NV.r.nhanVien.filter(n => !n.daNghi || n.tongGio); if (!ds.length) return bao('Chưa có nhân viên nào.', 1);
  hop('Lương mỗi giờ', `<p class="nhat">Áp dụng từ tháng ${Number(NV.thang.slice(5))}/${NV.thang.slice(0, 4)} trở đi, các tháng trước giữ nguyên.</p><div style="display:grid;gap:10px;margin-top:14px">${ds.map(n => `<label class="tong">${esc(n.ten)}<input class="tien" name="${esc(n.id)}" inputmode="numeric" value="${tien(n.luongThang)}"></label>`).join('')}</div>`, nutLuu(),
    { luu: async f => { veNv(await goi('luuLuongGio', { thang: NV.thang, ds: Object.keys(f).map(k => ({ nvId: k, luongGio: f[k] })) })); bao('Đã lưu'); } });
};
H.tamUng = () => {
  let ds = [];
  const d = hop('Tạm ứng', `<div class="hang"><input type="date" id="tuU" style="width:160px" value="${NV.thang}-01" aria-label="Từ ngày"><span>đến</span><input type="date" id="denU" style="width:160px" value="${congNgay(congNgay(NV.thang + '-01', 32).slice(0, 8) + '01', -1)}" aria-label="Đến ngày"><button type="button" class="nut chinh day" data-moi>${i('them')}Thêm</button></div><div id="bangU" style="margin-top:12px"></div>`, '', { rong: 1 });
  const tai = async () => {
    try { ds = await goi('tamUng', { tu: $('#tuU', d).value, den: $('#denU', d).value }); } catch (e) { return bao(e.message, 1); }
    $('#bangU', d).innerHTML = ds.length ? `<div class="cuon"><table><thead><tr><th>Ngày</th><th>Nhân viên</th><th class="phai">Tạm ứng</th><th class="phai">Đã trả</th><th>Ghi chú</th></tr></thead><tbody>${ds.map(t => `<tr class="bam" data-u="${esc(t.id)}"><td>${ngayVn(t.ngay)}</td><td><button type="button" class="lien">${esc(t.nhanVien)}</button></td><td class="phai">${tien(t.soTien)}</td><td class="phai">${tien(t.daTra)}</td><td>${esc(t.ghiChu)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="nhat">Không có khoản tạm ứng nào trong khoảng này.</p>';
  };
  const xong = () => { tai(); taiTrang('bangLuong', { thang: NV.thang }, veNv); };
  const sua = t => {
    const nv = NV.r.nhanVien.filter(n => !n.daNghi || n.id === t.nvId);
    const h = hop(t.id ? 'Sửa tạm ứng' : 'Thêm tạm ứng', `<div class="luoi2">${oNhap('Ngày', 'ngay', t.ngay || S.homNay, 'type="date"')}${oChon('Nhân viên', 'nvId', [['', 'Chọn nhân viên'], ...nv.map(n => [n.id, n.ten])], t.nvId)}${oTien('Số tiền tạm ứng', 'soTien', t.soTien)}${oTien('Đã trả hoặc cấn trừ', 'daTra', t.daTra)}<label class="o ca">Ghi chú<textarea name="ghiChu" rows="2">${esc(t.ghiChu)}</textarea></label></div>`, nutLuu(t.id ? '<button type="button" class="nut xoa" data-x>Xóa</button>' : ''),
      { luu: async f => { await goi('luuTamUng', { ...f, id: t.id }); xong(); } });
    if (t.id) $('[data-x]', h).onclick = async () => { if (await hoi('Xóa khoản tạm ứng này?', 'Xóa') && await lam(() => goi('xoaTamUng', { id: t.id }))) { h.close(); xong(); } };
  };
  $('#tuU', d).onchange = $('#denU', d).onchange = tai;
  d.addEventListener('click', e => { if (e.target.closest('[data-moi]')) sua({}); const u = e.target.closest('[data-u]'); if (u) sua(ds.find(x => x.id === u.dataset.u)); });
  tai();
};

// ---------- sản phẩm ----------
const SP = { nhom: '', tt: 'ban', tim: '', p: 1 };
VE.sanpham = () => {
  $('main').innerHTML = dauTrang('Sản phẩm', `<div class="hang day"><button class="nut" data-a="nhapSp">Nhập từ Excel</button><button class="nut chinh" data-a="suaSp">${i('them')}Thêm sản phẩm</button></div>`) + `<section class="the"><div class="hang" style="margin-bottom:10px"><input type="search" style="width:230px" placeholder="Tên hoặc mã" aria-label="Tìm sản phẩm" value="${esc(SP.tim)}" data-n="timSp"><select style="width:170px" data-n="ttSp" aria-label="Trạng thái">${luaChon([['ban', 'Đang bán'], ['ngung', 'Ngưng bán'], ['', 'Tất cả']], SP.tt)}</select><div class="chips" id="nhomSp"></div></div><div id="bangSp"></div></section>`;
  veBangSp();
};
function veBangSp() {
  const t = khongDau(SP.tim), theoTt = S.dm.sanPham.filter(s => !SP.tt || s.dangBan === (SP.tt === 'ban')), ds = theoTt.filter(s => (!SP.nhom || s.nhom === SP.nhom) && (!t || khongDau(s.ten + ' ' + s.ma).includes(t))).sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
  const p = phanTrang(ds, SP); latTrang = n => { SP.p += n; veBangSp(); };
  $('#nhomSp').innerHTML = ['', ...dsDm('nhom')].map(k => `<button class="chip" data-a="nhomSp" data-k="${esc(k)}" aria-pressed="${k === SP.nhom}">${esc(k || 'Tất cả')} (${k ? theoTt.filter(s => s.nhom === k).length : theoTt.length})</button>`).join('');
  $('#bangSp').innerHTML = `<div class="cuon"><table><thead><tr><th>Tên</th><th>Nhóm</th><th>Đơn vị</th><th class="phai">Giá vốn</th><th class="phai">Giá bán</th><th>Lưu ý</th></tr></thead><tbody>${p.ds.map(s => `<tr class="bam" data-a="suaSp" data-id="${esc(s.id)}"><td><button class="lien">${esc(s.ten)}</button>${s.ma ? `<div class="nho nhat">${esc(s.ma)}</div>` : ''}</td><td>${esc(s.nhom)}</td><td>${esc(s.dvt)}</td><td class="phai">${s.giaVon ? tien(s.giaVon) : ''}</td><td class="phai">${tien(s.giaBan)}</td><td>${s.giaBan ? '' : '<span class="nhan no">Chưa có giá bán</span> '}${s.nhom ? '' : '<span class="nhan cho1">Chưa có nhóm</span> '}${s.dangBan ? '' : '<span class="nhan cho1">Ngưng bán</span>'}</td></tr>`).join('') || '<tr><td colspan="6" class="nhat">Không có sản phẩm nào khớp.</td></tr>'}</tbody></table></div>${p.html}`;
}
H.nhomSp = d => { SP.nhom = d.k; SP.p = 1; veBangSp(); };
N.timSp = v => { SP.tim = v; SP.p = 1; veBangSp(); };
N.ttSp = v => { SP.tt = v; SP.p = 1; veBangSp(); };
const nhanLuu = (dm, loiNhan = 'Đã lưu') => { nhanDm(dm); VE[S.trang](); bao(loiNhan); };
const nhomTich = (nhan, name, ds, co) => `<fieldset class="ca" style="border:0;padding:0;margin:0"><legend class="nho nhat" style="font-weight:500">${nhan}</legend><div class="hang" style="gap:2px 18px">${ds.map(x => `<label class="tich"><input type="checkbox" name="${name}" value="${esc(x)}"${co.includes(x) ? ' checked' : ''}>${esc(x)}</label>`).join('') || '<span class="nhat nho">Thêm ở trang Cấu hình.</span>'}</div></fieldset>`;
H.suaSp = d => {
  const s = S.dm.sanPham.find(x => x.id === d.id) || { dangBan: true, tuyChon: '', topping: '', nhom: '', dvt: dsDm('donvi')[0] }; let anh;
  const h = hop(s.id ? 'Sửa sản phẩm' : 'Thêm sản phẩm', `<div class="luoi2"><div class="ca hang" style="flex-wrap:nowrap;gap:16px"><div id="xemAnh" style="width:96px;height:96px;border-radius:12px;background:#eef2ec;display:grid;place-items:center;overflow:hidden;flex:none"></div><div><label class="nut gon">Chọn ảnh<input type="file" accept="image/*" id="tepAnh" hidden></label> <button type="button" class="nut gon xoa" data-boanh>Bỏ ảnh</button></div></div>
    <div class="ca">${oNhap('Tên sản phẩm', 'ten', s.ten, 'maxlength="80"')}</div>${oNhap('Mã sản phẩm', 'ma', s.ma, 'maxlength="30"')}${oChon('Nhóm', 'nhom', [['', 'Chưa chọn'], ...dsDm('nhom')], s.nhom)}${oChon('Đơn vị tính', 'dvt', [['', 'Chưa chọn'], ...dsDm('donvi')], s.dvt)}<label class="tich" style="align-self:end"><input type="checkbox" name="dangBan"${s.dangBan ? ' checked' : ''}>Đang bán</label>${oTien('Giá vốn', 'giaVon', s.giaVon)}${oTien('Giá bán', 'giaBan', s.giaBan)}
    ${nhomTich('Tùy chọn khi gọi món', 'tuyChon', dsDm('tuychon'), s.tuyChon.split(', '))}${nhomTich('Topping đi kèm (không tính thêm tiền)', 'topping', dsDm('topping'), s.topping.split(', '))}<label class="o ca">Mô tả<textarea name="moTa" rows="2">${esc(s.moTa)}</textarea></label></div>`, nutLuu(s.id ? '<button type="button" class="nut xoa" data-x>Xóa</button>' : ''),
    { luu: async f => { const dm = await goi('luuSanPham', { tuyChon: [], topping: [], ...f, id: s.id, anh }); if (anh !== undefined) S.anh = await goi('anhMon'); nhanLuu(dm); } });
  const xem = a => { $('#xemAnh', h).innerHTML = a ? `<img src="${esc(a)}" alt="" style="width:100%;height:100%;object-fit:cover">` : lyNuoc(s.ten || 'món').replace('<svg', '<svg style="height:80%"'); };
  xem(S.anh[s.id]);
  $('#tepAnh', h).onchange = async e => { if (e.target.files[0]) try { anh = await thuNho(e.target.files[0]); xem(anh); } catch (x) { bao('Không đọc được ảnh này.', 1); } };
  $('[data-boanh]', h).onclick = () => { anh = ''; xem(''); };
  if (s.id) $('[data-x]', h).onclick = async () => { if (!await hoi(`Xóa "${s.ten}"?`, 'Xóa', '<p class="nhat">Hóa đơn cũ vẫn giữ tên và giá của món này.</p>')) return; const r = await lam(() => goi('xoaSanPham', { id: s.id })); if (r) { h.close(); nhanLuu(r); } };
};
/** Cắt vuông và thu nhỏ ảnh ngay trên máy, để vừa một ô trong Google Sheet. */
async function thuNho(tep) {
  const a = await createImageBitmap(tep), c = document.createElement('canvas'), k = Math.min(a.width, a.height * 4 / 3), cao = k * 3 / 4;
  c.width = 320; c.height = 240;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 240); g.drawImage(a, (a.width - k) / 2, (a.height - cao) / 2, k, cao, 0, 0, 320, 240);
  for (let q = .8; q > .2; q -= .1) { const s = c.toDataURL('image/jpeg', q); if (s.length < 30000) return s; }
  return c.toDataURL('image/jpeg', .2);
}
H.nhapSp = () => {
  hop('Nhập sản phẩm từ Excel', `<p>Sao chép các cột theo thứ tự <b>Tên, Giá bán, Đơn vị, Nhóm</b> trong Excel hoặc Google Sheet rồi dán vào đây, mỗi món một dòng. Món trùng tên sẽ được bỏ qua.</p><label class="o" style="margin-top:12px">Danh sách món<textarea name="ds" rows="9" placeholder="Cà phê sữa&#9;22000&#9;Ly&#9;Cà phê"></textarea></label>`, '<button class="nut chinh">Nhập</button>',
    { luu: async f => { const ds = f.ds.split(/\r?\n/).map(d => d.split(d.includes('\t') ? '\t' : ';').map(x => x.trim())).filter(d => d[0]).map(d => ({ ten: d[0], giaBan: soTien(d[1]), dvt: d[2], nhom: d[3] })); const r = await goi('nhapSanPham', { ds }); nhanLuu(r.dm, `Đã thêm ${r.them} món${r.boQua ? `, bỏ qua ${r.boQua} món trùng` : ''}`); } });
};

// ---------- bàn ----------
const B = { kv: '', tt: '1' };
VE.dsban = () => {
  const ds = S.dm.dsBan.filter(b => (!B.kv || b.khuVuc === B.kv) && (!B.tt || b.hoatDong === (B.tt === '1')));
  $('main').innerHTML = dauTrang('Bàn', `<button class="nut chinh day" data-a="suaBan">${i('them')}Thêm bàn</button>`) + `<div class="hang" style="margin-bottom:16px"><div class="chips">${['', ...dsDm('khuvuc')].map(k => `<button class="chip" data-a="kvBan" data-k="${esc(k)}" aria-pressed="${k === B.kv}">${esc(k || 'Mọi khu vực')}</button>`).join('')}</div><select style="width:170px" data-n="ttBan" aria-label="Trạng thái">${luaChon([['1', 'Đang dùng'], ['0', 'Ngưng dùng'], ['', 'Tất cả']], B.tt)}</select></div>
    <div class="luoiban">${ds.map(b => `<button class="trong" style="background:var(--giay);border-style:solid;min-height:112px" data-a="suaBan" data-id="${esc(b.id)}"><b>${esc(b.ten)}</b>${esc(b.khuVuc)}${b.hoatDong ? '' : ', ngưng dùng'}</button>`).join('') || '<p class="nhat">Không có bàn nào ở mục này.</p>'}</div>`;
};
H.kvBan = d => { B.kv = d.k; VE.dsban(); };
N.ttBan = v => { B.tt = v; VE.dsban(); };
H.suaBan = d => {
  const b = S.dm.dsBan.find(x => x.id === d.id) || { hoatDong: true, khuVuc: B.kv || dsDm('khuvuc')[0] };
  const h = hop(b.id ? 'Sửa bàn ' + b.ten : 'Thêm bàn', `<div class="luoi2">${oNhap('Tên bàn', 'ten', b.ten, 'maxlength="30"')}${oChon('Khu vực', 'khuVuc', dsDm('khuvuc'), b.khuVuc)}<label class="tich"><input type="checkbox" name="hoatDong"${b.hoatDong ? ' checked' : ''}>Đang dùng</label></div>`, nutLuu(b.id ? '<button type="button" class="nut xoa" data-x>Xóa</button>' : ''), { luu: async f => nhanLuu(await goi('luuBan', { ...f, id: b.id })) });
  if (b.id) $('[data-x]', h).onclick = async () => { if (!await hoi(`Xóa bàn ${b.ten}?`, 'Xóa')) return; const r = await lam(() => goi('xoaBan', { id: b.id })); if (r) { h.close(); nhanLuu(r); } };
};

// ---------- cấu hình ----------
const DM = [['nhom', 'Nhóm sản phẩm'], ['tuychon', 'Tùy chọn khi gọi món'], ['topping', 'Topping'], ['donvi', 'Đơn vị tính'], ['khuvuc', 'Khu vực bàn']];
VE.cauhinh = () => {
  const c = S.dm.cauHinh;
  $('main').innerHTML = dauTrang('Cấu hình') + `<section class="the"><h2>Thông tin quán trên hóa đơn</h2><form id="fch" class="luoi2" style="margin-top:12px">${oNhap('Tên quán', 'tenQuan', c.tenQuan, 'maxlength="60"')}${oNhap('Điện thoại', 'dienThoai', c.dienThoai)}${oNhap('Địa chỉ', 'diaChi', c.diaChi)}${oNhap('Lời cuối hóa đơn', 'loiCam', c.loiCam)}${oNhap('Mật khẩu wifi', 'wifi', c.wifi, 'maxlength="60"')}${oChon('Khổ giấy in', 'khoGiay', [['80', '80 mm'], ['58', '58 mm']], c.khoGiay)}<div style="align-self:end"><button class="nut chinh">Lưu thông tin</button></div></form></section>
    <div class="haicot">${DM.map(([k, t]) => `<section class="the"><h2>${t}</h2><form class="hang" data-dm="${k}" style="flex-wrap:nowrap;margin:10px 0 4px"><input name="ten" placeholder="Thêm mục mới" aria-label="Thêm vào ${t}" maxlength="60"><button class="nut">Thêm</button></form>${S.dm.danhMuc.filter(x => x.loai === k).map(x => `<div class="muc"><span>${esc(x.ten)}</span><button class="vuong" data-a="suaDm" data-id="${esc(x.id)}" aria-label="Sửa ${esc(x.ten)}">${i('but')}</button><button class="vuong" data-a="xoaDm" data-id="${esc(x.id)}" aria-label="Xóa ${esc(x.ten)}">${i('rac')}</button></div>`).join('')}</section>`).join('')}
    <section class="the"><div class="hang"><h2>Tài khoản đăng nhập</h2><button class="nut gon day" data-a="suaTk">${i('them')}Thêm</button></div><div id="dsTk"><p class="nhat" style="padding:12px 0">Đang tải…</p></div></section></div>`;
  $('#fch').addEventListener('submit', async () => { const r = await lam(() => goi('luuCauHinh', docForm($('#fch')))); if (r) nhanLuu(r); });
  $$('[data-dm]').forEach(f => f.addEventListener('submit', async () => { const ten = docForm(f).ten; if (!ten) return; const r = await lam(() => goi('luuDanhMuc', { loai: f.dataset.dm, ten })); if (r) { nhanLuu(r); $(`[data-dm=${f.dataset.dm}] input`).focus(); } }));
  taiTrang('taiKhoan', {}, veTk);
};
let dsTk = [];
function veTk(r) { dsTk = r; const g = $('#dsTk'); if (g) g.innerHTML = r.map(t => `<div class="muc" style="padding:6px 0"><span><b>${esc(t.ten)}</b><br><span class="nho nhat">${esc(t.tenDN)}, ${t.vaiTro === 'quanly' ? 'quản lý' : 'nhân viên'}${t.khoa ? ', đang khóa' : ''}</span></span><button class="vuong" data-a="suaTk" data-id="${esc(t.id)}" aria-label="Sửa tài khoản ${esc(t.ten)}">${i('but')}</button></div>`).join(''); }
H.suaTk = d => {
  const t = dsTk.find(x => x.id === d.id) || { vaiTro: 'nhanvien' };
  hop(t.id ? 'Sửa tài khoản' : 'Thêm tài khoản', `<div class="luoi2">${oNhap('Tên người dùng', 'ten', t.ten, 'maxlength="60"')}${oNhap('Tên đăng nhập', 'tenDN', t.tenDN, 'autocapitalize="none" autocomplete="off" maxlength="40"')}${oChon('Quyền', 'vaiTro', [['nhanvien', 'Nhân viên: chỉ bán hàng'], ['quanly', 'Quản lý: toàn quyền']], t.vaiTro)}<label class="o">${t.id ? 'Mật khẩu mới (bỏ trống nếu giữ nguyên)' : 'Mật khẩu'}<input type="password" name="matKhau" autocomplete="new-password"></label>${t.id ? `<label class="tich"><input type="checkbox" name="khoa"${t.khoa ? ' checked' : ''}>Khóa tài khoản</label>` : ''}</div>`, nutLuu(),
    { luu: async f => { veTk(await goi('luuTaiKhoan', { ...f, id: t.id })); bao('Đã lưu'); } });
};
H.suaDm = d => { const x = S.dm.danhMuc.find(k => k.id === d.id); hop('Đổi tên', oNhap('Tên', 'ten', x.ten, 'maxlength="60"'), nutLuu(), { luu: async f => nhanLuu(await goi('luuDanhMuc', { id: x.id, loai: x.loai, ten: f.ten })) }); };
H.xoaDm = async d => { const x = S.dm.danhMuc.find(k => k.id === d.id); if (!await hoi(`Xóa "${x.ten}"?`, 'Xóa', x.loai === 'khuvuc' ? '' : '<p class="nhat">Mục này cũng được gỡ khỏi các sản phẩm đang dùng.</p>')) return; const r = await lam(() => goi('xoaDanhMuc', { id: x.id })); if (r) nhanLuu(r); };

// ---------- chạy ----------
if (S.token) khoiDong().catch(e => { if (e.code !== 'DANG_NHAP') veDangNhap(e.message); }); else veDangNhap();
