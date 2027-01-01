'use strict';
// ---------- tiện ích ----------
const $ = (s, g = document) => g.querySelector(s), $$ = (s, g = document) => [...g.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const tien = n => Math.round(n || 0).toLocaleString('vi-VN');
const soTien = s => Number(String(s ?? '').replace(/\D/g, '')) || 0;
const ngayVn = s => s ? s.slice(0, 10).split('-').reverse().join('/') : '';
const gio = s => (s || '').slice(11, 16);
/** "bàn 3", nhưng bàn đã đặt tên sẵn là "Bàn ngoài hiên" thì giữ nguyên, không thành "bàn Bàn ngoài hiên". */
const coBan = ten => /^bàn /i.test(String(ten).normalize('NFC')), chuBan = (ten, dau = 'bàn') => coBan(ten) ? ten : dau + ' ' + ten;
const khongDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const congNgay = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const nho = { lay(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, dat(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* trình duyệt chặn lưu: bỏ qua */ } } };

const HINH = {
  ban: 'M4 9h16M6 9l-1 11M18 9l1 11M9 9V5h6v4', bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', bieu: 'M4 20V10M10 20V4M16 20v-8M21 20H3',
  nguoi: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-4 3.5-7 8-7s8 3 8 7', ly: 'M6 7h12l-1.5 14h-9zM5 7h14M13 7l2-5', luoi: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  chinh: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0M6 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0', ve: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9', doi: 'M4 9h14l-4-4M20 15H6l4 4', gop: 'M5 4v4c0 4 7 4 7 8v4M19 4v4c0 4-7 4-7 8',
  in: 'M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z', tienhinh: 'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6', x: 'M6 6l12 12M18 6L6 18', lui: 'M14 5l-7 7 7 7', them: 'M12 5v14M5 12h14', but: 'M4 20l1-5L16 4l4 4L9 19z', rac: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  taive: 'M12 4v11M7 10l5 5 5-5M5 20h14', khoa: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 14.500v2', nhan: 'M4 5h8l8 8-7 7-9-9zM8.500 9.500h.01', lua: 'M12 3c1 4 5 5.500 5 10.500a5 5 0 0 1-10 0c0-2 1-3.500 2-4.500.5 1.500 1 2 1.500 2 1-2 1.500-4 1.500-8',
  xong: 'M5 12.500l4.500 4.500L19 7.500', sang: 'M4 12h13M13 7l5 5-5 5M21 4v16', anh: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', chuong: 'M6 17h12l-1.5-3V10a4.5 4.5 0 0 0-9 0v4zM10 20h4', loc: 'M4 5h16l-6 8v6l-4-2v-4z', lich: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4', thung: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8', moi: 'M5 12a7 7 0 1 0 2-5M7 3v4h4', gach: 'M4 7h16M4 12h16M4 17h16', luu: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6', dongho: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16M12 8v4l3 2', tim: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13M20 20l-5-5'
};
const LOGO = '__HINH:logo.png__', LOGO_IN = '__HINH:logo-in.png__', LOGO_BILL = '__HINH:logo-bill.png__';
document.documentElement.style.setProperty('--chulogo', `url(${LOGO_IN})`);
const i = t => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${HINH[t]}"/></svg>`;
/** Hình ly nước vẽ sẵn cho món chưa có ảnh, màu suy ra từ tên món. */
function lyNuoc(ten) {
  let h = 0; for (const c of ten) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [a, b] = [['#7a4a2b', '#5c341c'], ['#d98a3a', '#b96d22'], ['#8fb04f', '#6f9136'], ['#d8617a', '#b9455f'], ['#e7b83c', '#c89720'], ['#6b5a8c', '#524371']][h % 6];
  return `<svg viewBox="0 0 80 90" aria-hidden="true"><path d="M50 4l6 2-9 30h-6z" fill="#ffcb32"/><path d="M16 22h48l-6 60q-1 4-5 4H27q-4 0-5-4z" fill="#fff"/><path d="M18.500 36h43l-4.600 45q-.5 2-3 2H27q-2.500 0-3-2z" fill="${a}"/><path d="M46 36h15.500l-4.600 45q-.5 2-3 2H42z" fill="${b}"/><path d="M26 42h12v12H26zM42 48h11v11H42z" fill="#fff" opacity=".4"/><path d="M14 18h52v6H14z" fill="#0b3147"/></svg>`;
}

const anhTron = (id, ten) => `<span class="anhtron">${S.anh[id] ? `<img src="${esc(S.anh[id])}" alt="">` : lyNuoc(ten)}</span>`;

// ---------- gọi máy chủ ----------
const S = { token: nho.lay('sq_token') || '', toi: null, dm: null, don: [], bv: '', cv: '', homNay: '', anh: {}, trang: 'ban', kv: '', xem: 'xemban', daThay: null };
let dangLuu = 0;
function goi(fn, args) {
  return new Promise((xong, hong) => {
    const nhan = s => {
      let r; try { r = JSON.parse(s); } catch (e) { return hong(new Error('Máy chủ trả lời không đọc được, bạn thử lại nhé.')); }
      baoMang(1);
      if (r.ok) return xong(r.data);
      const e = new Error(r.error); e.code = r.code;
      if (r.code === 'DANG_NHAP') { S.token = ''; nho.dat('sq_token', null); veDangNhap(r.error); }
      hong(e);
    };
    google.script.run.withSuccessHandler(nhan).withFailureHandler(() => { baoMang(0); hong(new Error('Mất kết nối, bạn kiểm tra mạng rồi thử lại.')); }).api(JSON.stringify({ fn, args, token: S.token }));
  });
}
/** Dải báo mất mạng trên cùng màn hình: số bàn, số món đang xem có thể đã cũ. Một lần rớt thoáng qua thì chưa báo. */
let hutMang = 0, mangLuc = '';
function baoMang(duoc) {
  if (duoc) { hutMang = 0; mangLuc = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } else hutMang++;
  const mat = S.toi && (hutMang > 1 || (hutMang && !navigator.onLine)), o = $('#mang');
  if (o.hidden === !mat) return;
  o.hidden = !mat; o.textContent = mat ? `Mất kết nối. Số liệu lúc ${mangLuc}, đang thử lại…` : '';
  document.documentElement.classList.toggle('matmang', !!mat);
}
/** Khung thay cho chữ "Đang tải…" khi tải hỏng. viec = tên hành động trong H để thử lại. */
const theLoi = (e, viec) => `<div class="cho loitai" role="alert"><p>${esc(e.message)}</p><button type="button" class="nut chinh" data-a="${viec}">${i('moi')}Thử lại</button></div>`;
/** Chạy một việc có ghi dữ liệu: chặn bấm đúp, hiện thanh chờ và báo lỗi. Trả về undefined nếu hỏng. */
async function lam(viec) {
  if (dangLuu) return;
  dangLuu = 1; $('#ban').hidden = false; document.documentElement.classList.add('dangluu');
  try { return await viec(); } catch (e) { bao(e.message, 1); if (e.code === 'CU') dongBo(1); } finally { dangLuu = 0; $('#ban').hidden = true; document.documentElement.classList.remove('dangluu'); }
}
/** Thông báo dạng popup giữa màn hình, nằm yên tới khi có người bấm OK. hong: lỗi hoặc nhắc nhở. phu: câu giải thích thêm. */
function bao(s, hong, phu = '') {
  if ($$('dialog.tin[open]').some(d => d.dataset.tin === s)) return;
  const d = hop(s, phu && `<p class="nhat">${esc(phu)}</p>`, '<button type="button" class="nut chinh" data-dong>OK</button>', { lop: 'giua', dau: hong ? '!' : i('xong'), giu: true });
  d.classList.add('tin'); if (hong) d.classList.add('hong'); d.dataset.tin = s; d.setAttribute('role', 'alertdialog');
}

// ---------- con trỏ bàn phím ----------
/** Ghi nhớ nút đang đứng theo tên và dữ liệu của nó, để tìm lại được sau khi màn hình vẽ mới. */
function nhoCho() {
  const e = document.activeElement; if (!e || e === document.body) return () => {};
  const d = Object.entries(e.dataset).filter(([k]) => k !== 'ngay').map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join(''), chon = e.id ? '#' + CSS.escape(e.id) : d && e.tagName + d;
  return () => { if (!e.isConnected && chon && (!document.activeElement || document.activeElement === document.body)) $$(chon).find(x => x.offsetParent)?.focus({ preventScroll: true }); };
}
/** Vẽ lại một phần màn hình mà con trỏ vẫn ở đúng nút cũ. */
function giuCho(ve) { const ve2 = nhoCho(), r = ve(); ve2(); return r; }

// ---------- hộp thoại ----------
function hop(tieuDe, ruot, nut = '', { lop = '', luu, dau = 'i', giu = false } = {}) {
  const d = document.createElement('dialog'), giua = lop === 'giua', veCho = nhoCho(); d.className = lop; d.setAttribute('aria-label', tieuDe);
  let tuNen = false, daNhap = false;
  d.innerHTML = `<form novalidate>${giua ? '' : `<div class="dauhop"><h2>${esc(tieuDe)}</h2><button type="button" class="dong1" data-dong aria-label="Đóng">${i('x')}</button></div>`}<div class="ruot">${giua ? `<div class="vong" aria-hidden="true">${dau}</div><h2>${esc(tieuDe)}</h2>` : ''}${ruot}</div>${nut ? `<footer>${nut}</footer>` : ''}</form>`;
  document.body.append(d);
  // Bấm ra nền thì đóng, trừ khi đang nhập dở hoặc chỉ là bôi đen chữ rồi kéo lố ra ngoài.
  d.addEventListener('pointerdown', e => { tuNen = e.target === d; });
  d.addEventListener('input', () => { daNhap = true; });
  d.addEventListener('click', e => { if (e.target.closest('[data-dong]') || (e.target === d && tuNen && !daNhap && !giu)) d.close(); });
  d.addEventListener('close', () => {
    d.remove();
    // lưu xong, hộp nhập đóng lại trong lúc popup "Đã lưu" đang hiện: đợi bấm OK rồi mới trả con trỏ về nút cũ
    const tin = $$('dialog.tin[open]').at(-1); if (tin) tin.veSau = veCho; else veCho();
    d.veSau?.();
  });
  if (luu) d.addEventListener('submit', async () => { if (await lam(async () => { await luu(docForm(d), d); return 1; })) d.close(); });
  d.showModal();
  return d;
}
const hoi = (cau, dongY = 'Có', phu = '') => new Promise(r => {
  let kq = false;
  const d = hop(cau, phu, `<button type="button" class="nut chinh" data-co>${esc(dongY)}</button><button type="button" class="nut do" data-dong>Không</button>`, { lop: 'giua', dau: '?' });
  $('[data-co]', d).onclick = () => { kq = true; d.close(); };
  d.addEventListener('close', () => r(kq));
});
/** Đọc mọi ô có name. Ô tiền trả về số, nhóm ô tích cùng tên trả về mảng. */
function docForm(g) {
  const r = {};
  $$('[name]', g).forEach(e => {
    if (e.type === 'checkbox' && e.hasAttribute('value')) { r[e.name] = r[e.name] || []; if (e.checked) r[e.name].push(e.value); }
    else if (e.type === 'checkbox') r[e.name] = e.checked;
    else if (e.type === 'radio') { if (e.checked) r[e.name] = e.value; }
    else r[e.name] = e.classList.contains('tien') ? soTien(e.value) : e.value.trim();
  });
  return r;
}
const oNhap = (nhan, name, v = '', them = '') => `<label class="o">${nhan}<input name="${name}" value="${esc(v)}"${them.includes('"date"') ? ` data-ngay="${ngayVn(v)}"` : ''} ${them}></label>`;
const oTien = (nhan, name, v) => `<label class="o">${nhan}<input class="tien" name="${name}" inputmode="numeric" value="${v ? tien(v) : ''}" placeholder="0"></label>`;
const oChon = (nhan, name, ds, v) => `<label class="o">${nhan}<select name="${name}">${luaChon(ds, v)}</select></label>`;
const luaChon = (ds, v) => ds.map(x => { const [k, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`; }).join('');
const nutLuu = (them = '') => `<button class="nut chinh">Lưu</button>${them}`;

// ---------- sự kiện: data-a = tên hành động trong H, data-n = việc khi gõ/chọn ----------
const H = {}, N = {};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) giuCho(() => { H[b.dataset.a](b.dataset, b, e); }); });
document.addEventListener('submit', e => e.preventDefault());
document.addEventListener('input', e => {
  if (e.target.type === 'date') e.target.dataset.ngay = ngayVn(e.target.value);
  const t = e.target;
  if (t.classList.contains('tien')) {
    // thêm dấu chấm ngăn nghìn mà con trỏ vẫn đứng sau đúng chữ số vừa gõ
    const sau = t.value.slice(t.selectionStart).replace(/\D/g, '').length, v = soTien(t.value); t.value = v ? tien(v) : '';
    let p = t.value.length; for (let n = sau; n > 0 && p > 0;) if (/\d/.test(t.value[--p])) n--;
    if (t === document.activeElement) t.setSelectionRange(p, p);
  }
  if (t.dataset.n) giuCho(() => { N[t.dataset.n](t.type === 'checkbox' ? t.checked : t.value, t.dataset, t); });
});
document.addEventListener('focusin', e => { if (e.target.classList.contains('tien')) e.target.select(); });

// ---------- đăng nhập ----------
function veDangNhap(loi = '') {
  $$('dialog[open]').forEach(d => d.close()); anGoi(); S.toi = null; baoMang(1);
  $('#app').innerHTML = `<div class="vao" role="main"><form id="fvao"><div class="hang" style="flex-wrap:nowrap;gap:16px"><img src="${LOGO}" alt="Ngoại Ô café" width="84" height="84"><div><h1>Sổ Quầy</h1><p class="nhat">Đăng nhập để mở quầy</p></div></div>
    ${oNhap('Tên đăng nhập', 'tenDN', '', 'autocomplete="username" autocapitalize="none" id="tenDN"')}
    <label class="o">Mật khẩu<input name="matKhau" type="password" autocomplete="current-password" id="matKhau"></label>
    <button class="nut chinh">Đăng nhập</button></form></div>`;
  $('#fvao').addEventListener('submit', async () => {
    const n = $('#fvao button'); n.disabled = true;
    try { S.token = (await goi('dangNhap', docForm($('#fvao')))).token; nho.dat('sq_token', S.token); await khoiDong(); }
    catch (e) { n.disabled = false; $('#matKhau').focus(); bao(e.message, 1); }
  });
  if (loi) bao(loi, 1);
}
async function khoiDong() {
  const d = await goi('khoiDong');
  S.toi = d.toi; S.homNay = d.homNay; S.trang = 'ban'; S.daThay = null;
  nhanDm(d.dm); nhanDon(d.ban); veKhung();
  goi('anhMon').then(a => { S.anh = a; if (G) veDsMon(); }).catch(() => {});
  // phiên hết hạn giữa lúc gọi món: đăng nhập lại xong thì mở lại đúng bill còn dở
  if (G && G.sua) hienGoi(); else boGoi();
}
/** Mở app khi đã đăng nhập từ trước. Mất mạng thì cho thử lại, không bắt đăng nhập lại. */
async function moApp() {
  $('#app').innerHTML = '<div class="cho">Đang mở Sổ Quầy…</div>';
  try { await khoiDong(); } catch (e) { if (e.code !== 'DANG_NHAP') $('#app').innerHTML = theLoi(e, 'moApp'); }
}
H.moApp = moApp;
function nhanDm(dm) { S.dm = dm; S.cv = dm.cv; }
function nhanDon(b) { S.bv = b.bv; S.don = b.don; baoChuong(); }
const laQl = () => S.toi.vaiTro === 'quanly';
const dsDm = loai => S.dm.danhMuc.filter(d => d.loai === loai).map(d => d.ten);

// ---------- khung app ----------
const MENU = [['ban', 'Trang chủ'], ['Quản lý nhân viên', [['nhanvien', 'Danh sách nhân viên']]], ['Dữ liệu nguồn', [['sanpham', 'Sản phẩm'], ['dsban', 'Danh sách bàn'], ['cauhinh', 'Cấu hình chung'], ['mayin', 'Máy in']]], ['Báo cáo', [['baocao', 'Báo cáo chung'], ['hoadon', 'Danh sách hóa đơn chi tiết']]]];
const VE = {};
function veKhung() {
  const nut = ([k, t]) => `<button data-a="trang" data-k="${k}"${k === S.trang ? ' aria-current="page"' : ''}>${t}</button>`;
  $('#app').innerHTML = `<header class="dinh${laQl() ? '' : ' nv'}"><button class="logo" data-a="trang" data-k="ban" aria-label="Trang chủ"><img src="${LOGO}" alt="" width="46" height="46"></button>
    <nav class="ngang" aria-label="Menu chính">${(laQl() ? MENU : MENU.slice(0, 1)).map(m => Array.isArray(m[1]) ? `<div class="nhom${m[1].some(x => x[0] === S.trang) ? ' dang' : ''}"><button class="cap" data-a="menu" aria-expanded="false">${m[0]}</button><div class="tha">${m[1].map(nut).join('')}</div></div>` : nut(m)).join('')}</nav>
    <button class="avt" data-a="toi" aria-label="Tài khoản: ${esc(S.toi.ten)}" title="${esc(S.toi.ten)}">${esc([...S.toi.ten.trim().split(/\s+/).at(-1)][0] || '?')}</button>${laQl() ? `<button class="bagac" data-a="bagac" aria-label="Mở menu">${i('gach')}</button>` : ''}</header><main></main>`;
  VE[S.trang]();
}
H.trang = d => { S.trang = d.k; veKhung(); scrollTo(0, 0); if (d.k === 'mayin') taiMi(1); };
const dongMenu = () => $$('.nhom.mo').forEach(g => { g.classList.remove('mo'); $('[aria-expanded]', g)?.setAttribute('aria-expanded', 'false'); });
H.menu = (d, b) => { const g = b.parentElement, mo = g.classList.contains('mo'); dongMenu(); if (!mo) { g.classList.add('mo'); b.setAttribute('aria-expanded', 'true'); } };
document.addEventListener('click', e => { if (!e.target.closest('[data-a=menu]')) dongMenu(); });
H.bagac = () => $('.dinh').classList.toggle('mo');
H.toi = () => {
  const d = hop(S.toi.ten, `<p class="nhat">${esc(S.toi.tenDN)}, ${laQl() ? 'quản lý' : 'nhân viên'}</p><div class="luoi2" style="margin-top:16px">
    <label class="o ca">Mật khẩu hiện tại<input type="password" name="cu" autocomplete="current-password"></label>
    <label class="o">Mật khẩu mới<input type="password" name="moi" autocomplete="new-password"></label><label class="o">Nhập lại mật khẩu mới<input type="password" name="lai" autocomplete="new-password"></label></div>`,
    '<button class="nut chinh">Đổi mật khẩu</button><button type="button" class="nut xoa" data-ra>Đăng xuất</button>',
    { luu: async f => { if (f.moi !== f.lai) throw new Error('Hai lần nhập mật khẩu mới chưa khớp.'); S.token = (await goi('doiMatKhau', f)).token; nho.dat('sq_token', S.token); bao('Đã đổi mật khẩu'); } });
  $('[data-ra]', d).onclick = () => { S.token = ''; nho.dat('sq_token', null); veDangNhap(); };
};

// ---------- đồng bộ giữa các máy ----------
async function dongBo(ep) {
  if (!S.toi || (!ep && (dangLuu || document.hidden))) return;
  try {
    const bvTruoc = S.bv, d = await goi('dongBo', { bv: ep ? '' : S.bv, cv: S.cv });
    if (!ep && (dangLuu || S.bv !== bvTruoc)) return; // vừa có thao tác mới hơn trên máy này
    S.homNay = d.homNay;
    if (d.ban) nhanDon(d.ban);
    if (d.dmMoi) { const k = await goi('khoiDong'); S.toi = k.toi; nhanDm(k.dm); goi('anhMon').then(a => { S.anh = a; }).catch(() => {}); }
    if (S.trang === 'ban' && (d.ban || d.dmMoi)) giuCho(VE.ban);
  } catch (e) { /* mất mạng tạm thời: lần sau thử lại */ }
}
setInterval(dongBo, 8000);
document.addEventListener('visibilitychange', () => dongBo());
addEventListener('online', () => dongBo()); addEventListener('offline', () => { if (S.toi) baoMang(0); });

// ---------- bảng có "Hiển thị n mục", ô tìm kiếm và số trang ----------
// BANG[khóa] = { tt: { p, moi, tim }, ve() }; ve chỉ vẽ lại phần bảng, không vẽ lại ô tìm kiếm.
const BANG = {};
const thanhBang = khoa => { const tt = BANG[khoa].tt; return `<div class="thanhbang"><label>Hiển thị <select data-n="moiTrang" data-b="${khoa}">${luaChon([10, 20, 50, 100], tt.moi)}</select> mục</label><label>Tìm kiếm: <input type="search" data-n="timBang" data-b="${khoa}" value="${esc(tt.tim)}"></label></div>`; };
function phanTrang(ds, khoa) {
  const tt = BANG[khoa].tt, n = Math.max(1, Math.ceil(ds.length / tt.moi)); tt.p = Math.min(Math.max(1, tt.p), n);
  const dau = (tt.p - 1) * tt.moi, tu = Math.max(1, Math.min(tt.p - 2, n - 4)), nut = (p, t, them = '') => `<button type="button" data-a="lat" data-b="${khoa}" data-p="${p}" ${them}>${t}</button>`;
  return { ds: ds.slice(dau, dau + tt.moi), dau, html: `<div class="trangso"><span>Hiển thị ${ds.length ? dau + 1 : 0} đến ${Math.min(dau + tt.moi, ds.length)} của ${ds.length} mục</span><div>${nut(tt.p - 1, '‹', `aria-label="Trang trước"${tt.p < 2 ? ' disabled' : ''}`)}${Array.from({ length: Math.min(5, n) }, (_, k) => nut(tu + k, tu + k, tu + k === tt.p ? 'aria-current="page"' : '')).join('')}${nut(tt.p + 1, '›', `aria-label="Trang sau"${tt.p >= n ? ' disabled' : ''}`)}</div></div>` };
}
H.lat = d => { const b = BANG[d.b]; b.tt.p = Number(d.p); b.ve(); };
N.moiTrang = (v, d) => { const b = BANG[d.b]; b.tt.moi = Number(v); b.tt.p = 1; b.ve(); };
N.timBang = (v, d) => { const b = BANG[d.b]; b.tt.tim = v; b.tt.p = 1; b.ve(); };
/** Cột lọc bên trái. nhom = [{ ten, n (tên việc trong N), chon: 'checkbox' | 'radio', ds: [[khóa, chữ, số đếm]], co(khóa) }] */
const cotLoc = (nhom, xemTatCa) => `<aside class="loc" aria-label="Lọc"><div class="hang"><span>${i('loc')}LỌC</span><button class="nut vienx gon" data-a="${xemTatCa}">Xem tất cả</button></div>${nhom.map(g => `<details open><summary>${g.ten}</summary>${g.ds.map(([k, t, dem]) => `<label>${esc(t)}${dem === undefined ? '' : `<span>(${dem})</span>`}<input type="${g.chon}" name="${g.n}" value="${esc(k)}" data-n="${g.n}"${g.co(k) ? ' checked' : ''}></label>`).join('')}</details>`).join('')}</aside>`;
