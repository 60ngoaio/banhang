// ---------- sơ đồ bàn và hàng chờ lên món ----------
const donCua = banId => S.don.filter(o => o.banId === banId);
const chuaThu = ds => ds.find(o => !o.thuLuc);
const monCon = o => o.mon.filter(m => m.sl > 0);
const chuaLen = o => monCon(o).filter(m => !m.len);
const banDung = () => S.dm.dsBan.filter(b => b.hoatDong || donCua(b.id).length);
function daNgoi(luc) {
  const p = Math.max(0, Math.floor((Date.now() - new Date(luc.replace(' ', 'T') + '+07:00')) / 6e4));
  return p < 60 ? p + ' phút' : p < 1440 ? Math.floor(p / 60) + ' giờ ' + (p % 60 ? p % 60 + "'" : '') : Math.floor(p / 1440) + ' ngày';
}
const phuMon = m => [m.tc, ...(m.tp || [])].filter(Boolean).join(', ') + (m.gc ? `${m.tc || (m.tp || []).length ? '. ' : ''}Ghi chú: ${m.gc}` : '');

VE.ban = () => {
  const cho = S.don.flatMap(o => chuaLen(o).map(m => ({ o, m }))).sort((a, b) => (a.o.ngay + a.m.luc < b.o.ngay + b.m.luc ? -1 : 1));
  const khu = dsDm('khuvuc').filter(k => !S.kv || k === S.kv), cuon = $('.hangcho')?.scrollTop;
  $('main').innerHTML = `<div class="dau">${laQl() ? '' : `<img src="${LOGO}" alt="Ngoại Ô café" width="52" height="52">`}<h1>${esc(S.dm.cauHinh.tenQuan || 'Bán hàng')}</h1>
    <div class="chips" role="group" aria-label="Khu vực">${['', ...dsDm('khuvuc')].map(k => `<button class="chip" data-a="khu" data-k="${esc(k)}" aria-pressed="${k === S.kv}">${esc(k || 'Cả quán')}</button>`).join('')}</div>
    <div class="hang day">${laQl() ? '' : `<button class="nut" data-a="toi">${i('nguoi')}${esc(S.toi.ten)}</button>`}<button class="nut chinh" data-a="taoDon">${i('them')}Mở đơn</button></div></div>
    <div class="tabs"><button class="chip" data-a="xem" data-k="xemban" aria-pressed="${S.xem === 'xemban'}">Bàn</button><button class="chip" data-a="xem" data-k="xemcho" aria-pressed="${S.xem === 'xemcho'}">Chờ phục vụ (${cho.length})</button></div>
    <div class="quay ${S.xem}"><div class="vungban">${khu.map(veKhu).join('') || '<div class="cho">Chưa có khu vực nào.</div>'}</div>
    <section class="hangcho" aria-label="Chờ phục vụ"><header><h2>Chờ phục vụ</h2><span>${cho.length} món</span><button class="vuong day" data-a="chuong" aria-pressed="${coChuong()}" aria-label="Chuông báo món mới" title="Chuông báo món mới" style="opacity:${coChuong() ? 1 : .45}">${i('chuong')}</button></header>
    ${cho.map(veCho).join('') || '<p class="rong">Mọi món đã lên đủ.</p>'}</section></div>`;
  if (cuon) $('.hangcho').scrollTop = cuon;
};
function veKhu(k) {
  const ds = banDung().filter(b => b.khuVuc === k), co = ds.filter(b => donCua(b.id).length);
  const cl = co.filter(b => donCua(b.id).some(o => chuaLen(o).length)).length, ct = co.filter(b => chuaThu(donCua(b.id))).length;
  return `<section class="khu"><header><h2>${esc(k)}</h2><span>${ds.length - co.length} trống, ${co.length} có khách${cl ? `, ${cl} chưa lên món` : ''}${ct ? `, ${ct} chưa thanh toán` : ''}</span></header>
    <div class="luoiban">${ds.map(veBan).join('') || '<p class="nhat">Khu này chưa có bàn.</p>'}</div></section>`;
}
function veBan(b) {
  const ds = donCua(b.id), id = esc(b.id);
  if (!ds.length) return `<button class="trong" data-a="moBan" data-id="${id}"><b>${esc(b.ten)}</b>Trống</button>`;
  const no = chuaThu(ds), cl = ds.reduce((s, o) => s + chuaLen(o).length, 0), vao = ds.map(o => o.taoLuc).sort()[0], daThu = ds.filter(o => o.thuLuc).reduce((s, o) => s + o.daThu, 0);
  return `<article class="phieu ban${no ? '' : ' du'}"><button class="mo" data-a="moBan" data-id="${id}"><span class="tren"><b>${esc(b.ten)}</b><span class="nho nhat phai">${gio(vao)}<br>${daNgoi(vao)}</span></span>
    <span class="nhan ${cl ? 'cho1' : 'xong'}">${cl ? `Chưa lên ${cl} món` : 'Đã lên đủ món'}</span>
    ${no ? `<span class="nhan no so">Chưa thanh toán ${tien(no.thanhTien)}</span>` : ''}${daThu || !no ? `<span class="nhan xong so">Đã thanh toán ${tien(daThu)}</span>` : ''}</button>
    <nav aria-label="Thao tác bàn ${esc(b.ten)}"><button data-a="traBan" data-id="${id}">${i('ve')}Trả bàn</button><button data-a="chuyenBan" data-id="${id}">${i('doi')}Chuyển</button><button data-a="gopBan" data-id="${id}">${i('gop')}Gộp</button></nav></article>`;
}
const veCho = ({ o, m }) => `<div class="mon"><span class="sl so">${m.sl}</span><div><div class="ten">${esc(m.ten)}</div><div class="nho nhat">${phuMon(m) ? esc(phuMon(m)) + '<br>' : ''}HĐ ${esc(o.so)}, ${esc(m.luc)}${m.bep < m.sl ? ', <b>chưa báo pha chế</b>' : ''}</div></div><span class="taiban">${esc(o.ban)}</span>
  <div class="viec"><button class="nut dam gon" data-a="lenMon" data-id="${esc(o.id)}" data-m="${esc(m.id)}">Đã lên món</button><button class="vuong" data-a="inMon" data-id="${esc(o.id)}" data-m="${esc(m.id)}" aria-label="In phiếu pha chế món này" title="In phiếu pha chế">${i('in')}</button><button class="vuong" data-a="moBill" data-id="${esc(o.id)}" aria-label="Mở hóa đơn để thanh toán" title="Thanh toán">${i('tienhinh')}</button></div></div>`;

