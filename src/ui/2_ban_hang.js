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
  const khu = dsDm('khuvuc').filter(k => !S.kv || k === S.kv);
  $('main').innerHTML = `<h1 class="an1">Trang chủ</h1><div class="tabs"><button data-a="xem" data-k="xemban" aria-pressed="${S.xem === 'xemban'}">Bàn</button><button data-a="xem" data-k="xemcho" aria-pressed="${S.xem === 'xemcho'}">Chờ phục vụ (${cho.length})</button></div>
    <div class="quay ${S.xem}"><section class="bang bangban" aria-label="Sơ đồ bàn"><header class="dauthe"><button class="nut" data-a="taoDon">${i('them')}Tạo đơn mới</button><select data-n="khu" aria-label="Khu vực">${luaChon([['', 'Toàn quán'], ...dsDm('khuvuc')], S.kv)}</select></header>${khu.map(veKhu).join('') || '<div class="cho">Chưa có khu vực nào.</div>'}</section>
    <section class="bang hangcho" aria-label="Chờ phục vụ"><header class="dauthe"><h2>Chờ phục vụ</h2><button class="vuong v5" data-a="chuong" aria-pressed="${coChuong()}" aria-label="Chuông báo món mới" title="${coChuong() ? 'Đang bật chuông báo món mới' : 'Đang tắt chuông báo món mới'}"><span style="display:grid;opacity:${coChuong() ? 1 : .35}">${i('chuong')}</span></button></header>
    ${cho.length ? `<div class="ds1">${cho.map(veCho).join('')}</div>` : '<p class="rong">Mọi món đã lên đủ.</p>'}</section></div>`;
};
function veKhu(k) {
  const ds = banDung().filter(b => b.khuVuc === k), co = ds.filter(b => donCua(b.id).length);
  const cl = co.filter(b => donCua(b.id).some(o => chuaLen(o).length)).length, ct = co.filter(b => chuaThu(donCua(b.id))).length;
  return `<section class="khu"><header class="daukhu"><div class="tenkhu"><span class="chulogo" aria-hidden="true"></span><h2 class="chu">${esc(k)}</h2></div>
    <div class="dembb"><div><span class="cham" style="--c:var(--troi)">Trống</span><b class="so">${ds.length - co.length}</b></div><div><span class="cham" style="--c:var(--luc)">Có khách</span><div class="hai"><b class="so">${co.length}</b><span>Chưa phục vụ: ${cl}<br>Chưa thanh toán: ${ct}</span></div></div></div></header>
    <div class="luoiban">${ds.map(veBan).join('') || '<p class="nhat ca">Khu này chưa có bàn.</p>'}</div></section>`;
}
const soBan = t => `<b class="sob${t.length > 3 ? ' dai' : ''}">${esc(t)}</b>`;
function veBan(b) {
  const ds = donCua(b.id), id = esc(b.id);
  if (!ds.length) return `<button class="trong" data-a="moBan" data-id="${id}">${soBan(b.ten)}<i>Trống</i></button>`;
  const no = chuaThu(ds), cl = ds.reduce((s, o) => s + chuaLen(o).length, 0), vao = ds.map(o => o.taoLuc).sort()[0], daThu = ds.filter(o => o.thuLuc).reduce((s, o) => s + o.daThu, 0);
  return `<article class="ban${no ? '' : ' du'}"><button class="mo" data-a="moBan" data-id="${id}" title="Đã ngồi ${daNgoi(vao)}">${soBan(b.ten)}<span class="vaoluc">Giờ vào: <em class="so">${gio(vao)}</em></span>
    <span class="nhan${cl ? ' cho1' : ''}">${cl ? 'Chưa lên món' : 'Đã lên món'}</span>${no ? `<span class="nhan no" title="${tien(no.thanhTien)}đ">Chưa thanh toán</span>` : ''}${daThu || !no ? `<span class="nhan" title="${tien(daThu)}đ">Đã thanh toán</span>` : ''}</button>
    <nav aria-label="Thao tác ${esc(chuBan(b.ten))}">${[['traBan', 've', 'v1', 'Trả bàn'], ['chuyenBan', 'doi', 'v2', 'Chuyển bàn'], ['gopBan', 'gop', 'v3', 'Gộp bàn']].map(([a, h, m, n]) => `<button class="vuong ${m}" data-a="${a}" data-id="${id}" aria-label="${n}" title="${n}">${i(h)}</button>`).join('')}</nav></article>`;
}
const veCho = ({ o, m }) => `<div class="mon"><div>${anhTron(m.sp, m.ten)}<span class="luc so">${esc(m.luc)}</span></div>
  <div><div class="hd">Hóa đơn: ${esc(o.so)}</div><div class="ten">${esc(m.ten)}</div>${phuMon(m) ? `<div class="nho nhat">${esc(phuMon(m))}</div>` : ''}<div class="sl so">${m.sl} <i>${esc(m.dvt)}</i></div>${m.bep < m.sl ? '<div class="nho" style="color:var(--do)">Chưa báo pha chế</div>' : ''}</div>
  <div><div class="taiban${o.ban.length > 4 ? ' dai' : ''}">${coBan(o.ban) ? '' : '<i>Bàn</i> '}${esc(o.ban)}</div><div class="viec"><button class="vuong v1" data-a="lenMon" data-id="${esc(o.id)}" data-m="${esc(m.id)}" aria-label="Đã lên món" title="Đã lên món">${i('ly')}</button><button class="vuong v5" data-a="inMon" data-id="${esc(o.id)}" data-m="${esc(m.id)}" aria-label="In tem dán ly" title="In tem dán ly">${i('in')}</button><button class="vuong v4" data-a="moBill" data-id="${esc(o.id)}" aria-label="Mở hóa đơn để thanh toán" title="Thanh toán">${i('bill')}</button></div></div></div>`;

