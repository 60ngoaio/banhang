// ---------- khoảng ngày dùng chung cho báo cáo và hóa đơn ----------
const K = { tu: '', den: '' };
const oNgay = (k, them = '') => `<input type="date" value="${K[k]}" data-ngay="${ngayVn(K[k])}" data-n="${k}Ngay" ${them}>`;
/** Nút "…" mở các khoảng ngày hay dùng. them = nút thêm vào cuối danh sách. */
function nutKhoang(them = '') {
  const n = S.homNay, dauThang = n.slice(0, 8) + '01', cuoiTruoc = congNgay(dauThang, -1);
  return `<div class="nhom ben"><button class="vuong" data-a="menu" aria-expanded="false" aria-label="Chọn nhanh khoảng ngày" title="Chọn nhanh">…</button><div class="tha">${[['Hôm nay', n, n], ['Hôm qua', congNgay(n, -1), congNgay(n, -1)], ['7 ngày gần đây', congNgay(n, -6), n], ['Tháng này', dauThang, n], ['Tháng trước', cuoiTruoc.slice(0, 8) + '01', cuoiTruoc]].map(([t, a, b]) => `<button data-a="khoang" data-tu="${a}" data-den="${b}"${a === K.tu && b === K.den ? ' aria-current="true"' : ''}>${t}</button>`).join('')}${them}</div></div>`;
}
H.khoang = d => { K.tu = d.tu; K.den = d.den; VE[S.trang](); };
let choNgay;
/** Gõ năm bằng bàn phím sinh ra các ngày dở dang như 0002, 0020: bỏ qua, và chờ gõ xong mới tải. */
const doiNgay = k => v => { if (!v || v < '2000') return; K[k] = v; if (K.tu > K.den) K[k === 'tu' ? 'den' : 'tu'] = v; const t = S.trang; clearTimeout(choNgay); choNgay = setTimeout(() => { if (S.trang === t) VE[t](); }, 350); };
N.tuNgay = doiNgay('tu'); N.denNgay = doiNgay('den');
H.taiLai = () => S.trang === 'cauhinh' ? taiTk() : VE[S.trang]();
/** Tải dữ liệu cho một trang rồi vẽ, bỏ kết quả nếu người dùng đã sang trang khác. Lần đầu hỏng thì vùng `vung` hiện lỗi và nút thử lại; đang có số rồi mà hỏng thì lui() trả ô chọn ngày về khoảng đang xem, để số và ngày luôn khớp nhau. */
async function taiTrang(fn, a, ve, vung, lui) {
  const t = S.trang, lan = taiTrang.lan = (taiTrang.lan || 0) + 1;
  try { const r = await goi(fn, a); if (S.trang === t && lan === taiTrang.lan) giuCho(() => ve(r)); } catch (e) { const o = $(vung); if (S.trang !== t || lan !== taiTrang.lan || !o) return; if ($('.cho', o)) o.innerHTML = theLoi(e, 'taiLai'); else { lui(); bao(e.message, 1); } }
}
/** Trang có chọn ngày: lần đầu hiện chữ đang tải, các lần sau giữ nội dung cũ tới khi có số mới để trang không nhảy. */
function trangNgay(fn, ve) {
  if (!K.tu) K.tu = K.den = S.homNay;
  if (!$('#vung')) $('main').innerHTML = '<div id="vung"><div class="bang cho">Đang tải…</div></div>';
  const tu = K.tu, den = K.den;
  taiTrang(fn, { tu, den }, r => { K.cu = { tu, den }; ve(r); }, '#vung', () => { Object.assign(K, K.cu); ['tu', 'den'].forEach(k => $$(`#vung [data-n=${k}Ngay]`).forEach(o => { o.value = K[k]; o.dataset.ngay = ngayVn(K[k]); })); });
}