H.khu = d => { S.kv = d.k; VE.ban(); };
H.xem = d => { S.xem = d.k; VE.ban(); };
const tenBan = id => S.dm.dsBan.find(b => b.id === id)?.ten || '';
async function thaoTac(fn, a, loiNhan) {
  const r = await lam(() => goi(fn, a));
  if (r) { nhanDon(r); if (S.trang === 'ban') VE.ban(); if (loiNhan) bao(loiNhan); }
  return r;
}
H.lenMon = d => thaoTac('lenMon', { id: d.id, monId: d.m, len: 1 });
H.traBan = async d => {
  const ds = donCua(d.id), ten = tenBan(d.id), cl = ds.reduce((s, o) => s + chuaLen(o).length, 0);
  if (chuaThu(ds)) return bao(`Bàn ${ten} chưa thanh toán nên chưa trả bàn được.`, 1);
  if (cl && !await hoi(`Bàn ${ten} còn ${cl} món chưa lên`, 'Vẫn trả bàn', '<p class="nhat">Trả bàn thì các món này sẽ không còn ở mục Chờ phục vụ.</p>')) return;
  thaoTac('traBan', { banId: d.id, chac: cl ? 1 : 0 }, `Đã trả bàn ${ten}`);
};
/** Hộp chọn bàn, gom theo khu. loc(ban) quyết định bàn nào được chọn. */
function chonBan(tieuDe, loc, khiRong, them = '') {
  return new Promise(r => {
    let kq = null;
    const ds = S.dm.dsBan.filter(b => b.hoatDong && loc(b)), khu = [...new Set(ds.map(b => b.khuVuc))];
    const d = hop(tieuDe, them + (khu.map(k => `<h3 class="nho nhat">${esc(k)}</h3><div class="chonban">${ds.filter(b => b.khuVuc === k).map(b => `<button type="button" data-b="${esc(b.id)}">${esc(b.ten)}</button>`).join('')}</div>`).join('') || `<p>${khiRong}</p>`));
    d.addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) { kq = { id: b.dataset.b, form: docForm(d) }; d.close(); } });
    d.addEventListener('close', () => r(kq));
  });
}
H.chuyenBan = async d => {
  const c = await chonBan(`Chuyển bàn ${tenBan(d.id)} sang bàn trống`, b => !donCua(b.id).length, 'Hiện không còn bàn trống.');
  if (c) thaoTac('chuyenBan', { banId: d.id, sangId: c.id }, `Đã chuyển sang bàn ${tenBan(c.id)}`);
};
H.gopBan = async d => {
  const c = await chonBan(`Gộp bàn ${tenBan(d.id)} vào bàn đang có khách`, b => b.id !== d.id && donCua(b.id).length, 'Chưa có bàn nào khác đang có khách.');
  if (!c) return;
  const hai = chuaThu(donCua(d.id)) && chuaThu(donCua(c.id));
  if (await hoi(`Gộp bàn ${tenBan(d.id)} vào bàn ${tenBan(c.id)}?`, 'Gộp bàn', `<p>${hai ? 'Hai bàn đều chưa thanh toán nên sẽ nhập thành một hóa đơn.' : 'Có bàn đã thanh toán rồi, nên hóa đơn của mỗi bàn được giữ nguyên.'}</p>`)) thaoTac('gopBan', { banId: d.id, sangId: c.id }, `Đã gộp vào bàn ${tenBan(c.id)}`);
};