N.khu = v => { S.kv = v; VE.ban(); };
H.xem = d => { S.xem = d.k; VE.ban(); };
const tenBan = id => S.dm.dsBan.find(b => b.id === id)?.ten || '';
async function thaoTac(fn, a, loiNhan) {
  const r = await lam(() => goi(fn, a));
  if (r) { nhanDon(r); if (S.trang === 'ban') giuCho(VE.ban); if (loiNhan) bao(loiNhan); }
  return r;
}
H.lenMon = d => thaoTac('lenMon', { id: d.id, monId: d.m, len: 1 });
H.traBan = async d => {
  const ds = donCua(d.id), ten = tenBan(d.id), cl = ds.reduce((s, o) => s + chuaLen(o).length, 0);
  if (chuaThu(ds)) return bao(`${chuBan(ten, 'Bàn')} chưa thanh toán nên chưa trả bàn được.`, 1);
  if (cl && !await hoi(`${chuBan(ten, 'Bàn')} còn ${cl} món chưa lên`, 'Vẫn trả bàn', '<p class="nhat">Trả bàn thì các món này sẽ không còn ở mục Chờ phục vụ.</p>')) return;
  thaoTac('traBan', { banId: d.id, chac: cl ? 1 : 0 }, `Đã trả ${chuBan(ten)}`);
};
/** Hộp chọn bàn, gom theo khu. loc(ban) quyết định bàn nào được chọn. */
function chonBan(tieuDe, loc, khiRong, them = '') {
  return new Promise(r => {
    let kq = null;
    const ds = S.dm.dsBan.filter(b => b.hoatDong && loc(b)), khu = [...new Set(ds.map(b => b.khuVuc))];
    const d = hop(tieuDe, them + (khu.map(k => `<h3 class="nho nhat">${esc(k)}</h3><div class="chonban">${ds.filter(b => b.khuVuc === k).map(b => `<button type="button" data-b="${esc(b.id)}">${esc(b.ten)}</button>`).join('')}</div>`).join('') || `<p>${khiRong}</p>`), '', { lop: 'hep' });
    d.addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) { kq = { id: b.dataset.b, form: docForm(d) }; d.close(); } });
    d.addEventListener('close', () => r(kq));
  });
}
H.chuyenBan = async d => {
  const c = await chonBan(`Chuyển ${chuBan(tenBan(d.id))} sang bàn trống`, b => !donCua(b.id).length, 'Hiện không còn bàn trống.');
  if (c) thaoTac('chuyenBan', { banId: d.id, sangId: c.id }, `Đã chuyển sang ${chuBan(tenBan(c.id))}`);
};
H.gopBan = async d => {
  const c = await chonBan(`Gộp ${chuBan(tenBan(d.id))} vào bàn đang có khách`, b => b.id !== d.id && donCua(b.id).length, 'Chưa có bàn nào khác đang có khách.');
  if (!c) return;
  const hai = chuaThu(donCua(d.id)) && chuaThu(donCua(c.id));
  if (await hoi(`Gộp ${chuBan(tenBan(d.id))} vào ${chuBan(tenBan(c.id))}?`, 'Gộp bàn', `<p>${hai ? 'Hai bàn đều chưa thanh toán nên sẽ nhập thành một hóa đơn.' : 'Có bàn đã thanh toán rồi, nên hóa đơn của mỗi bàn được giữ nguyên.'}</p>`)) thaoTac('gopBan', { banId: d.id, sangId: c.id }, `Đã gộp vào ${chuBan(tenBan(c.id))}`);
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
const TIEN_MAT = 'Tiền mặt', CHUYEN_KHOAN = 'Chuyển khoản';
const khoaDong = x => [x.sp, x.tc || '', [...(x.tp || [])].sort().join('|'), x.gc || ''].join('~');
H.moBan = d => {
  const ds = donCua(d.id), o = chuaThu(ds);
  if (ds.length && !o) return daThanhToan(ds.at(-1));
  moGoi(d.id, o);
};
H.taoDon = () => moGoi('', null);
H.moBill = d => { const o = S.don.find(x => x.id === d.id); if (!o) return; if (o.thuLuc) daThanhToan(o); else moGoi(o.banId, o); };
function daThanhToan(o) {
  hop('Hóa đơn đã được thanh toán', `<p class="nhat">Hóa đơn ${esc(o.so)}, ${esc(chuBan(o.ban))}: <b class="so">${tien(o.thanhTien)}đ</b></p>`, '<button type="button" class="nut chinh" data-dong>OK</button>', { lop: 'giua' });
}
/** Hiện cửa sổ Đặt món và khóa trang phía sau, để bàn phím và trình đọc màn hình không đi lạc ra ngoài. */
function hienGoi() { $('#goi').hidden = false; document.documentElement.classList.add('khoa'); $('#app').inert = true; }
function anGoi() { $('#goi').hidden = true; document.documentElement.classList.remove('khoa'); $('#app').inert = false; }
function boGoi() { G = null; anGoi(); $('#goi').innerHTML = ''; }
let veChoGoi = () => {};
function moGoi(banId, o) {
  if (!G) veChoGoi = nhoCho();
  G = { banId, id: o?.id, rev: o?.rev, so: o?.so, dong: [], ghiChu: o?.ghiChu || '', giam: o?.giam || 0, dua: 0, ht: TIEN_MAT, nhom: '', tim: '', sua: false };
  if (o) G.dong = monCon(o).map(m => ({ ...m }));
  const g = $('#goi'); hienGoi();
  g.innerHTML = `<div class="datmon" role="dialog" aria-modal="true" aria-label="Đặt món" tabindex="-1"><div class="dauhop"><h2 class="chu">Đặt món</h2><button class="dong1" data-a="dongGoi" aria-label="Đóng">${i('x')}</button></div>
    <div class="haiben"><div><section class="o1" id="p1"><label class="o">Chọn bàn<span id="obanGoi" style="display:block;margin-top:6px"></span></label><label class="o">Ghi chú<textarea rows="1" data-n="ghiChu" maxlength="200">${esc(G.ghiChu)}</textarea></label></section>
      <section class="o2" id="p2"><div class="daumon"><div class="mot"><h3 class="chu">2) Chọn món</h3><label class="gat"><input type="checkbox" data-n="batAnh"${nho.lay('sq_anh') === '0' ? '' : ' checked'}>Hiển thị ảnh</label><label class="o">Sắp xếp<select data-n="sapMon">${luaChon([['ban', 'Lượt bán'], ['ten', 'Tên A-Z'], ['re', 'Giá bán']], nho.lay('sq_sap') || 'ban')}</select></label></div>
        <div class="hai2"><select data-n="nhomMon" aria-label="Nhóm món">${luaChon([['', 'Tất cả'], ...dsDm('nhom')], '')}</select><input type="search" id="timmon" data-n="timMon" placeholder="Tìm món" aria-label="Tìm món"></div></div><div class="ds"></div></section></div>
      <section class="bill" id="p3" aria-label="Hóa đơn"></section></div></div>
    <nav class="nhay" aria-label="Đi tới phần">${['Chọn bàn', 'Chọn món', 'Hóa đơn'].map((x, k) => `<button data-a="nhay" data-k="${k + 1}" aria-label="${k + 1}. ${x}" title="${x}">${k + 1}</button>`).join('')}</nav><button class="nut chinh xembill" data-a="nhay" data-k="3"></button>`;
  veDsMon(); veBill(); g.scrollTop = 0; $('.datmon').focus({ preventScroll: true });
  // Trên điện thoại, thanh "Xem hóa đơn" ẩn đi khi hóa đơn đã nằm trên màn hình.
  new IntersectionObserver(([e]) => $('.xembill')?.classList.toggle('an', e.isIntersecting), { root: g, rootMargin: '0px 0px -45% 0px' }).observe($('#p3'));
  if (o && matchMedia('(max-width:991px)').matches) $('#p3').scrollIntoView();
}
function dongGoi() { boGoi(); if (S.trang === 'ban') VE.ban(); veChoGoi(); }
// preventDefault: nếu không, chính phím Esc này đóng luôn hộp hỏi "Bỏ các món chưa lưu?" vừa mở
document.addEventListener('keydown', e => { if (e.key === 'Escape' && G && !$('#goi').hidden && !$('dialog[open]')) { e.preventDefault(); H.dongGoi(); } });
H.dongGoi = async () => { if (!G.sua || await hoi('Bỏ các món chưa lưu?', 'Bỏ', '<p class="nhat">Những thay đổi chưa bấm Pha chế sẽ mất.</p>')) dongGoi(); };
N.batAnh = v => { nho.dat('sq_anh', v ? '1' : '0'); veDsMon(); };
N.nhomMon = v => { G.nhom = v; veDsMon(); };
H.nhay = d => $('#p' + d.k).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
N.timMon = v => { G.tim = v; veDsMon(); };
N.sapMon = v => { nho.dat('sq_sap', v); veDsMon(); };
function veDsMon() {
  if (!G) return;
  const sap = { ban: (a, b) => b.luotBan - a.luotBan, ten: (a, b) => a.ten.localeCompare(b.ten, 'vi'), re: (a, b) => a.giaBan - b.giaBan }[nho.lay('sq_sap') || 'ban'];
  const t = khongDau(G.tim), ds = S.dm.sanPham.filter(s => s.dangBan && (!G.nhom || s.nhom === G.nhom) && (!t || khongDau(s.ten + ' ' + s.ma).includes(t))).sort(sap);
  const dem = {}; G.dong.forEach(m => { dem[m.sp] = (dem[m.sp] || 0) + m.sl; });
  const o = $('#goi .ds'); o.classList.toggle('khonganh', nho.lay('sq_anh') === '0');
  o.innerHTML = ds.map(s => `<button class="sp" data-a="themMon" data-id="${esc(s.id)}">${anhTron(s.id, s.ten)}<span class="ten">${esc(s.ten)}</span><span class="gia so">${tien(s.giaBan)}</span>${dem[s.id] ? `<span class="dem so">x${dem[s.id]}</span>` : ''}</button>`).join('') || '<p class="nhat ca" style="padding:20px">Không có món nào khớp.</p>';
}
H.themMon = d => {
  const s = S.dm.sanPham.find(x => x.id === d.id), tc = s.tuyChon.split(', ').filter(Boolean), tp = s.topping.split(', ').filter(Boolean);
  if (!tc.length && !tp.length) return themDong({ sp: s.id, tc: '', tp: [], gc: '', sl: 1 });
  const h = hop(s.ten, `${tc.length ? `<div class="hang">${tc.map((x, k) => `<label class="tich" style="margin-right:12px"><input type="radio" name="tc" value="${esc(x)}"${k ? '' : ' checked'}>${esc(x)}</label>`).join('')}</div>` : ''}
    ${tp.length ? `<h3 class="nhat" style="margin-top:12px">Topping</h3><div style="display:grid">${tp.map(x => `<label class="tich"><input type="checkbox" name="tp" value="${esc(x)}">${esc(x)}</label>`).join('')}</div>` : ''}
    <div style="margin-top:12px">${oNhap('Ghi chú cho pha chế', 'gc', '', 'maxlength="120"')}</div>`, '<button class="nut chinh">Thêm món</button>', { lop: 'hep' });
  h.addEventListener('submit', () => { const f = docForm(h); themDong({ sp: s.id, tc: f.tc || '', tp: f.tp || [], gc: f.gc, sl: 1 }); h.close(); });
};
function themDong(x) {
  const s = S.dm.sanPham.find(k => k.id === x.sp), co = G.dong.find(m => !m.len && khoaDong(m) === khoaDong(x) && (!m.id || m.gia === s.giaBan));
  if (co) co.sl++; else G.dong.push({ ...x, ten: s.ten, dvt: s.dvt, gia: s.giaBan, bep: 0, len: 0 });
  doiBill();
}
function doiBill() { G.sua = true; giuCho(() => { veBill(); veDsMon(); }); }
H.sl = d => {
  const m = G.dong[d.k], moi = m.sl + Number(d.d);
  if (m.len && d.d > 0) return themDong({ sp: m.sp, tc: m.tc, tp: m.tp, gc: m.gc, sl: 1 });
  if (m.len && !laQl()) return bao('Món đã lên, chỉ quản lý được bớt.', 1);
  if (moi < 1) G.dong.splice(d.k, 1); else m.sl = moi;
  doiBill();
};
H.ghiChuMon = d => { const m = G.dong[d.k]; hop('Ghi chú: ' + m.ten, oNhap('Ghi chú cho pha chế', 'gc', m.gc, 'maxlength="120"'), nutLuu(), { lop: 'hep', luu: async f => { m.gc = f.gc; doiBill(); } }); };
N.ghiChu = v => { G.ghiChu = v; G.sua = true; };
N.chonBanGoi = v => { G.banId = v; };
N.giam = v => { G.giam = soTien(v); G.sua = true; tinhBill(); };
N.dua = v => { G.dua = soTien(v); tinhBill(); };
/** Chuyển khoản thì khách trả đúng số tiền, nên khóa ô Khách đưa. */
N.hthuc = (v, d, t) => { G.ht = t.value; const o = $('#dua'); o.disabled = G.ht === CHUYEN_KHOAN; if (o.disabled) { o.value = ''; G.dua = 0; } tinhBill(); };
const tongBill = () => { const tong = G.dong.reduce((s, m) => s + m.sl * m.gia, 0), giam = Math.min(G.giam, tong); return { tong, giam, can: tong - giam, sl: G.dong.reduce((s, m) => s + m.sl, 0) }; };
/** Số dòng pha chế chưa biết: món mới, món đổi số lượng và món đã báo rồi lại bỏ khỏi bill. */
const chuaBao = () => G.dong.filter(m => !m.len && m.sl !== m.bep).length + (S.don.find(o => o.id === G.id)?.mon || []).filter(m => m.bep > 0 && !m.len && !G.dong.some(x => x.id === m.id)).length;
function veBill() {
  const trong = S.dm.dsBan.filter(b => b.hoatDong && !donCua(b.id).length), cuon = $('.bill .than')?.scrollTop;
  $('#obanGoi').innerHTML = G.id ? `<select disabled>${luaChon([[G.banId, tenBan(G.banId)]], G.banId)}</select>` : `<select id="banGoi" data-n="chonBanGoi">${luaChon([['', ''], ...trong.map(b => [b.id, `${b.ten} (${b.khuVuc})`])], G.banId)}</select>`;
  $('.bill').innerHTML = `<header><h3 class="chu">3) Hóa đơn ${esc(G.so || '')}</h3>${G.id ? `<button class="vuong v3" data-a="huyBill" aria-label="Hủy bill" title="Hủy bill">${i('rac')}</button>` : ''}</header>
    <div class="than">${G.dong.map((m, k) => `<div class="dong"><div><div class="ten">${esc(m.ten)}${m.dvt ? ' x ' + esc(m.dvt) : ''}</div><div class="dg so">Đơn giá: ${tien(m.gia)}</div>${phuMon(m) ? `<div class="nho">${esc(phuMon(m))}</div>` : ''}
      ${m.len ? '<span class="nhan">Đã lên món</span>' : `<button class="lien" data-a="ghiChuMon" data-k="${k}">${m.gc ? 'Sửa ghi chú' : 'Thêm ghi chú'}</button>`}
      <div class="dem3"><button data-a="sl" data-k="${k}" data-d="-1" aria-label="Bớt ${esc(m.ten)}">-</button><b class="so">${m.sl}</b><button data-a="sl" data-k="${k}" data-d="1" aria-label="Thêm ${esc(m.ten)}">+</button></div></div>
      <div class="ben">${m.id ? `<button class="vuong v2" data-a="chuyenMon" data-k="${k}" aria-label="Chuyển món sang bàn khác" title="Chuyển món sang bàn khác">${i('sang')}</button>` : ''}<button class="vuong v5" data-a="inDong" data-k="${k}" aria-label="In tem dán ly món này" title="In tem dán ly">${i('in')}</button><span class="so">${tien(m.gia * m.sl)}</span></div></div>`).join('') || '<p class="rong">Chưa chọn món nào.</p>'}</div>
    <div class="tongket"><div class="tong"><span>Tổng cộng</span><span class="so" id="tTong"></span></div>
      <label class="tong">Giảm giá<input class="tien" data-n="giam" inputmode="numeric" value="${G.giam ? tien(G.giam) : ''}" placeholder="0"></label>
      <div class="tong lon"><span>Thành tiền</span><span class="so" id="tCan"></span></div>
      <label class="tong">Khách đưa<input class="tien" id="dua" data-n="dua" inputmode="numeric" value="${G.dua ? tien(G.dua) : ''}" placeholder="0"${G.ht === CHUYEN_KHOAN ? ' disabled' : ''}></label>
      <div class="tong" role="radiogroup" aria-label="Hình thức thanh toán"><span>Hình thức</span><span class="hthuc">${[TIEN_MAT, CHUYEN_KHOAN].map(x => `<label><input type="radio" name="hthuc" data-n="hthuc" value="${x}"${x === G.ht ? ' checked' : ''}><span>${x}</span></label>`).join('')}</span></div>
      <div class="tong thoi"><span id="tChu"></span><span class="so" id="tThoi"></span></div></div>
    <footer><button class="nut chinh" data-a="phaChe">${i('in')}<span id="tBep"></span></button><button class="nut chinh" data-a="inBill">${i('in')}In bill</button></footer>`;
  if (cuon) $('.bill .than').scrollTop = cuon;
  tinhBill();
}
function tinhBill() {
  const t = tongBill(), cb = chuaBao(), thieu = G.dua > 0 && G.dua < t.can;
  $('#tTong').textContent = tien(t.tong); $('#tCan').textContent = tien(t.can);
  $('#tChu').textContent = thieu ? 'Còn thiếu' : 'Tiền thối lại'; $('#tThoi').textContent = G.dua ? tien(Math.abs(G.dua - t.can)) : '0'; $('.thoi').classList.toggle('thieu', thieu);
  $('#tBep').textContent = cb ? `Pha chế (${cb})` : 'Pha chế'; $('[data-a=inBill]').setAttribute('aria-disabled', cb > 0);
  $('.xembill').innerHTML = `<span>${t.sl} món</span><span class="so">${tien(t.can)}</span><span>Xem hóa đơn</span>`;
}
/** Lưu bill lên máy chủ. them = { baoBep, thu }. Trả về { don, phieu } hoặc undefined nếu chưa lưu được. */
async function luuBill(them = {}) {
  if (!G.banId) { $('#p1').scrollIntoView(); $('#banGoi')?.focus({ preventScroll: true }); return void bao('Bạn chọn bàn trước nhé.', 1); }
  if (!G.dong.length) return void bao(G.id ? 'Bill chưa có món nào. Muốn bỏ hẳn, bạn bấm hình thùng rác.' : 'Bạn chọn ít nhất một món.', 1);
  const r = await lam(() => goi('luuDon', { id: G.id, rev: G.rev, banId: G.banId, ghiChu: G.ghiChu, giam: tongBill().giam, ...them,
    mon: G.dong.map(m => m.id ? { id: m.id, sl: m.sl, gc: m.gc } : { sp: m.sp, tc: m.tc, tp: m.tp, gc: m.gc, sl: m.sl }) }));
  if (!r) return;
  nhanDon(r.ban);
  Object.assign(G, { id: r.don.id, rev: r.don.rev, so: r.don.so, giam: r.don.giam, dong: monCon(r.don).map(m => ({ ...m })), sua: false });
  giuCho(() => { veBill(); veDsMon(); });
  return r;
}
H.phaChe = async () => {
  const r = await luuBill({ baoBep: 1 });
  if (!r) return;
  if (!r.phieu.length) return bao('Các món này đã báo pha chế rồi.');
  bao('Đã báo pha chế'); inGiay(giayBep(r.don, r.phieu));
};
/** In bill là thu tiền luôn: ghi đã thanh toán, in, rồi đóng cửa sổ. Không nhập tiền khách đưa thì máy chủ tính là đưa đủ. */
H.inBill = async () => {
  const t = tongBill();
  if (!G.banId || !G.dong.length) return void luuBill();
  if (chuaBao()) return bao('Bạn bấm Pha chế trước nhé.', 1, 'Còn món chưa báo pha chế nên chưa in bill được.');
  if (G.dua && G.dua < t.can) return bao('Khách đưa chưa đủ tiền.', 1, `Còn thiếu ${tien(t.can - G.dua)}đ.`);
  const r = await luuBill({ thu: { khachDua: G.dua, hinhThuc: G.ht } });
  if (!r) return;
  dongGoi(); bao(`Đã thanh toán ${tien(r.don.thanhTien)}đ`, 0, r.don.hinhThuc === CHUYEN_KHOAN ? CHUYEN_KHOAN : r.don.tienThoi ? `Tiền thối lại: ${tien(r.don.tienThoi)}đ` : ''); inGiay(giayBill(r.don));
};
H.huyBill = async () => { if (await hoi(`Hủy HĐ ${G.so}?`, 'Hủy bill', '<p class="nhat">Toàn bộ món trong bill bị bỏ và bàn trở về trống.</p>') && await thaoTac('huyDon', { id: G.id, rev: G.rev }, 'Đã hủy bill')) dongGoi(); };
H.chuyenMon = async d => {
  const id = G.dong[d.k].id;
  if (G.sua && !await luuBill()) return;
  const m = G.dong.find(x => x.id === id); if (!m) return;
  const c = await chonBan(`Chuyển ${m.ten} sang bàn khác`, b => b.id !== G.banId && chuaThu(donCua(b.id)), 'Chỉ chuyển được sang bàn đang có khách và chưa thanh toán. Hiện chưa có bàn nào như vậy.',
    m.sl > 1 ? `<div style="max-width:160px;margin-bottom:14px">${oChon('Số lượng chuyển', 'sl', Array.from({ length: m.sl }, (_, k) => m.sl - k), m.sl)}</div>` : '');
  if (!c) return;
  const idBill = G.id, r = await thaoTac('chuyenMon', { id: G.id, rev: G.rev, monId: m.id, sangId: c.id, sl: Number(c.form.sl || 1) }, `Đã chuyển sang ${chuBan(tenBan(c.id))}`);
  if (!r) return;
  const o = S.don.find(x => x.id === idBill);
  if (o) moGoi(o.banId, o); else dongGoi();
};
H.inDong = d => inTem({ so: G.so, ban: tenBan(G.banId) }, G.dong[d.k]);
H.inMon = d => { const o = S.don.find(x => x.id === d.id), m = o?.mon.find(x => x.id === d.m); if (m) inTem(o, m); };

// ---------- in ----------
let hangIn = Promise.resolve();
/** In lần lượt: lệnh in sau đợi lệnh trước xong, để hai tờ bấm liền nhau không ghi đè lên nhau. lay() trả về nội dung cần in. */
const inRa = lay => { hangIn = hangIn.then(async () => { $('#in').innerHTML = await lay(); await new Promise(r => setTimeout(r, 60)); window.print(); }).catch(e => console.error(e)); };
/** In một tờ giấy cuộn: trang dài đúng bằng nội dung, để tờ dài không bị ngắt giữa chừng và máy in cắt ngay cuối tờ. */
const inGiay = to => inRa(async () => {
  const nho = S.dm.cauHinh.khoGiay === '58', rong = nho ? 58 : 80, thu = document.createElement('div');
  [$('#in'), thu].forEach(x => x.style.setProperty('--kho', nho ? '48mm' : '72mm'));
  thu.className = 'thutem'; thu.innerHTML = to; document.body.append(thu);
  // đợi phông chữ và logo rồi mới đo, nhưng mạng chậm thì cũng chỉ đợi 3 giây
  const phong = $('.tobill', thu) ? ['400 12px Inter', '700 12px Inter', '700 12px "Barlow Condensed"', 'italic 400 14px Lora'] : [];
  await Promise.race([Promise.all([...phong.map(p => document.fonts.load(p, thu.textContent)), ...$$('img', thu).map(x => x.decode())]).catch(() => {}), new Promise(r => setTimeout(r, 3000))]);
  const cao = $('.to', thu).getBoundingClientRect().height * 25.4 / 96; thu.remove();
  // trang không bao giờ thấp hơn bề rộng, nếu không máy in tưởng là giấy nằm ngang và xoay chữ
  return `<style>@page { size: ${rong}mm ${Math.max(rong + 1, Math.ceil(cao) + 2)}mm; margin: 0; }</style>${to}`;
});
// Tem dán ly: mỗi ly một tem, khổ tem lấy ở trang Cấu hình chung.
const khoTem = () => [Number(S.dm.cauHinh.temRong) || 50, Number(S.dm.cauHinh.temCao) || 30];
function inTem(o, m, [rong, cao] = khoTem()) {
  const sl = Math.max(1, m.sl), phu = [m.tc, ...(m.tp || [])].filter(Boolean).join(', ');
  const tem = (k, co) => `<div class="tem" style="width:${rong}mm;height:${cao - .2}mm;font-size:${co}mm"><div class="dau"><b>${o.ban ? esc(chuBan(o.ban, 'Bàn')) : ''}</b><b>${sl > 1 ? k + '/' + sl : ''}</b></div>
    <div class="giua1"><div><b class="ten">${esc(m.ten)}</b>${phu ? `<div>${esc(phu)}</div>` : ''}${m.gc ? `<div><i>Ghi chú: ${esc(m.gc)}</i></div>` : ''}</div></div><div class="cuoi"><span>${o.so ? 'HĐ: ' + esc(o.so) : ''}</span><span>${esc(m.luc || ngayGio().slice(-8, -3))}</span></div></div>`;
  // thu nhỏ chữ dần tới khi mọi thứ nằm gọn trong tem
  const thu = document.createElement('div'); thu.className = 'thutem'; document.body.append(thu);
  let co = Math.min(cao * .15, rong * .09, 6);
  for (; co > 1.5; co -= .1) { thu.innerHTML = tem(sl, co.toFixed(1)); const g = $('.giua1', thu); if (g.scrollHeight <= g.clientHeight && g.scrollWidth <= g.clientWidth) break; }
  thu.remove();
  const ds = Array.from({ length: sl }, (_, k) => tem(k + 1, co.toFixed(1))).join('');
  inRa(() => `<style>@page { size: ${rong}mm ${cao}mm; margin: 0; }</style>${ds}`);
}
const ngayGio = s => { const d = s ? new Date(s.replace(' ', 'T') + '+07:00') : new Date(), p = o => d.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hourCycle: 'h23', ...o }); return p({ day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' + p({ hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
const dauGiay = ten => { const c = S.dm.cauHinh; return `<div class="dq"><img src="${LOGO_IN}" alt=""><div>${esc(c.diaChi)}${c.dienThoai ? `<br>SĐT: ${esc(c.dienThoai)}` : ''}</div></div><h2>${ten}</h2>`; };
const cuoiGiay = () => { const c = S.dm.cauHinh; return `<div class="cam"><i>${esc(c.loiCam)}</i>${c.wifi ? `<br><b><i>Pass wifi: ${esc(c.wifi)}</i></b>` : ''}</div>`; };
/** Phiếu pha chế: tùy chọn (Đá, Nóng...) viết liền sau tên món, topping và ghi chú xuống dòng dưới. */
const tenIn = m => esc(m.ten + (m.tc ? ' ' + m.tc : ''));
const giayBep = (o, mon) => `<div class="to">${dauGiay('PHA CHẾ')}<div class="phai"><i>${ngayGio()}</i></div><div class="l bb"><b>BÀN: ${esc(o.ban)}</b><b>${o.so ? 'HĐ: ' + esc(o.so) : ''}</b></div>
  ${mon.map(m => `<div class="l ke1"><span>${m.sl < 0 ? '<b>HỦY</b> ' : ''}${tenIn(m)}${(m.tp || []).length ? `<br>+ ${esc(m.tp.join(', '))}` : ''}${m.gc ? `<br><i>Ghi chú: ${esc(m.gc)}</i>` : ''}</span><b>SL: ${Math.abs(m.sl)}</b></div>`).join('')}${o.ghiChu ? `<div>Ghi chú: ${esc(o.ghiChu)}</div>` : ''}${cuoiGiay()}</div>`;
/** Bill theo mẫu của quán. Có tài khoản nhận chuyển khoản trong Cấu hình chung thì in thêm mã QR đúng số tiền. */
function giayBill(o) {
  const c = S.dm.cauHinh, [ngay, luc] = ngayGio(o.thuLuc).split(' '), l = (a, b, lop = '') => `<div class="l ${lop}"><span>${a}</span><b>${b}</b></div>`;
  return `<div class="to tobill"><div class="khung"><svg class="rang" viewBox="0 0 249 6" aria-hidden="true"><line x1="3" y1="3" x2="246.5" y2="3"/></svg>
    <div class="quan"><img src="${LOGO_BILL}" alt=""><div><b>${esc(c.diaChi)}</b>${c.dienThoai ? `<div>ĐT&ensp;${esc(c.dienThoai)}</div>` : ''}</div></div>
    <div class="muc1 dauto"><div class="l"><h2>HÓA ĐƠN</h2><b class="sban">${esc(chuBan(o.ban, 'Bàn').toUpperCase())}</b></div><div class="l"><b>${ngay.split('/').map(Number).join('/')}</b><b>${luc.slice(0, 5)}</b></div><div class="nhe">Số HĐ: ${esc(o.so)}</div></div>
    <div class="muc1 l cotbill"><span>MÓN / SỐ LƯỢNG</span><span>THÀNH TIỀN</span></div>
    ${monCon(o).map(m => { const phu = [m.tc, ...m.tp].filter(Boolean).join(', '); return `<div class="muc1 mot1"><div class="l"><b>${esc(m.ten)}</b><b>${tien(m.sl * m.gia)}</b></div><div class="nhe">${m.sl}${m.dvt ? ' ' + esc(m.dvt.toLowerCase()) : ''}&ensp;×&ensp;${tien(m.gia)}đ</div>${phu ? `<div class="nhe">${esc(phu)}</div>` : ''}</div>`; }).join('')}
    <div class="muc1 so1">${l('Tổng cộng', tien(o.tong))}${l('Giảm giá', tien(o.giam))}</div>
    <div class="muc1 l can"><span>THÀNH TIỀN</span><b>${tien(o.thanhTien)}đ</b></div>
    ${o.thuLuc ? `<div class="muc1 so1">${l('Hình thức thanh toán', esc(o.hinhThuc || TIEN_MAT))}${l('Tiền thanh toán', tien(o.khachDua))}${l('Tiền thối lại', tien(o.tienThoi))}</div>` : ''}
    ${coTk(c) && o.thanhTien ? `<div class="muc1 quet"><div class="cotbill">QUÉT MÃ ĐỂ THANH TOÁN</div>${hinhQr(noiDungQr(c, o.thanhTien, chuNganHang(o.so + ' ' + c.tenQuan, 25)))}<b>${tien(o.thanhTien)}đ · STK ${esc(c.soTk)}</b><div class="nhe">${esc(c.tenTk)}</div></div>` : ''}
    <div class="muc1 camon">${c.loiCam ? `<i>${esc(c.loiCam)}</i>` : ''}${c.wifi ? `<b>Pass Wifi: ${esc(c.wifi)}</b>` : ''}</div></div></div>`;
}