// ---------- danh sách hóa đơn chi tiết ----------
const HD = { ds: [], no: false, ct: true };
BANG.hd = { tt: { p: 1, moi: 10, tim: '' }, ve: () => veBangHd() };
VE.hoadon = () => trangNgay('hoaDon', r => { HD.ds = r; BANG.hd.tt.p = 1; veHoaDon(); });
function locHoaDon() { const t = khongDau(BANG.hd.tt.tim); return HD.ds.filter(o => (!HD.no || !o.thuLuc) && (!t || khongDau(`${o.so} ${o.ban} ${o.moTa} ${o.nguoiThu} ${o.nguoiTao}`).includes(t))); }
function veHoaDon() {
  const cong = (ds, k) => ds.reduce((s, o) => s + o[k], 0), no = HD.ds.filter(o => !o.thuLuc);
  $('#vung').innerHTML = `<section class="bang"><div class="bangtren"><div class="dauhd"><h1 class="chu" style="margin-right:auto">Danh sách hóa đơn chi tiết</h1><label>Từ ngày ${oNgay('tu')}</label><label>Đến ngày ${oNgay('den')}</label><button class="vuong v4" data-a="taiLai" aria-label="Tải lại" title="Tải lại">${i('tim')}</button>${nutKhoang('<button data-a="csv">Tải file Excel (CSV)</button>')}</div>
    <div class="kpi"><div>Tổng doanh số<b class="so">${tien(cong(HD.ds, 'thanhTien'))}</b></div><div>Đã thu<b class="so">${tien(cong(HD.ds, 'daThu'))}</b></div><div>Chưa thu<b class="so">${tien(cong(no, 'thanhTien'))}</b></div><div>Tổng số hóa đơn<b class="so">${HD.ds.length}</b></div><div>Hóa đơn đã thu<b class="so">${HD.ds.length - no.length}</b></div><div>Hóa đơn chưa thu<b class="so">${no.length}</b>${no.length || HD.no ? `<button class="lien" data-a="noHd">${HD.no ? 'Xem tất cả' : 'Xem'} ›</button>` : ''}</div></div></div>
    <div class="ruotbang" style="padding-inline:8px"><label class="gat"><input type="checkbox" data-n="ctHd"${HD.ct ? ' checked' : ''}>Xem chi tiết</label>${thanhBang('hd')}<div id="bangHd"></div></div></section>`;
  veBangHd();
}
function veBangHd() {
  const t = phanTrang(locHoaDon(), 'hd'), nut = (o, lop) => [['inHd', 'in', 'In', ''], ['suaHd', 'but', 'Chỉnh sửa', ' chinh'], ['xoaHd', 'rac', 'Xóa', ' do']].map(([a, h, n, c]) => `<button class="${lop === 'icn' ? 'icn' : 'nut gon' + c}" data-a="${a}" data-id="${esc(o.id)}" aria-label="${n} hóa đơn ${esc(o.so)}" title="${n}">${i(h)}${lop === 'icn' ? '' : n}</button>`).join('');
  $('#bangHd').innerHTML = `<div class="cuon"><table><thead><tr><th>STT</th><th>Mã hóa đơn</th><th>Ngày hóa đơn</th><th>Bàn</th><th>Tổng cộng</th><th>Giảm giá</th><th>Thành tiền</th><th>Đã thu</th><th>Tiền thối</th><th>${HD.ct ? 'Chi tiết' : ''}</th></tr></thead><tbody>${t.ds.map((o, k) => `<tr><td>${t.dau + k + 1}</td><td>${esc(o.so)}</td><td class="so">${ngayVn(o.ngay)}</td><td>${esc(o.ban)}</td><td class="so">${tien(o.tong)}</td><td class="so">${tien(o.giam)}</td><td class="so"><b>${tien(o.thanhTien)}</b></td><td class="so" style="color:var(--luc);font-weight:700">${tien(o.daThu)}${o.hinhThuc === CHUYEN_KHOAN ? `<div class="nho nhat" style="font-weight:400">${CHUYEN_KHOAN}</div>` : ''}</td><td class="so">${tien(o.tienThoi)}</td>
    ${HD.ct ? `<td style="min-width:390px"><div class="nuthd">${nut(o)}</div>${monCon(o).map(m => `<div class="ctmon">${anhTron(m.sp, m.ten)}<div class="nho"><div style="font-size:14px;font-weight:500">${esc(m.ten)}</div>${phuMon(m) ? `<div class="nhat">${esc(phuMon(m))}</div>` : ''}<div>Số lượng: <b class="so">${m.sl} ${esc(m.dvt)}</b></div><div>Đơn giá: <b class="so">${tien(m.gia)}</b></div><div>Tổng cộng: <b class="so">${tien(m.gia * m.sl)}</b></div></div><div class="phai nho"><span class="nhan${m.len ? '' : ' cho1'}">${m.len ? 'Đã phục vụ' : 'Chưa phục vụ'}</span><div style="margin-top:4px">Giờ đặt: <b class="so" style="color:var(--do);font-weight:500">${esc(m.luc)}</b></div></div></div>`).join('')}</td>` : `<td style="white-space:nowrap">${nut(o, 'icn')}</td>`}</tr>`).join('') || '<tr><td colspan="10" class="nhat" style="padding:24px">Không có hóa đơn nào trong khoảng này.</td></tr>'}</tbody></table></div>${t.html}`;
}
H.noHd = () => { HD.no = !HD.no; BANG.hd.tt.p = 1; veHoaDon(); };
N.ctHd = v => { HD.ct = v; veBangHd(); };
const timHd = id => HD.ds.find(o => o.id === id);
H.inHd = d => inGiay(giayBill(timHd(d.id)));
H.xoaHd = async d => {
  const o = timHd(d.id);
  if (!await hoi(`Xóa hóa đơn ${o.so} ngày ${ngayVn(o.ngay)}?`, 'Xóa hóa đơn', `<p>${tien(o.thanhTien)}đ sẽ không còn tính vào báo cáo. Việc xóa được ghi lại trong sheet NhatKy.</p>`)) return;
  if (await lam(() => goi('xoaHoaDon', { id: o.id, rev: o.rev }))) { HD.ds = HD.ds.filter(x => x !== o); veHoaDon(); bao('Đã xóa hóa đơn'); }
};
H.suaHd = d => {
  const o = timHd(d.id), mon = monCon(o);
  const h = hop('Thông tin đặt món', `<section class="bill" aria-label="Hóa đơn ${esc(o.so)}" style="position:static;max-height:none"><header><h3 class="chu">Hóa đơn ${esc(o.so)}</h3><span class="nhat">${esc(chuBan(o.ban, 'Bàn'))}</span></header><div class="than" style="overflow:visible">${mon.map((m, k) => `<div class="dong"><div><div class="ten">${esc(m.ten)}${m.dvt ? ' x ' + esc(m.dvt) : ''}</div><div class="dg so">Đơn giá: ${tien(m.gia)}</div><div class="dem3"><button type="button" data-bt="-1" aria-label="Bớt ${esc(m.ten)}">-</button><input type="text" inputmode="numeric" value="${m.sl}" data-mon="${esc(m.id)}" aria-label="Số lượng ${esc(m.ten)}"><button type="button" data-bt="1" aria-label="Thêm ${esc(m.ten)}">+</button></div></div><span class="so" data-tt="${k}"></span></div>`).join('')}</div>
    <div class="tongket"><div class="tong"><span>Tổng cộng</span><span class="so" id="hdTong"></span></div><label class="tong">Giảm giá<input class="tien" name="giam" inputmode="numeric" value="${o.giam ? tien(o.giam) : ''}" placeholder="0"></label><div class="tong lon"><span>Thành tiền</span><span class="so" id="hdCan"></span></div>${o.thuLuc ? `<label class="tong">Khách đưa<input class="tien" name="khachDua" inputmode="numeric" value="${o.khachDua ? tien(o.khachDua) : ''}" placeholder="0"></label><label class="tong">Hình thức<select name="hinhThuc">${luaChon([TIEN_MAT, CHUYEN_KHOAN], o.hinhThuc || TIEN_MAT)}</select></label><div class="tong thoi"><span>Tiền thối lại</span><span class="so" id="hdThoi"></span></div>` : ''}</div></section><p class="nhat nho" style="margin-top:12px">Đặt số lượng 0 để bỏ món.</p>`, nutLuu(),
    { lop: 'hep', luu: async f => { const r = await goi('suaHoaDon', { id: o.id, rev: o.rev, giam: f.giam, khachDua: f.khachDua, hinhThuc: f.hinhThuc, mon: $$('[data-mon]', h).map(x => ({ id: x.dataset.mon, sl: soTien(x.value) })) }); HD.ds[HD.ds.indexOf(o)] = r; veHoaDon(); bao('Đã sửa hóa đơn'); } });
  const tinh = () => {
    let t = 0; $$('[data-mon]', h).forEach((x, k) => { const v = soTien(x.value) * mon[k].gia; t += v; $(`[data-tt="${k}"]`, h).textContent = tien(v); });
    const can = Math.max(0, t - soTien($('[name=giam]', h).value)); $('#hdTong', h).textContent = tien(t); $('#hdCan', h).textContent = tien(can);
    if (o.thuLuc) { const e = $('[name=khachDua]', h); e.disabled = $('[name=hinhThuc]', h).value === CHUYEN_KHOAN; const dua = e.disabled ? 0 : soTien(e.value); $('#hdThoi', h).textContent = tien(dua ? Math.max(0, dua - can) : 0); }
  };
  h.addEventListener('click', e => { const b = e.target.closest('[data-bt]'); if (!b) return; const x = $('input', b.parentElement); x.value = Math.min(999, Math.max(0, soTien(x.value) + Number(b.dataset.bt))); x.dispatchEvent(new Event('input', { bubbles: true })); });
  h.addEventListener('input', tinh); tinh();
};
H.csv = () => {
  // ô bắt đầu bằng = + - @ được thêm dấu nháy để Excel không hiểu là công thức
  const o = v => { v = String(v ?? ''); return '"' + (/^[=+\-@]/.test(v) ? "'" + v : v).replace(/"/g, '""') + '"'; };
  const dong = [['Số HĐ', 'Ngày', 'Giờ vào', 'Bàn', 'Khu vực', 'Món', 'Tổng', 'Giảm giá', 'Thành tiền', 'Đã thu', 'Khách đưa', 'Thối lại', 'Hình thức', 'Trạng thái', 'Nhân viên'], ...locHoaDon().map(x => [x.so, ngayVn(x.ngay), gio(x.taoLuc), x.ban, x.khuVuc, x.moTa, x.tong, x.giam, x.thanhTien, x.daThu, x.khachDua, x.tienThoi, x.thuLuc ? x.hinhThuc || TIEN_MAT : '', x.thuLuc ? 'Đã thanh toán' : 'Chưa thanh toán', x.nguoiThu || x.nguoiTao])];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + dong.map(d => d.map(o).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = `hoa-don_${K.tu}_${K.den}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

// ---------- báo cáo chung ----------
const BC = { r: null, so: false, co: true, sp: '' };
BANG.mon = { tt: { p: 1, moi: 10, tim: '' }, ve: () => veBangMon() };
VE.baocao = () => trangNgay('baoCao', r => { BC.r = r; BANG.mon.tt.p = 1; veBaoCao(); });
/** Khoảng dài hơn 2 tháng thì gom cột theo tháng cho dễ đọc. */
function cotBieuDo(r) {
  if (r.theoGio) return r.cot.map(c => ({ n: c.k + 'h', d: `${c.k}:00 đến ${c.k}:59`, v: c.v }));
  if (r.cot.length <= 62) return r.cot.map(c => ({ n: c.k.slice(8) + '/' + c.k.slice(5, 7), d: ngayVn(c.k), v: c.v }));
  const g = new Map(); r.cot.forEach(c => g.set(c.k.slice(0, 7), (g.get(c.k.slice(0, 7)) || 0) + c.v));
  return [...g].map(([k, v]) => ({ n: k.slice(5) + '/' + k.slice(2, 4), d: 'Tháng ' + k.slice(5) + '/' + k.slice(0, 4), v }));
}
const TIEM = '<svg class="tiem" viewBox="0 0 170 120" aria-hidden="true"><path d="M8 112h154" stroke="#0b3147" stroke-width="3" stroke-linecap="round"/><path d="M28 52h114v60H28z" fill="#fff" stroke="#2c70d4" stroke-width="3"/><path d="M40 62h46v32H40z" fill="#d6f2fd" stroke="#2c70d4" stroke-width="3"/><path d="M102 62h28v50h-28z" fill="#4e96f7"/><circle cx="108" cy="88" r="2.500" fill="#fff"/><path d="M30 18h110l14 28H16z" fill="#ffcb32"/><path d="M52 18h22l-4 28H43zM96 18h22l9 28h-27z" fill="#fff"/><path d="M16 46h27a13.500 11 0 0 1-27 0zM70 46h30a15 11 0 0 1-30 0zM127 46h27a13.500 11 0 0 1-27 0z" fill="#ffcb32"/><path d="M43 46h27a13.500 11 0 0 1-27 0zM100 46h27a13.500 11 0 0 1-27 0z" fill="#e9f3f8"/><path d="M54 76h14l-2 14H56zM68 79h5v6h-6" fill="none" stroke="#0b3147" stroke-width="2.500" stroke-linejoin="round"/></svg>';
function veBaoCao() {
  const r = BC.r, cot = cotBieuDo(r), max = Math.max(...cot.map(c => c.v)), mu = 10 ** Math.floor(Math.log10(max || 1)), buoc = [1, 2, 2.5, 5, 10].map(x => x * mu).find(x => max / x <= 4) || mu * 10, tran = Math.max(buoc, Math.ceil(max / buoc) * buoc);
  const ke = []; for (let v = 0; v <= tran + 1; v += buoc) ke.push(v);
  const nhip = Math.ceil(cot.length / 12), top = r.mon.slice(0, 5), h = Number(new Date().toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh', hour: 'numeric', hourCycle: 'h23' }));
  const o = (ten, v, hinh, mau) => `<div>${ten}<b class="so" style="color:${mau}"><span class="bt" style="background:${mau}">${i(hinh)}</span>${v}</b></div>`;
  const haiNgay = `<div class="haingay">${oNgay('tu', 'aria-label="Từ ngày"')}<span>-</span>${oNgay('den', 'aria-label="Đến ngày"')}</div>`;
  $('#vung').innerHTML = `<section class="bang chao"><div class="ruotbang">${TIEM}<h1 class="chu">Chào buổi ${h < 11 ? 'sáng' : h < 14 ? 'trưa' : h < 18 ? 'chiều' : 'tối'} ${esc(S.toi.ten)}</h1><p class="nhat">Tình hình kinh doanh</p>
      <div class="ngaybc"><span>Từ ngày</span>${oNgay('tu', 'aria-label="Từ ngày"')}<span></span><span>Đến ngày</span>${oNgay('den', 'aria-label="Đến ngày"')}${nutKhoang()}</div>
      <div class="kpi la">${o('Doanh số', tien(r.doanhSo), 'bieu', 'var(--xanh)')}${o('Đã thu', tien(r.daThu), 'tienhinh', 'var(--nhat)')}${o('Chưa thu', tien(r.chuaThu), 'dongho', 'var(--cam)')}${o('Số hóa đơn', r.soBill, 'bill', 'var(--nhat)')}${o('Số món đã phục vụ', r.soMon, 'ly', 'var(--nhat)')}${o('Lương nhân viên', tien(r.luong), 'nguoi', 'var(--do)')}</div></div></section>
    <section class="bang"><div class="ruotbang"><div class="hang"><h2>Doanh thu theo thời gian</h2><button class="nut gon day" data-a="bangSo">${BC.so ? 'Xem biểu đồ' : 'Xem bảng số'}</button></div>${haiNgay}
      ${!max ? '<p class="nhat giua" style="padding:50px 0">Chưa có doanh thu trong khoảng này.</p>' : BC.so ? `<div class="cuon"><table style="max-width:460px;margin:auto"><thead><tr><th>Thời gian</th><th>Doanh thu</th></tr></thead><tbody>${cot.map(c => `<tr><td>${c.d}</td><td class="phai">${tien(c.v)}</td></tr>`).join('')}</tbody></table></div>`
        : `<div class="bd" style="--truc:${tien(tran).length}ch"><div class="truc">${ke.map(v => `<span class="so" style="bottom:${v / tran * 100}%">${tien(v)}</span>`).join('')}</div><div class="ve">${ke.slice(1).map(v => `<div class="ke" style="bottom:${v / tran * 100}%"></div>`).join('')}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${cot.map((c, k) => `${(k + .5) / cot.length * 100},${100 - c.v / tran * 100}`).join(' ')}" fill="none" stroke="#2c70d4" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>${cot.map(c => `<button class="cot" data-d="${c.d}" data-v="${c.v}" aria-label="${c.d}: ${tien(c.v)}"><i style="bottom:${c.v / tran * 100}%"></i></button>`).join('')}</div><div class="nhanx">${cot.map((c, k) => `<span>${k % nhip ? '' : c.n}</span>`).join('')}</div></div>`}</div></section>
    <section class="bang"><div class="topsp dau1"><h2 class="chu" style="grid-column:1/3">Top Sản phẩm bán chạy</h2><span>Lượt bán</span><span>Doanh thu</span></div>${top.map(m => `<div class="topsp">${anhTron(m.id, m.ten)}<div><div style="font-weight:500">${esc(m.ten)}</div><div class="nho nhat">${esc(S.dm.sanPham.find(s => s.id === m.id)?.nhom || '')}</div></div><span class="so">${m.sl}</span><span class="so">${tien(m.tien)}</span></div>`).join('') || '<p class="nhat giua" style="padding:30px">Chưa bán món nào.</p>'}
      ${top.length ? `<div style="padding:0 20px">${haiNgay}</div>${banh('Top sản phẩm bán chạy (Doanh thu)', 'tien')}${banh('Top sản phẩm bán chạy (Lượt bán)', 'sl')}` : ''}</section>
    <section class="bang"><div class="ruotbang"><h2 class="chu">Doanh thu theo sản phẩm</h2><div class="hang" style="margin:6px 0 14px;gap:14px 24px"><label class="o">Từ ngày${oNgay('tu')}</label><label class="o">Đến ngày${oNgay('den')}</label><label class="o" style="width:280px">Sản phẩm<select data-n="spBc">${luaChon([['', 'Tất cả'], ...[...S.dm.sanPham].sort((a, b) => a.ten.localeCompare(b.ten, 'vi')).map(s => [s.id, s.ten])], BC.sp)}</select></label></div>
      <label class="gat"><input type="checkbox" data-n="coBc"${BC.co ? ' checked' : ''}>Chỉ xem sản phẩm có doanh thu</label>${thanhBang('mon')}<div id="bangMon"></div><p class="nho nhat" style="margin-top:8px">Tính theo giá món, chưa trừ giảm giá của hóa đơn${r.giam ? ` (${tien(r.giam)})` : ''}.</p></div></section>`;
  veBangMon();
  const ve = $('.bd .ve'); if (!ve) return;
  const hien = e => { $('.ghi', ve)?.remove(); const c = e.target.closest('.cot'); if (!c) return; const g = document.createElement('div'); g.className = 'ghi'; g.textContent = c.dataset.d + ': ' + tien(c.dataset.v); ve.append(g); g.style.left = Math.min(Math.max(c.offsetLeft + c.offsetWidth / 2, g.offsetWidth / 2), ve.clientWidth - g.offsetWidth / 2) + 'px'; g.style.top = Math.max(28, $('i', c).offsetTop - 10) + 'px'; };
  ve.addEventListener('pointerover', hien); ve.addEventListener('focusin', hien); ve.addEventListener('pointerleave', () => $('.ghi', ve)?.remove());
}
/** Biểu đồ tròn. Hai biểu đồ cùng lấy 5 món có doanh thu cao nhất để một món luôn giữ một màu, phần còn lại gộp vào "Món khác". */
function banh(tieuDe, k) {
  const mau = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac'], tong = BC.r.mon.reduce((s, m) => s + m[k], 0); if (!tong) return '';
  const ds = BC.r.mon.slice(0, 5).map((m, x) => ({ ten: m.ten, v: m[k], m: mau[x] })), con = tong - ds.reduce((s, x) => s + x.v, 0); if (con > 0) ds.push({ ten: 'Món khác', v: con, m: '#9aabb6' });
  const diem = (g, r) => `${(100 + r * Math.sin(g * 2 * Math.PI)).toFixed(2)} ${(100 - r * Math.cos(g * 2 * Math.PI)).toFixed(2)}`; let g = 0;
  const mieng = ds.filter(x => x.v > 0).map(x => { const p = x.v / tong, a = g; g += p; const [tx, ty] = diem(a + p / 2, p > .999 ? 0 : 62).split(' ');
    return `<g>${p > .999 ? `<circle cx="100" cy="100" r="96" fill="${x.m}"/>` : `<path d="M100 100L${diem(a, 96)}A96 96 0 ${p > .5 ? 1 : 0} 1 ${diem(g, 96)}z" fill="${x.m}" stroke="#fff" stroke-width="2"/>`}<title>${esc(x.ten)}: ${tien(x.v)}</title>${tien(x.v).length * 6.2 < 124 * Math.sin(Math.min(p, .5) * Math.PI) ? `<text x="${tx}" y="${ty}" fill="${x.m === mau[0] ? '#fff' : '#0b3147'}">${tien(x.v)}</text>` : ''}</g>`; }).join('');
  return `<div class="banh"><h3>${tieuDe}</h3><ul>${ds.map(x => `<li style="--c:${x.m}">${esc(x.ten)}</li>`).join('')}</ul><svg viewBox="0 0 200 200" role="img" aria-label="${tieuDe}: ${esc(ds.map(x => x.ten + ' ' + tien(x.v)).join(', '))}">${mieng}</svg></div>`;
}
function veBangMon() {
  const t = khongDau(BANG.mon.tt.tim), co = new Set(BC.r.mon.map(m => m.id));
  const ds = [...BC.r.mon, ...(BC.co ? [] : S.dm.sanPham.filter(s => !co.has(s.id)).map(s => ({ id: s.id, ten: s.ten, sl: 0, tien: 0 })))].filter(m => (!BC.sp || m.id === BC.sp) && (!t || khongDau(m.ten).includes(t))).sort((a, b) => b.sl - a.sl), p = phanTrang(ds, 'mon');
  $('#bangMon').innerHTML = `<div class="cuon"><table><thead><tr><th>Sản phẩm</th><th>Lượt bán</th><th>Doanh thu</th></tr></thead><tbody>${p.ds.map(m => `<tr><td class="trai">${esc(m.ten)}</td><td class="phai">${m.sl}</td><td class="phai">${tien(m.tien)}</td></tr>`).join('') || '<tr><td colspan="3" class="nhat">Không có sản phẩm nào khớp.</td></tr>'}</tbody><tfoot><tr><td>Tổng cộng</td><td class="phai">${ds.reduce((s, m) => s + m.sl, 0)}</td><td class="phai">${tien(ds.reduce((s, m) => s + m.tien, 0))}</td></tr></tfoot></table></div>${p.html}`;
}
N.spBc = v => { BC.sp = v; BANG.mon.tt.p = 1; veBangMon(); };
N.coBc = v => { BC.co = v; BANG.mon.tt.p = 1; veBangMon(); };
H.bangSo = () => { BC.so = !BC.so; veBaoCao(); };

// ---------- nhân viên, chấm công, lương ----------
const NV = { thang: '', r: null, loc: 'lam' };
const taiLuong = () => taiTrang('bangLuong', { thang: NV.thang }, veNv, '#bangCong', () => { NV.thang = NV.r.thang; [$('[data-n=namNv]').value, $('#thangNv').value] = NV.thang.split('-'); });
VE.nhanvien = () => {
  NV.thang = NV.thang || S.homNay.slice(0, 7);
  const [y, m] = NV.thang.split('-'), nay = Number(S.homNay.slice(0, 4));
  $('main').innerHTML = `<section class="bang"><header class="daubang" style="padding-bottom:0"><h1>${i('nguoi')}Danh sách nhân viên</h1><div class="hang day"><button class="nut gon" data-a="suaNv">${i('them')}Thêm</button><button class="nut gon" data-a="taiLai">${i('moi')}Làm mới</button><button class="nut gon" data-a="tamUng">${i('tienhinh')}Tạm ứng</button></div></header><div class="chialoc"><div id="locNv"></div><div class="nd" id="dsNv"></div></div></section>
    <section class="bang"><header class="daubang"><h2>${i('lich')}Bảng tính lương</h2></header><div class="ruotbang" style="padding-top:0"><div class="thangluong"><label for="thangNv">Tháng tính lương</label><select id="thangNv" data-n="thangNv">${luaChon(Array.from({ length: 12 }, (_, k) => String(k + 1).padStart(2, '0')), m)}</select><select data-n="namNv" aria-label="Năm">${luaChon(Array.from({ length: 5 }, (_, k) => nay - 3 + k), y)}</select><button class="nut chinh gon" data-a="suaLuong">Sửa lương/giờ</button></div><div id="bangCong"><div class="cho">Đang tải…</div></div></div></section>`;
  taiLuong();
};
N.thangNv = v => { NV.thang = NV.thang.slice(0, 5) + v; taiLuong(); };
N.namNv = v => { NV.thang = v + NV.thang.slice(4); taiLuong(); };
function veNv(r) {
  NV.r = r; if (S.trang !== 'nhanvien') return;
  veDsNv();
  const [y, m] = r.thang.split('-').map(Number), soNgay = new Date(Date.UTC(y, m, 0)).getUTCDate(), ngay = Array.from({ length: soNgay }, (_, k) => k + 1), cuon = $('#bangCong .cuon')?.scrollLeft;
  const bang = r.nhanVien.filter(n => !n.daNghi || n.tongGio || n.tamUng), cong = f => bang.reduce((s, n) => s + f(n), 0), so = v => v.toLocaleString('vi-VN');
  $('#bangCong').innerHTML = !bang.length ? '<p class="nhat">Thêm nhân viên để bắt đầu chấm công.</p>' : `<div class="cuon"><table class="cong"><thead><tr><th class="c1">STT</th><th class="c2">Nhân viên</th>${ngay.map(d => `<th>${String(d).padStart(2, '0')}</th>`).join('')}<th class="c3">Tổng giờ làm</th><th class="c3">Lương 1h</th><th class="c3">Tạm ứng</th><th class="c4">Tổng lương</th></tr></thead>
    <tbody>${bang.map((n, k) => `<tr><td class="c1">${k + 1}</td><td class="c2">${esc(n.ten)}</td>${ngay.map(d => { const c = n.cong[d], nghi = c && c.loai !== r.loaiCong[0]; return `<td><button data-a="cham" data-id="${esc(n.id)}" data-d="${d}" class="so${nghi ? ' nghi' : ''}" aria-label="${esc(n.ten)}, ngày ${d}: ${c ? esc(c.loai) + ' ' + c.gio + ' giờ' : 'chưa chấm'}"${c ? ` title="${esc(c.loai + (c.ghiChu ? ': ' + c.ghiChu : ''))}"` : ''}>${c ? (nghi && !c.gio ? 'N' : so(c.gio)) : ''}</button></td>`; }).join('')}<td class="so"><b>${so(n.tongGio)}</b></td><td class="so">${n.luongThang ? tien(n.luongThang) : ''}</td><td class="so">${tien(n.tamUng)}</td><td class="so"><b>${tien(n.thucLinh)}</b></td></tr>`).join('')}</tbody>
    <tfoot><tr><td class="c1"></td><td class="c2">TỔNG CỘNG</td>${ngay.map(d => `<td class="so">${so(cong(n => n.cong[d]?.gio || 0))}</td>`).join('')}<td class="so">${so(cong(n => n.tongGio))}</td><td></td><td class="so">${tien(cong(n => n.tamUng))}</td><td class="so">${tien(cong(n => n.thucLinh))}</td></tr></tfoot></table></div><p class="nho nhat" style="margin-top:8px">Bấm vào ô ngày để chấm công. Tổng lương đã trừ tạm ứng còn lại trong tháng.</p>
    <div class="theluong">${bang.map(n => `<article><header><b>${esc(n.ten)}</b><span class="nho so">${r.thang.slice(5)}/${r.thang.slice(0, 4)}</span></header><div><div><span class="chua" style="color:var(--cam)">${i('dongho')}</span> Tổng giờ làm<b class="so">${so(n.tongGio)}</b></div><div><span class="chua" style="color:var(--luc)">${i('tienhinh')}</span> Tiền lương<b class="so">${tien(n.thucLinh)}</b></div></div></article>`).join('')}</div>`;
  if (cuon) $('#bangCong .cuon').scrollLeft = cuon;
}
function veDsNv() {
  const ds = NV.r.nhanVien.filter(n => NV.loc === 'tat' || n.daNghi === (NV.loc === 'nghi'));
  $('#locNv').innerHTML = cotLoc([{ ten: 'Trạng thái', n: 'ttNv', chon: 'radio', ds: [['lam', 'Đang làm việc'], ['nghi', 'Đã nghỉ việc']], co: k => k === NV.loc }], 'tatNv');
  $('#dsNv').innerHTML = `<div class="cuon"><table><thead><tr><th style="width:64px">STT</th><th>Tên nhân viên</th><th>Ngày sinh</th><th>Trạng thái</th></tr></thead><tbody>${ds.map((n, k) => `<tr class="bam" data-a="suaNv" data-id="${esc(n.id)}"><td>${k + 1}</td><td class="trai"><button class="tencot">${esc(n.ten)}</button></td><td class="so">${ngayVn(n.ngaySinh)}</td><td><span class="nhan${n.daNghi ? ' cho1' : ''}">${n.daNghi ? 'Đã nghỉ việc' : 'Đang làm việc'}</span></td></tr>`).join('') || '<tr><td colspan="4" class="nhat">Chưa có nhân viên nào ở mục này.</td></tr>'}</tbody></table></div>`;
}
N.ttNv = (v, d, t) => { NV.loc = t.value; veDsNv(); };
H.tatNv = () => { NV.loc = 'tat'; veDsNv(); };
H.suaNv = d => {
  const n = NV.r?.nhanVien.find(x => x.id === d.id) || {};
  hop(n.id ? 'Sửa nhân viên' : 'Thêm nhân viên', `<div class="luoi2">${oNhap('Tên nhân viên', 'ten', n.ten, 'maxlength="60"')}<label class="gat" style="align-self:start"><input type="checkbox" name="daNghi"${n.daNghi ? ' checked' : ''}>Đã nghỉ việc</label>${oNhap('Ngày sinh', 'ngaySinh', n.ngaySinh, 'type="date"')}${oNhap('CMND/CCCD', 'cccd', n.cccd, 'inputmode="numeric"')}${oNhap('Số giờ làm việc / ngày', 'gioNgay', n.gioNgay || '', 'inputmode="decimal"')}${oTien('Lương / giờ', 'luongGio', n.luongGio)}${oNhap('Ngày bắt đầu làm', 'batDau', n.batDau, 'type="date"')}${oNhap('Ngày cuối làm', 'ketThuc', n.ketThuc, 'type="date"')}${oNhap('Số điện thoại', 'sdt', n.sdt, 'inputmode="tel"')}<label class="o ca">Địa chỉ<textarea name="diaChi" rows="2">${esc(n.diaChi)}</textarea></label></div>`, nutLuu(),
    { luu: async f => { veNv(await goi('luuNhanVien', { ...f, id: n.id, thang: NV.thang })); bao('Đã lưu'); } });
};
H.cham = d => {
  const n = NV.r.nhanVien.find(x => x.id === d.id), c = n.cong[d.d], ngay = NV.thang + '-' + String(d.d).padStart(2, '0');
  const h = hop('Chỉnh sửa giờ công: ' + n.ten, `<div class="luoi2"><label class="o">Ngày làm việc<input value="${ngayVn(ngay)}" disabled></label>${oNhap('Số giờ làm', 'gio', c ? c.gio : n.gioNgay || '', 'inputmode="decimal"')}${oChon('Loại', 'loai', NV.r.loaiCong, c?.loai)}<label class="o ca">Ghi chú<textarea name="ghiChu" rows="2">${esc(c?.ghiChu)}</textarea></label></div>`, nutLuu(c ? '<button type="button" class="nut xoa" data-x>Xóa công</button>' : ''),
    { luu: async f => { veNv(await goi('luuGioCong', { ...f, nvId: n.id, ngay })); } });
  $('[name=loai]', h).onchange = e => { $('[name=gio]', h).value = e.target.value === NV.r.loaiCong[0] ? n.gioNgay || '' : 0; };
  if (c) $('[data-x]', h).onclick = async () => { const r = await lam(() => goi('luuGioCong', { nvId: n.id, ngay, xoa: 1 })); if (r) { h.close(); veNv(r); } };
};
H.suaLuong = () => {
  const ds = (NV.r?.nhanVien || []).filter(n => !n.daNghi || n.tongGio); if (!ds.length) return bao('Chưa có nhân viên nào.', 1);
  hop('Chỉnh sửa lương/giờ', `<table><thead><tr><th style="width:18%">STT</th><th>Nhân viên</th><th style="width:42%">Lương 1h</th></tr></thead><tbody>${ds.map((n, k) => `<tr><td>${k + 1}</td><td class="trai">${esc(n.ten)}</td><td><input class="tien" name="${esc(n.id)}" inputmode="numeric" value="${n.luongThang ? tien(n.luongThang) : ''}" aria-label="Lương 1h của ${esc(n.ten)}"></td></tr>`).join('')}</tbody></table><p class="nhat nho" style="margin-top:12px">Áp dụng từ tháng ${Number(NV.thang.slice(5))}/${NV.thang.slice(0, 4)} trở đi, các tháng trước giữ nguyên.</p>`, nutLuu(),
    { luu: async f => { veNv(await goi('luuLuongGio', { thang: NV.thang, ds: Object.keys(f).map(k => ({ nvId: k, luongGio: f[k] })) })); bao('Đã lưu'); } });
};
H.tamUng = () => {
  let ds = [];
  const d = hop('Danh sách tạm ứng', `<div class="luoi2"><label class="o">Từ ngày<input type="date" id="tuU" value="${NV.thang}-01" data-ngay="${ngayVn(NV.thang + '-01')}"></label><label class="o">Đến ngày<input type="date" id="denU" value="${congNgay(congNgay(NV.thang + '-01', 32).slice(0, 8) + '01', -1)}" data-ngay="${ngayVn(congNgay(congNgay(NV.thang + '-01', 32).slice(0, 8) + '01', -1))}"></label></div><div class="hang" style="gap:32px;margin:22px 0 14px"><button type="button" class="nut chinh" style="width:156px" data-xem>Xem</button><button type="button" class="nut chinh" style="width:156px" data-moi>Thêm mới</button></div><div id="bangU"></div>`);
  const tai = async () => {
    const o = $('#bangU', d); if (!o.firstChild) o.innerHTML = '<p class="nhat">Đang tải…</p>';
    try { ds = await goi('tamUng', { tu: $('#tuU', d).value, den: $('#denU', d).value }); } catch (e) { o.innerHTML = '<p class="nhat">Chưa tải được. Bạn bấm Xem để tải lại.</p>'; return bao(e.message, 1); }
    $('#bangU', d).innerHTML = `<div class="cuon"><table><thead><tr><th>STT</th><th>Ngày tạm ứng</th><th>Tên nhân viên</th><th>Tạm ứng</th><th>Đã trả/cấn trừ</th><th>Ghi chú</th></tr></thead><tbody>${ds.map((t, k) => `<tr class="bam" data-u="${esc(t.id)}"><td>${k + 1}</td><td class="so">${ngayVn(t.ngay)}</td><td class="trai"><button type="button" class="tencot">${esc(t.nhanVien)}</button></td><td class="so">${tien(t.soTien)}</td><td class="so">${tien(t.daTra)}</td><td class="trai">${esc(t.ghiChu)}</td></tr>`).join('') || '<tr><td colspan="6" class="nhat">Không có khoản tạm ứng nào trong khoảng này.</td></tr>'}</tbody></table></div>`;
  };
  const xong = () => { tai(); taiLuong(); };
  const sua = t => {
    const nv = NV.r.nhanVien.filter(n => !n.daNghi || n.id === t.nvId);
    const h = hop('Thêm/sửa tạm ứng', `<div class="luoi2">${oNhap('Ngày tạm ứng', 'ngay', t.ngay || S.homNay, 'type="date"')}${oChon('Nhân viên', 'nvId', [['', ''], ...nv.map(n => [n.id, n.ten])], t.nvId)}${oTien('Tạm ứng', 'soTien', t.soTien)}${oTien('Đã trả/cấn trừ', 'daTra', t.daTra)}<label class="o ca">Ghi chú<textarea name="ghiChu" rows="2">${esc(t.ghiChu)}</textarea></label></div>`, nutLuu(t.id ? '<button type="button" class="nut xoa" data-x>Xóa</button>' : ''),
      { luu: async f => { await goi('luuTamUng', { ...f, id: t.id }); xong(); } });
    if (t.id) $('[data-x]', h).onclick = async () => { if (await hoi('Xóa khoản tạm ứng này?') && await lam(() => goi('xoaTamUng', { id: t.id }))) { h.close(); xong(); } };
  };
  d.addEventListener('click', e => { if (e.target.closest('[data-moi]')) sua({}); if (e.target.closest('[data-xem]')) tai(); const u = e.target.closest('[data-u]'); if (u) sua(ds.find(x => x.id === u.dataset.u)); });
  tai();
};

// ---------- danh sách sản phẩm ----------
const SP = { nhom: new Set(), tt: 'ban' };
BANG.sp = { tt: { p: 1, moi: 20, tim: '' }, ve: () => veBangSp() };
const batTat = (tap, t) => { t.checked ? tap.add(t.value) : tap.delete(t.value); };
VE.sanpham = () => {
  const theoTt = S.dm.sanPham.filter(s => !SP.tt || s.dangBan === (SP.tt === 'ban'));
  $('main').innerHTML = `<section class="bang"><header class="daubang nen"><h1>${i('thung')}Danh sách sản phẩm</h1><div class="hang day"><button class="nut vienx gon" data-a="nhapSp">Nhập từ Excel</button><button class="nut vienx gon" data-a="suaSp">${i('them')}Thêm sản phẩm</button></div></header>
    <div class="chialoc">${cotLoc([{ ten: 'Nhóm sản phẩm', n: 'nhomSp', chon: 'checkbox', ds: dsDm('nhom').map(k => [k, k, theoTt.filter(s => s.nhom === k).length]), co: k => SP.nhom.has(k) }, { ten: 'Trạng thái', n: 'ttSp', chon: 'radio', ds: [['ban', 'Hoạt động'], ['ngung', 'Ngưng hoạt động']], co: k => k === SP.tt }], 'tatSp')}<div class="nd">${thanhBang('sp')}<div id="bangSp"></div></div></div></section>`;
  veBangSp();
};
function veBangSp() {
  const t = khongDau(BANG.sp.tt.tim), ds = S.dm.sanPham.filter(s => (!SP.tt || s.dangBan === (SP.tt === 'ban')) && (!SP.nhom.size || SP.nhom.has(s.nhom)) && (!t || khongDau(s.ten + ' ' + s.ma).includes(t))).sort((a, b) => a.ten.localeCompare(b.ten, 'vi')), p = phanTrang(ds, 'sp');
  const luuY = s => [!s.giaBan && ['var(--do)', 'Thiếu giá bán'], !s.nhom && ['var(--cam)', 'Chưa có nhóm'], !s.dangBan && ['var(--nhat)', 'Ngưng hoạt động']].filter(Boolean).map(([m, c]) => `<div><span style="color:${m}">●</span> <i>${c}</i></div>`).join('');
  $('#bangSp').innerHTML = `<div class="cuon"><table><thead><tr><th style="width:62px">STT</th><th>TÊN SẢN PHẨM</th><th>ĐVT</th><th>ĐƠN GIÁ</th><th>LƯU Ý</th></tr></thead><tbody>${p.ds.map((s, k) => `<tr class="bam" data-a="suaSp" data-id="${esc(s.id)}"><td>${p.dau + k + 1}</td><td class="trai"><button class="tencot">${esc(s.ten)}</button></td><td>${esc(s.dvt)}</td><td class="so">${tien(s.giaBan)}</td><td class="trai nho">${luuY(s)}</td></tr>`).join('') || '<tr><td colspan="5" class="nhat">Không có sản phẩm nào khớp.</td></tr>'}</tbody></table></div>${p.html}`;
}
N.nhomSp = (v, d, t) => { batTat(SP.nhom, t); BANG.sp.tt.p = 1; veBangSp(); };
N.ttSp = (v, d, t) => { SP.tt = t.value; BANG.sp.tt.p = 1; VE.sanpham(); };
H.tatSp = () => { SP.nhom.clear(); SP.tt = ''; BANG.sp.tt.p = 1; VE.sanpham(); };
const nhanLuu = (dm, loiNhan = 'Đã lưu', sau) => { nhanDm(dm); VE[S.trang](); sau?.(); bao(loiNhan); };
const nhomTich = (nhan, name, ds, co) => `<fieldset class="nhomtich"><legend>${nhan}</legend><div>${ds.map(x => `<label class="tich"><input type="checkbox" name="${name}" value="${esc(x)}"${co.includes(x) ? ' checked' : ''}>${esc(x)}</label>`).join('') || '<span class="nhat nho">Thêm ở trang Cấu hình chung.</span>'}</div></fieldset>`;
H.suaSp = d => {
  const s = S.dm.sanPham.find(x => x.id === d.id) || { dangBan: true, tuyChon: '', topping: '', nhom: '', dvt: dsDm('donvi')[0] }; let anh;
  const h = hop(s.id ? 'Sửa sản phẩm' : 'Thêm sản phẩm', `<div class="luoisp">${oNhap('Tên sản phẩm', 'ten', s.ten, 'maxlength="80"')}${oNhap('Mã sản phẩm', 'ma', s.ma, 'maxlength="30"')}${oChon('ĐVT', 'dvt', [['', ''], ...dsDm('donvi')], s.dvt)}${oChon('Nhóm', 'nhom', [['', ''], ...dsDm('nhom')], s.nhom)}${oTien('Giá vốn', 'giaVon', s.giaVon)}${oTien('Giá bán', 'giaBan', s.giaBan)}
    ${nhomTich('Tùy chọn', 'tuyChon', dsDm('tuychon'), s.tuyChon.split(', '))}${nhomTich('Topping', 'topping', dsDm('topping'), s.topping.split(', '))}<label class="o mota">Mô tả<textarea name="moTa" rows="3">${esc(s.moTa)}</textarea></label>
    <div class="anhsp"><label class="khunganh" title="Bấm để chọn ảnh"><span id="xemAnh"></span><input type="file" accept="image/*" id="tepAnh" aria-label="Chọn ảnh món"></label><div class="nho nhat">Bấm vào hình để chọn ảnh <button type="button" class="lien" data-boanh>Bỏ ảnh</button></div><label class="gat"><input type="checkbox" name="dangBan"${s.dangBan ? ' checked' : ''}>Hoạt động</label><button class="nut vienx luusp">${i('luu')}Lưu</button>${s.id ? '<button type="button" class="nut xoa" data-x>Xóa</button>' : ''}</div></div>`, '',
    { luu: async f => { const dm = await goi('luuSanPham', { tuyChon: [], topping: [], ...f, id: s.id, anh }); if (anh !== undefined) S.anh = await goi('anhMon'); nhanLuu(dm); } });
  const xem = a => { $('#xemAnh', h).innerHTML = a ? `<img src="${esc(a)}" alt="">` : lyNuoc(s.ten || 'món'); };
  xem(S.anh[s.id]);
  $('#tepAnh', h).onchange = async e => { if (e.target.files[0]) try { anh = await thuNho(e.target.files[0]); xem(anh); } catch (x) { bao('Không đọc được ảnh này.', 1); } };
  $('[data-boanh]', h).onclick = () => { anh = ''; xem(''); };
  if (s.id) $('[data-x]', h).onclick = async () => { if (!await hoi(`Bạn có thực sự muốn xóa "${s.ten}"?`, 'Có', '<p class="nhat">Hóa đơn cũ vẫn giữ tên và giá của món này.</p>')) return; const r = await lam(() => goi('xoaSanPham', { id: s.id })); if (r) { h.close(); nhanLuu(r); } };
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

// ---------- danh sách bàn ----------
const B = { kv: new Set(), tt: '1' };
VE.dsban = () => {
  const ds = S.dm.dsBan.filter(b => (!B.kv.size || B.kv.has(b.khuVuc)) && (!B.tt || b.hoatDong === (B.tt === '1')));
  $('main').innerHTML = `<section class="bang"><header class="daubang nen"><h1>${i('luoi')}Danh sách bàn</h1><button class="nut vienx gon day" data-a="suaBan">${i('them')}Thêm bàn</button></header>
    <div class="chialoc">${cotLoc([{ ten: 'Khu vực', n: 'kvBan', chon: 'checkbox', ds: dsDm('khuvuc').map(k => [k, k]), co: k => B.kv.has(k) }, { ten: 'Trạng thái', n: 'ttBan', chon: 'radio', ds: [['1', 'Hoạt động'], ['0', 'Ngưng hoạt động']], co: k => k === B.tt }], 'tatBan')}
    <div class="nd"><div class="dsban">${ds.map(b => `<button data-a="suaBan" data-id="${esc(b.id)}"${b.hoatDong ? '' : ' class="ngung"'}><b${b.ten.length > 3 ? ' class="dai"' : ''}>${esc(b.ten)}</b><span>${esc(chuBan(b.ten, 'Bàn'))}</span>${esc(b.khuVuc)}</button>`).join('') || '<p class="nhat ca">Không có bàn nào ở mục này.</p>'}</div></div></div></section>`;
};
N.kvBan = (v, d, t) => { batTat(B.kv, t); VE.dsban(); };
N.ttBan = (v, d, t) => { B.tt = t.value; VE.dsban(); };
H.tatBan = () => { B.kv.clear(); B.tt = ''; VE.dsban(); };
H.suaBan = d => {
  const b = S.dm.dsBan.find(x => x.id === d.id) || { hoatDong: true, khuVuc: [...B.kv][0] || dsDm('khuvuc')[0] };
  const h = hop(b.id ? 'Sửa ' + chuBan(b.ten) : 'Thêm bàn', `<div class="luoi2">${oNhap('Tên bàn', 'ten', b.ten, 'maxlength="30"')}${oChon('Khu vực', 'khuVuc', dsDm('khuvuc'), b.khuVuc)}<label class="gat"><input type="checkbox" name="hoatDong"${b.hoatDong ? ' checked' : ''}>Hoạt động</label></div>`, nutLuu(b.id ? '<button type="button" class="nut xoa" data-x>Xóa</button>' : ''), { luu: async f => nhanLuu(await goi('luuBan', { ...f, id: b.id })) });
  if (b.id) $('[data-x]', h).onclick = async () => { if (!await hoi(`Bạn có thực sự muốn xóa ${chuBan(b.ten)}?`)) return; const r = await lam(() => goi('xoaBan', { id: b.id })); if (r) { h.close(); nhanLuu(r); } };
};

// ---------- cấu hình chung ----------
const DM = { nhom: 'Nhóm sản phẩm', tuychon: 'Tùy chọn', donvi: 'Đơn vị tính', topping: 'Topping', khuvuc: 'Khu vực' };
Object.keys(DM).forEach(k => { BANG[k] = { tt: { p: 1, moi: 10, tim: '' }, ve: () => veBangDm(k) }; });
const theDm = k => `<section class="bang"><div class="ruotbang"><form class="themmuc" data-dm="${k}"><input name="ten" placeholder="Tên ${DM[k].toLowerCase()} mới" aria-label="Tên ${DM[k].toLowerCase()} mới" maxlength="60"><button>Thêm</button></form>${thanhBang(k)}<div id="dm-${k}"></div></div></section>`;
function veBangDm(k) {
  const t = khongDau(BANG[k].tt.tim), p = phanTrang(S.dm.danhMuc.filter(x => x.loai === k && (!t || khongDau(x.ten).includes(t))), k);
  $('#dm-' + k).innerHTML = `<table><thead><tr><th style="width:58px">STT</th><th>${DM[k]}</th><th style="width:88px"><span class="an1">Thao tác</span></th></tr></thead><tbody>${p.ds.map((x, n) => `<tr><td>${p.dau + n + 1}</td><td class="trai">${esc(x.ten)}</td><td style="white-space:nowrap"><button class="icn" data-a="suaDm" data-id="${esc(x.id)}" aria-label="Sửa ${esc(x.ten)}" title="Sửa">${i('but')}</button><button class="icn" data-a="xoaDm" data-id="${esc(x.id)}" aria-label="Xóa ${esc(x.ten)}" title="Xóa">${i('rac')}</button></td></tr>`).join('') || '<tr><td colspan="3" class="nhat">Chưa có mục nào.</td></tr>'}</tbody></table>${p.html}`;
}
VE.cauhinh = () => {
  const c = S.dm.cauHinh;
  $('main').innerHTML = `<h1 class="an1">Cấu hình chung</h1><div class="haicot"><div>${['nhom', 'donvi', 'khuvuc'].map(theDm).join('')}</div><div>${['tuychon', 'topping'].map(theDm).join('')}
      <section class="bang"><div class="ruotbang"><div class="hang" style="margin-bottom:14px"><h2>Tài khoản đăng nhập</h2><button class="nut vienx gon day" data-a="suaTk">${i('them')}Thêm</button></div><div id="dsTk"><div class="cho">Đang tải…</div></div></div></section></div></div>
    <section class="bang" style="margin-top:16px"><div class="ruotbang"><h2>Thông tin quán và khổ in</h2><form id="fch" class="luoi2" style="margin-top:16px">${oNhap('Tên quán', 'tenQuan', c.tenQuan, 'maxlength="60"')}${oNhap('Điện thoại', 'dienThoai', c.dienThoai)}${oNhap('Địa chỉ', 'diaChi', c.diaChi)}${oNhap('Lời cuối hóa đơn', 'loiCam', c.loiCam)}${oNhap('Mật khẩu wifi', 'wifi', c.wifi, 'maxlength="60"')}${oChon('Khổ giấy in bill', 'khoGiay', [['80', '80 mm'], ['58', '58 mm']], c.khoGiay)}${oNhap('Tem dán ly: rộng (mm)', 'temRong', khoTem()[0], 'inputmode="numeric" maxlength="3"')}${oNhap('Tem dán ly: cao (mm)', 'temCao', khoTem()[1], 'inputmode="numeric" maxlength="3"')}<button type="button" class="nut ca" data-a="thuTem">${i('in')}In thử tem</button><button class="nut chinh ca">Lưu</button></form></div></section>
    <section class="bang" style="margin-top:16px"><div class="ruotbang"><h2>Tài khoản nhận chuyển khoản</h2><form id="ftk" class="luoi2" style="margin-top:16px">${oChon('Ngân hàng', 'nganHang', [['', 'Chọn ngân hàng'], ...NGAN_HANG], c.nganHang)}${oNhap('Số tài khoản', 'soTk', c.soTk, 'maxlength="30" autocomplete="off"')}<div class="ca">${oNhap('Tên chủ tài khoản (không dấu)', 'tenTk', c.tenTk, 'maxlength="50" autocapitalize="characters" autocomplete="off"')}</div><div class="ca qrthu" id="qrThu"></div>${coTk(c) ? '<button type="button" class="nut xoa" data-a="boQr">Bỏ mã QR</button>' : ''}<button class="nut chinh${coTk(c) ? '' : ' ca'}">Lưu</button></form></div></section>`;
  Object.keys(DM).forEach(veBangDm);
  $$('#fch, #ftk').forEach(f => f.addEventListener('submit', () => luuCh()));
  $('#ftk').addEventListener('input', veQrThu); veQrThu();
  $$('[data-dm]').forEach(f => f.addEventListener('submit', async () => { const ten = docForm(f).ten; if (!ten) return; const r = await lam(() => goi('luuDanhMuc', { loai: f.dataset.dm, ten })); if (r) nhanLuu(r, 'Thêm mới thành công', () => $(`[data-dm=${f.dataset.dm}] input`).focus()); }));
  taiTk();
};
/** Lưu cả hai khung cùng lúc, vì lưu xong trang vẽ lại: chỉ lưu một khung thì chữ đang gõ dở ở khung kia sẽ mất. */
const luuCh = async (them = {}, loiNhan) => { const r = await lam(() => goi('luuCauHinh', { ...docForm($('#fch')), ...docForm($('#ftk')), ...them })); if (r) nhanLuu(r, loiNhan); };
H.boQr = async () => { if (await hoi('Bỏ mã QR trên bill?', 'Bỏ mã QR', '<p class="nhat">Bill sẽ không in phần quét mã nữa. Muốn in lại thì nhập tài khoản và bấm Lưu.</p>')) luuCh({ nganHang: '', soTk: '', tenTk: '' }, 'Đã bỏ mã QR'); };
/** Mã thử 10.000đ vẽ theo đúng những gì đang gõ, để quét kiểm tra trước khi lưu. */
function veQrThu() {
  const f = docForm($('#ftk')), tk = { nganHang: f.nganHang, soTk: f.soTk.replace(/[\s.-]/g, ''), tenTk: chuNganHang(f.tenTk, 50) }, du = coTk(tk) && /^[0-9A-Za-z]{4,19}$/.test(tk.soTk);
  $('#qrThu').innerHTML = du ? `<div class="hinh">${hinhQr(noiDungQr(tk, 10000, 'IN THU'))}<div class="nho">${esc(tk.tenTk)}</div></div><p class="nhat">Mã thử 10.000đ: quét bằng app ngân hàng để kiểm tra đúng tên tài khoản (không cần chuyển).</p>` : '<p class="nhat">Nhập đủ 3 ô trên để bill có mã QR đúng số tiền của hóa đơn. Bỏ trống thì bill không in mã.</p>';
}
/** In thử bằng khổ đang gõ trong ô, chưa cần bấm Lưu. */
H.thuTem = () => {
  const f = docForm($('#fch')), kho = [Number(f.temRong), Number(f.temCao)];
  if (!kho.every(x => x >= 15 && x <= 150)) return bao('Khổ tem dán ly phải từ 15 đến 150 mm.', 1);
  inTem({ so: '001', ban: '1' }, { ten: 'Cà phê sữa', sl: 2, tc: 'Đá', tp: ['Kem muối'], gc: 'ít ngọt' }, kho);
};
let dsTk = [];
const taiTk = () => taiTrang('taiKhoan', {}, veTk, '#dsTk', () => {});
function veTk(r) { dsTk = r; const g = $('#dsTk'); if (g) g.innerHTML = `<table><thead><tr><th style="width:58px">STT</th><th>Tài khoản</th><th>Quyền</th><th style="width:60px"><span class="an1">Thao tác</span></th></tr></thead><tbody>${r.map((t, k) => `<tr><td>${k + 1}</td><td class="trai">${esc(t.ten)}<div class="nho nhat">${esc(t.tenDN)}</div></td><td>${t.vaiTro === 'quanly' ? 'Quản lý' : 'Nhân viên'}${t.khoa ? '<div class="nho" style="color:var(--do)">Đang khóa</div>' : ''}</td><td><button class="icn" data-a="suaTk" data-id="${esc(t.id)}" aria-label="Sửa tài khoản ${esc(t.ten)}" title="Sửa">${i('but')}</button></td></tr>`).join('')}</tbody></table>`; }
H.suaTk = d => {
  const t = dsTk.find(x => x.id === d.id) || { vaiTro: 'nhanvien' };
  hop(t.id ? 'Sửa tài khoản' : 'Thêm tài khoản', `<div class="luoi2">${oNhap('Tên người dùng', 'ten', t.ten, 'maxlength="60"')}${oNhap('Tên đăng nhập', 'tenDN', t.tenDN, 'autocapitalize="none" autocomplete="off" maxlength="40"')}${oChon('Quyền', 'vaiTro', [['nhanvien', 'Nhân viên: chỉ Trang chủ'], ['quanly', 'Quản lý: toàn quyền']], t.vaiTro)}<label class="o">${t.id ? 'Mật khẩu mới (bỏ trống nếu giữ nguyên)' : 'Mật khẩu'}<input type="password" name="matKhau" autocomplete="new-password"></label>${t.id ? `<label class="gat"><input type="checkbox" name="khoa"${t.khoa ? ' checked' : ''}>Khóa tài khoản</label>` : ''}</div>`, nutLuu(),
    { luu: async f => { veTk(await goi('luuTaiKhoan', { ...f, id: t.id })); bao('Đã lưu'); } });
};
H.suaDm = d => { const x = S.dm.danhMuc.find(k => k.id === d.id); hop('Đổi tên', oNhap('Tên', 'ten', x.ten, 'maxlength="60"'), nutLuu(), { lop: 'hep', luu: async f => nhanLuu(await goi('luuDanhMuc', { id: x.id, loai: x.loai, ten: f.ten })) }); };
H.xoaDm = async d => { const x = S.dm.danhMuc.find(k => k.id === d.id); if (!await hoi(`Bạn có thực sự muốn xóa "${x.ten}"?`, 'Có', x.loai === 'khuvuc' ? '' : '<p class="nhat">Mục này cũng được gỡ khỏi các sản phẩm đang dùng.</p>')) return; const r = await lam(() => goi('xoaDanhMuc', { id: x.id })); if (r) nhanLuu(r); };

// ---------- chạy ----------
if (S.token) moApp(); else veDangNhap();