// ---------- chuông báo món mới ----------
let am = null;
const coChuong = () => nho.lay('sq_chuong') !== '0';
H.chuong = () => { nho.dat('sq_chuong', coChuong() ? '0' : '1'); VE.ban(); if (coChuong()) keu(); };
function keu() {
  try {
    am = am || new (window.AudioContext || window.webkitAudioContext)();
    [880, 1175].forEach((f, k) => { const o = am.createOscillator(), g = am.createGain(), t = am.currentTime + k * .18; o.frequency.value = f; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g).connect(am.destination); o.start(t); o.stop(t + .3); });
  } catch (e) { /* máy không phát được âm thanh */ }
}
/** Kêu khi có món mới được báo pha chế (kể cả từ máy khác). Lần tải đầu tiên thì im lặng. */
function baoChuong() {
  const nay = new Map(S.don.flatMap(o => chuaLen(o).filter(m => m.bep > 0).map(m => [m.id, m.bep])));
  const coMoi = S.daThay && [...nay].some(([k, n]) => n > (S.daThay.get(k) || 0));
  S.daThay = nay;
  if (coMoi && coChuong()) keu();
}

// ---------- màn hình gọi món ----------
let G = null;
const khoaDong = x => [x.sp, x.tc || '', [...(x.tp || [])].sort().join('|'), x.gc || ''].join('~');
H.moBan = d => {
  const ds = donCua(d.id), o = chuaThu(ds);
  if (ds.length && !o) return daThanhToan(ds.at(-1));
  moGoi(d.id, o);
};
H.taoDon = () => moGoi('', null);
H.moBill = d => { const o = S.don.find(x => x.id === d.id); if (!o) return; if (o.thuLuc) daThanhToan(o); else moGoi(o.banId, o); };
function daThanhToan(o) {
  const d = hop('Hóa đơn đã được thanh toán', `<p>HĐ ${esc(o.so)}, bàn ${esc(o.ban)}: <b class="so">${tien(o.thanhTien)}đ</b>, thu lúc ${gio(o.thuLuc)}.</p>`, `<button type="button" class="nut" data-in>${i('in')}In lại bill</button><button type="button" class="nut chinh" data-dong>Đóng</button>`);
  $('[data-in]', d).onclick = () => { d.close(); inGiay([giayBill(o)]); };
}
function moGoi(banId, o) {
  G = { banId, id: o?.id, rev: o?.rev, so: o?.so, dong: [], ghiChu: o?.ghiChu || '', giam: o?.giam || 0, dua: 0, nhom: '', tim: '', sua: false };
  if (o) G.dong = monCon(o).map(m => ({ ...m }));
  $('#goi').hidden = false; $('#goi').className = o && matchMedia('(max-width:820px)').matches ? 'mobill' : '';
  $('#goi').innerHTML = `<section class="chon"><div class="thanh"><button class="vuong" data-a="dongGoi" aria-label="Về sơ đồ bàn">${i('lui')}</button><div id="obanGoi"></div><input type="search" id="timmon" data-n="timMon" placeholder="Tìm món" aria-label="Tìm món">
    <select data-n="sapMon" aria-label="Sắp xếp">${luaChon([['ban', 'Bán chạy'], ['ten', 'Tên A-Z'], ['re', 'Giá thấp trước']], nho.lay('sq_sap') || 'ban')}</select>
    <button class="vuong" data-a="batAnh" aria-label="Hiện hoặc ẩn ảnh món" title="Hiện hoặc ẩn ảnh món">${i('anh')}</button></div><div class="chips" id="nhommon"></div><div class="ds"></div></section>
    <section class="bill" aria-label="Hóa đơn"></section><button class="nut chinh xembill" data-a="xemBill"></button>`;
  veDsMon(); veBill();
}
function dongGoi() { G = null; $('#goi').hidden = true; $('#goi').innerHTML = ''; if (S.trang === 'ban') VE.ban(); }
H.dongGoi = async () => { if (!G.sua || await hoi('Bỏ các món chưa lưu?', 'Bỏ', '<p class="nhat">Những thay đổi chưa bấm Pha chế, In bill hoặc Thanh toán sẽ mất.</p>')) dongGoi(); };
H.batAnh = () => { nho.dat('sq_anh', nho.lay('sq_anh') === '0' ? '1' : '0'); veDsMon(); };
H.nhomMon = d => { G.nhom = d.k; veDsMon(); };
H.xemBill = () => $('#goi').classList.add('mobill');
H.dongBill = () => $('#goi').classList.remove('mobill');
N.timMon = v => { G.tim = v; veDsMon(); };
N.sapMon = v => { nho.dat('sq_sap', v); veDsMon(); };
function veDsMon() {
  if (!G) return;
  const sap = { ban: (a, b) => b.luotBan - a.luotBan, ten: (a, b) => a.ten.localeCompare(b.ten, 'vi'), re: (a, b) => a.giaBan - b.giaBan }[nho.lay('sq_sap') || 'ban'];
  const t = khongDau(G.tim), ds = S.dm.sanPham.filter(s => s.dangBan && (!G.nhom || s.nhom === G.nhom) && (!t || khongDau(s.ten + ' ' + s.ma).includes(t))).sort(sap);
  const dem = {}; G.dong.forEach(m => { dem[m.sp] = (dem[m.sp] || 0) + m.sl; });
  $('#nhommon').innerHTML = ['', ...dsDm('nhom')].map(k => `<button class="chip" data-a="nhomMon" data-k="${esc(k)}" aria-pressed="${k === G.nhom}">${esc(k || 'Tất cả')}</button>`).join('');
  const o = $('#goi .ds'); o.classList.toggle('khonganh', nho.lay('sq_anh') === '0');
  o.innerHTML = ds.map(s => `<button class="sp${dem[s.id] ? ' co' : ''}" data-a="themMon" data-id="${esc(s.id)}"><span class="hinh">${S.anh[s.id] ? `<img src="${esc(S.anh[s.id])}" alt="">` : lyNuoc(s.ten)}</span><span class="ten">${esc(s.ten)}</span><span class="gia so">${tien(s.giaBan)}</span>${dem[s.id] ? `<span class="dem so">${dem[s.id]}</span>` : ''}</button>`).join('') || '<p class="nhat ca">Không có món nào khớp.</p>';
}
H.themMon = d => {
  const s = S.dm.sanPham.find(x => x.id === d.id), tc = s.tuyChon.split(', ').filter(Boolean), tp = s.topping.split(', ').filter(Boolean);
  if (!tc.length && !tp.length) return themDong({ sp: s.id, tc: '', tp: [], gc: '', sl: 1 });
  const h = hop(s.ten, `${tc.length ? `<div class="chips" style="flex-wrap:wrap">${tc.map((x, k) => `<label class="tich" style="margin-right:12px"><input type="radio" name="tc" value="${esc(x)}"${k ? '' : ' checked'}>${esc(x)}</label>`).join('')}</div>` : ''}
    ${tp.length ? `<h3 class="nho nhat" style="margin-top:12px">Topping</h3><div style="display:grid">${tp.map(x => `<label class="tich"><input type="checkbox" name="tp" value="${esc(x)}">${esc(x)}</label>`).join('')}</div>` : ''}
    <div style="margin-top:12px">${oNhap('Ghi chú cho pha chế', 'gc', '', 'maxlength="120"')}</div>`, '<button class="nut chinh">Thêm món</button>');
  h.addEventListener('submit', () => { const f = docForm(h); themDong({ sp: s.id, tc: f.tc || '', tp: f.tp || [], gc: f.gc, sl: 1 }); h.close(); });
};
function themDong(x) {
  const s = S.dm.sanPham.find(k => k.id === x.sp), co = G.dong.find(m => !m.len && khoaDong(m) === khoaDong(x) && (!m.id || m.gia === s.giaBan));
  if (co) co.sl++; else G.dong.push({ ...x, ten: s.ten, dvt: s.dvt, gia: s.giaBan, bep: 0, len: 0 });
  doiBill();
}
function doiBill() { G.sua = true; veBill(); veDsMon(); }
H.sl = d => {
  const m = G.dong[d.k], moi = m.sl + Number(d.d);
  if (m.len && d.d > 0) return themDong({ sp: m.sp, tc: m.tc, tp: m.tp, gc: m.gc, sl: 1 });
  if (m.len && !laQl()) return bao('Món đã lên, chỉ quản lý được bớt.', 1);
  if (moi < 1) G.dong.splice(d.k, 1); else m.sl = moi;
  doiBill();
};
H.ghiChuMon = d => { const m = G.dong[d.k]; hop('Ghi chú: ' + m.ten, oNhap('Ghi chú cho pha chế', 'gc', m.gc, 'maxlength="120"'), nutLuu(), { luu: async f => { m.gc = f.gc; doiBill(); } }); };
N.ghiChu = v => { G.ghiChu = v; G.sua = true; };
N.chonBanGoi = v => { G.banId = v; };
N.giam = v => { G.giam = soTien(v); G.sua = true; tinhBill(); };
N.dua = v => { G.dua = soTien(v); tinhBill(); };
H.dua = d => { G.dua = Number(d.v); $('#dua').value = tien(G.dua); tinhBill(); };
const tongBill = () => { const tong = G.dong.reduce((s, m) => s + m.sl * m.gia, 0), giam = Math.min(G.giam, tong); return { tong, giam, can: tong - giam, sl: G.dong.reduce((s, m) => s + m.sl, 0) }; };
const chuaBao = () => G.dong.filter(m => !m.len && m.sl !== m.bep).length;
function veBill() {
  const trong = S.dm.dsBan.filter(b => b.hoatDong && !donCua(b.id).length), cuon = $('.bill .than')?.scrollTop;
  $('#obanGoi').innerHTML = G.id ? `<b>Bàn ${esc(tenBan(G.banId))}</b>` : `<select id="banGoi" data-n="chonBanGoi" aria-label="Chọn bàn">${luaChon([['', 'Chọn bàn'], ...trong.map(b => [b.id, 'Bàn ' + b.ten + ', ' + b.khuVuc])], G.banId)}</select>`;
  $('.bill').innerHTML = `<header><div class="hang"><h1>${G.id ? 'Hóa đơn ' + esc(G.so) : 'Hóa đơn mới'}</h1>
      ${G.id ? `<button class="vuong day" data-a="huyBill" aria-label="Hủy bill" title="Hủy bill">${i('rac')}</button>` : ''}<button class="vuong dongbill${G.id ? '' : ' day'}" data-a="dongBill" aria-label="Chọn thêm món">${i('them')}</button></div>
    <input data-n="ghiChu" value="${esc(G.ghiChu)}" placeholder="Ghi chú hóa đơn" aria-label="Ghi chú hóa đơn" maxlength="200"></header>
    <div class="than">${G.dong.map((m, k) => `<div class="dong"><div><div class="ten">${esc(m.ten)}</div><div class="nho nhat">${phuMon(m) ? esc(phuMon(m)) + '<br>' : ''}<span class="so">${tien(m.gia)}</span>${m.dvt ? ' / ' + esc(m.dvt) : ''}</div></div><b class="so phai">${tien(m.gia * m.sl)}</b>
      <div class="viec"><span class="dem3"><button data-a="sl" data-k="${k}" data-d="-1" aria-label="Bớt ${esc(m.ten)}">−</button><b class="so">${m.sl}</b><button data-a="sl" data-k="${k}" data-d="1" aria-label="Thêm ${esc(m.ten)}">+</button></span>
      ${m.len ? '<span class="nhan xong">Đã lên</span>' : `<button class="lien nho" data-a="ghiChuMon" data-k="${k}">${m.gc ? 'Sửa ghi chú' : 'Ghi chú'}</button>`}
      <span class="hang day" style="flex-wrap:nowrap;gap:6px">${m.id ? `<button class="vuong" data-a="chuyenMon" data-k="${k}" aria-label="Chuyển món sang bàn khác" title="Chuyển món sang bàn khác">${i('sang')}</button>` : ''}<button class="vuong" data-a="inDong" data-k="${k}" aria-label="In phiếu pha chế món này" title="In phiếu pha chế">${i('in')}</button></span></div></div>`).join('') || '<div class="cho">Chọn món ở danh sách bên cạnh.</div>'}</div>
    <footer><div class="tong"><span>Tổng cộng</span><b class="so" id="tTong"></b></div>
      <label class="tong">Giảm giá<input class="tien" data-n="giam" inputmode="numeric" value="${G.giam ? tien(G.giam) : ''}" placeholder="0"></label>
      <div class="tong lon"><span>Thành tiền</span><span class="so" id="tCan"></span></div>
      <label class="tong">Khách đưa<input class="tien" id="dua" data-n="dua" inputmode="numeric" value="${G.dua ? tien(G.dua) : ''}" placeholder="0"></label>
      <div class="chips" id="tGoiY"></div><div class="tong"><span>Tiền thối lại</span><b class="so" id="tThoi"></b></div>
      <div class="ba"><button class="nut dam" data-a="phaChe">${i('ly')}<span id="tBep"></span></button><button class="nut" data-a="inBill">${i('in')}In bill</button><button class="nut chinh" data-a="thanhToan">Thanh toán</button></div></footer>`;
  if (cuon) $('.bill .than').scrollTop = cuon;
  tinhBill();
}
function tinhBill() {
  const t = tongBill(), cb = chuaBao();
  $('#tTong').textContent = tien(t.tong); $('#tCan').textContent = tien(t.can);
  $('#tThoi').textContent = G.dua ? (G.dua < t.can ? 'Thiếu ' + tien(t.can - G.dua) : tien(G.dua - t.can)) : '0';
  $('#tBep').textContent = cb ? `Pha chế (${cb})` : 'Pha chế';
  const goiY = t.can ? [...new Set([t.can, ...[1e4, 5e4, 1e5, 2e5, 5e5].map(x => Math.ceil(t.can / x) * x)])].sort((a, b) => a - b).slice(0, 5) : [];
  $('#tGoiY').innerHTML = goiY.map(v => `<button class="chip so" data-a="dua" data-v="${v}" aria-pressed="${v === G.dua}">${tien(v)}</button>`).join('');
  $('.xembill').innerHTML = `<span>${t.sl} món</span><span class="so">${tien(t.can)}</span><span>Xem bill</span>`;
}
/** Lưu bill lên máy chủ. them = { baoBep, thu }. Trả về { don, phieu } hoặc undefined nếu chưa lưu được. */
async function luuBill(them = {}) {
  if (!G.banId) { $('#goi').classList.remove('mobill'); $('#banGoi')?.focus(); return void bao('Bạn chọn bàn trước nhé.', 1); }
  if (!G.dong.length) return void bao(G.id ? 'Bill chưa có món nào. Muốn bỏ hẳn, bạn bấm hình thùng rác.' : 'Bạn chọn ít nhất một món.', 1);
  const r = await lam(() => goi('luuDon', { id: G.id, rev: G.rev, banId: G.banId, ghiChu: G.ghiChu, giam: tongBill().giam, ...them,
    mon: G.dong.map(m => m.id ? { id: m.id, sl: m.sl, gc: m.gc } : { sp: m.sp, tc: m.tc, tp: m.tp, gc: m.gc, sl: m.sl }) }));
  if (!r) return;
  nhanDon(r.ban);
  Object.assign(G, { id: r.don.id, rev: r.don.rev, so: r.don.so, giam: r.don.giam, dong: monCon(r.don).map(m => ({ ...m })), sua: false });
  veBill(); veDsMon();
  return r;
}
H.phaChe = async () => {
  const r = await luuBill({ baoBep: 1 });
  if (!r) return;
  if (!r.phieu.length) return bao('Các món này đã báo pha chế rồi.');
  bao('Đã báo pha chế'); inGiay([giayBep(r.don, r.phieu)]);
};
H.inBill = async () => { let o = S.don.find(x => x.id === G.id); if (G.sua || !o) { const r = await luuBill(); if (!r) return; o = r.don; } inGiay([giayBill(o)]); };
H.thanhToan = () => {
  const t = tongBill(), cb = chuaBao();
  if (!G.banId || !G.dong.length) return void luuBill();
  if (G.dua && G.dua < t.can) return bao('Khách đưa chưa đủ tiền.', 1);
  const d = hop(`Thanh toán bàn ${tenBan(G.banId)}`, `<div class="tong lon"><span>Thu</span><span class="so">${tien(t.can)}đ</span></div>${G.dua ? `<div class="tong" style="margin-top:8px"><span>Khách đưa</span><b class="so">${tien(G.dua)}</b></div><div class="tong"><span>Thối lại</span><b class="so">${tien(G.dua - t.can)}</b></div>` : ''}${cb ? `<p class="nhat" style="margin-top:12px">Còn ${cb} món chưa báo pha chế, app sẽ báo luôn.</p>` : ''}`,
    '<button type="button" class="nut" data-t="0">Chỉ thanh toán</button><button type="button" class="nut chinh" data-t="1">Thanh toán và in bill</button>');
  $$('[data-t]', d).forEach(b => b.onclick = async () => {
    d.close();
    const r = await luuBill({ baoBep: cb ? 1 : 0, thu: { khachDua: G.dua } });
    if (!r) return;
    dongGoi(); bao('Đã thanh toán ' + tien(r.don.thanhTien) + 'đ');
    const giay = []; if (r.phieu.length) giay.push(giayBep(r.don, r.phieu)); if (b.dataset.t === '1') giay.push(giayBill(r.don));
    if (giay.length) inGiay(giay);
  });
};
H.huyBill = async () => { if (await hoi(`Hủy HĐ ${G.so}?`, 'Hủy bill', '<p class="nhat">Toàn bộ món trong bill bị bỏ và bàn trở về trống.</p>') && await thaoTac('huyDon', { id: G.id, rev: G.rev }, 'Đã hủy bill')) dongGoi(); };
H.chuyenMon = async d => {
  const id = G.dong[d.k].id;
  if (G.sua && !await luuBill()) return;
  const m = G.dong.find(x => x.id === id); if (!m) return;
  const c = await chonBan(`Chuyển ${m.ten} sang bàn khác`, b => b.id !== G.banId && chuaThu(donCua(b.id)), 'Chỉ chuyển được sang bàn đang có khách và chưa thanh toán. Hiện chưa có bàn nào như vậy.',
    m.sl > 1 ? `<div style="max-width:160px;margin-bottom:14px">${oChon('Số lượng chuyển', 'sl', Array.from({ length: m.sl }, (_, k) => m.sl - k), m.sl)}</div>` : '');
  if (!c) return;
  const idBill = G.id, r = await thaoTac('chuyenMon', { id: G.id, rev: G.rev, monId: m.id, sangId: c.id, sl: Number(c.form.sl || 1) }, `Đã chuyển sang bàn ${tenBan(c.id)}`);
  if (!r) return;
  const o = S.don.find(x => x.id === idBill);
  if (o) moGoi(o.banId, o); else dongGoi();
};
H.inDong = d => { const m = G.dong[d.k]; inGiay([giayBep({ so: G.so || '', ban: tenBan(G.banId), ghiChu: G.ghiChu }, [m])]); };
H.inMon = d => { const o = S.don.find(x => x.id === d.id), m = o?.mon.find(x => x.id === d.m); if (m) inGiay([giayBep(o, [m])]); };

// ---------- in ----------
function inGiay(ds) {
  const g = $('#in'); g.style.setProperty('--kho', S.dm.cauHinh.khoGiay === '58' ? '48mm' : '72mm');
  g.innerHTML = ds.join('');
  setTimeout(() => window.print(), 60);
}
const ngayGio = s => { const d = s ? new Date(s.replace(' ', 'T') + '+07:00') : new Date(), p = o => d.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hourCycle: 'h23', ...o }); return p({ day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' + p({ hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
const dauGiay = ten => { const c = S.dm.cauHinh; return `<div class="dq"><img src="${LOGO_IN}" alt=""><div>${esc(c.diaChi)}${c.dienThoai ? `<br>SĐT: ${esc(c.dienThoai)}` : ''}</div></div><h2>${ten}</h2>`; };
const cuoiGiay = () => { const c = S.dm.cauHinh; return `<div class="cam"><i>${esc(c.loiCam)}</i>${c.wifi ? `<br><b><i>Pass wifi: ${esc(c.wifi)}</i></b>` : ''}</div>`; };
/** Tùy chọn (Đá, Nóng...) viết liền sau tên món, topping và ghi chú xuống dòng dưới. */
const tenIn = m => esc(m.ten + (m.tc ? ' ' + m.tc : ''));
const giayBep = (o, mon) => `<div class="to">${dauGiay('PHA CHẾ')}<div class="phai"><i>${ngayGio()}</i></div><div class="l bb"><b>BÀN: ${esc(o.ban)}</b><b>${o.so ? 'HĐ: ' + esc(o.so) : ''}</b></div>
  ${mon.map(m => `<div class="l ke1"><span>${m.sl < 0 ? '<b>HỦY</b> ' : ''}${tenIn(m)}${(m.tp || []).length ? `<br>+ ${esc(m.tp.join(', '))}` : ''}${m.gc ? `<br><i>Ghi chú: ${esc(m.gc)}</i>` : ''}</span><b>SL: ${Math.abs(m.sl)}</b></div>`).join('')}${o.ghiChu ? `<div>Ghi chú: ${esc(o.ghiChu)}</div>` : ''}${cuoiGiay()}</div>`;
function giayBill(o) {
  const l = (a, b, lop = '') => `<div class="l cham ${lop}"><span>${a}</span><span>${b}</span></div>`;
  return `<div class="to">${dauGiay('HÓA ĐƠN')}<div class="l ke1"><b>Bàn: ${esc(o.ban)}<br>HĐ: ${esc(o.so)}</b><i>${ngayGio(o.thuLuc)}</i></div>
    ${monCon(o).map(m => `<div class="l ke1"><span>${tenIn(m)} x ${m.sl}${m.dvt ? ' ' + esc(m.dvt) : ''}${m.tp.length ? `<br>+ ${esc(m.tp.join(', '))}` : ''}<br><i>Đơn giá: ${tien(m.gia)}</i></span><span>${tien(m.sl * m.gia)}</span></div>`).join('')}
    ${l('Tổng cộng', tien(o.tong))}${l('Giảm giá', tien(o.giam))}${l('Thành tiền', tien(o.thanhTien), 'dam1')}${o.thuLuc ? l('Tiền thanh toán', tien(o.khachDua)) + l('Tiền thối lại', tien(o.tienThoi), 'dam1') : ''}<div class="ke1"></div>${cuoiGiay()}</div>`;
}
