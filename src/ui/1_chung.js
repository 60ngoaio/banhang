'use strict';
// ---------- tiện ích ----------
const $ = (s, g = document) => g.querySelector(s), $$ = (s, g = document) => [...g.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const tien = n => Math.round(n || 0).toLocaleString('vi-VN');
const soTien = s => Number(String(s ?? '').replace(/\D/g, '')) || 0;
const ngayVn = s => s ? s.slice(0, 10).split('-').reverse().join('/') : '';
const gio = s => (s || '').slice(11, 16);
const khongDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const congNgay = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const nho = { lay(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, dat(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* trình duyệt chặn lưu: bỏ qua */ } } };

const HINH = {
  ban: 'M4 9h16M6 9l-1 11M18 9l1 11M9 9V5h6v4', bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', bieu: 'M4 20V10M10 20V4M16 20v-8M21 20H3',
  nguoi: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-4 3.5-7 8-7s8 3 8 7', ly: 'M6 7h12l-1.5 14h-9zM5 7h14M13 7l2-5', luoi: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  chinh: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0M6 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0', ve: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9', doi: 'M4 9h14l-4-4M20 15H6l4 4', gop: 'M5 4v4c0 4 7 4 7 8v4M19 4v4c0 4-7 4-7 8',
  in: 'M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z', tienhinh: 'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6', x: 'M6 6l12 12M18 6L6 18', lui: 'M14 5l-7 7 7 7', them: 'M12 5v14M5 12h14', but: 'M4 20l1-5L16 4l4 4L9 19z', rac: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  sang: 'M4 12h13M13 7l5 5-5 5M21 4v16', anh: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', chuong: 'M6 17h12l-1.5-3V10a4.5 4.5 0 0 0-9 0v4zM10 20h4', tim: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13M20 20l-5-5'
};
const LOGO = '__HINH:logo.png__', LOGO_IN = '__HINH:logo-in.png__';
const i = t => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${HINH[t]}"/></svg>`;
/** Hình ly nước vẽ sẵn cho món chưa có ảnh, màu suy ra từ tên món. */
function lyNuoc(ten) {
  let h = 0; for (const c of ten) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [a, b] = [['#7a4a2b', '#5c341c'], ['#d98a3a', '#b96d22'], ['#8fb04f', '#6f9136'], ['#d8617a', '#b9455f'], ['#e7b83c', '#c89720'], ['#6b5a8c', '#524371']][h % 6];
  return `<svg viewBox="0 0 80 90" aria-hidden="true"><path d="M50 4l6 2-9 30h-6z" fill="#ffcb32"/><path d="M16 22h48l-6 60q-1 4-5 4H27q-4 0-5-4z" fill="#fff"/><path d="M18.500 36h43l-4.600 45q-.5 2-3 2H27q-2.500 0-3-2z" fill="${a}"/><path d="M46 36h15.500l-4.600 45q-.5 2-3 2H42z" fill="${b}"/><path d="M26 42h12v12H26zM42 48h11v11H42z" fill="#fff" opacity=".4"/><path d="M14 18h52v6H14z" fill="#0b3147"/></svg>`;
}

// ---------- gọi máy chủ ----------
const S = { token: nho.lay('sq_token') || '', toi: null, dm: null, don: [], bv: '', cv: '', homNay: '', anh: {}, trang: 'ban', kv: '', xem: 'xemban', daThay: null };
let dangLuu = 0;
function goi(fn, args) {
  return new Promise((xong, hong) => {
    const nhan = s => {
      const r = JSON.parse(s);
      if (r.ok) return xong(r.data);
      const e = new Error(r.error); e.code = r.code;
      if (r.code === 'DANG_NHAP') { S.token = ''; nho.dat('sq_token', null); veDangNhap(r.error); }
      hong(e);
    };
    google.script.run.withSuccessHandler(nhan).withFailureHandler(() => hong(new Error('Mất kết nối, bạn kiểm tra mạng rồi thử lại.'))).api(JSON.stringify({ fn, args, token: S.token }));
  });
}
/** Chạy một việc có ghi dữ liệu: chặn bấm đúp, hiện thanh chờ và báo lỗi. Trả về undefined nếu hỏng. */
async function lam(viec) {
  if (dangLuu) return;
  dangLuu = 1; $('#ban').hidden = false;
  try { return await viec(); } catch (e) { bao(e.message, 1); if (e.code === 'CU') dongBo(1); } finally { dangLuu = 0; $('#ban').hidden = true; }
}
function bao(s, hong) {
  const d = document.createElement('div'); d.textContent = s; if (hong) d.className = 'hong';
  // hộp thoại đang mở nằm trên mọi lớp khác nên thông báo phải đặt vào trong nó
  ($$('dialog[open]').at(-1) || document.body).append($('#bao')); $('#bao').append(d);
  setTimeout(() => d.remove(), hong ? 6000 : 2600);
}

// ---------- hộp thoại ----------
function hop(tieuDe, ruot, nut = '', { rong, luu } = {}) {
  const d = document.createElement('dialog'); if (rong) d.className = 'rong';
  d.innerHTML = `<form novalidate><header><h2>${esc(tieuDe)}</h2><button type="button" class="vuong" data-dong aria-label="Đóng">${i('x')}</button></header><div class="ruot">${ruot}</div>${nut ? `<footer>${nut}</footer>` : ''}</form>`;
  document.body.append(d);
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-dong]')) d.close(); });
  d.addEventListener('close', () => { document.body.append($('#bao')); d.remove(); });
  if (luu) d.addEventListener('submit', async () => { if (await lam(async () => { await luu(docForm(d), d); return 1; })) d.close(); });
  d.showModal();
  return d;
}
const hoi = (cau, dongY = 'Đồng ý', phu = '') => new Promise(r => {
  let kq = false;
  const d = hop(cau, phu || '<p class="nhat">Bạn chắc chứ?</p>', `<button type="button" class="nut" data-dong>Không</button><button type="button" class="nut chinh" data-co>${esc(dongY)}</button>`);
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
const oNhap = (nhan, name, v = '', them = '') => `<label class="o">${nhan}<input name="${name}" value="${esc(v)}" ${them}></label>`;
const oTien = (nhan, name, v) => `<label class="o">${nhan}<input class="tien" name="${name}" inputmode="numeric" value="${v ? tien(v) : ''}" placeholder="0"></label>`;
const oChon = (nhan, name, ds, v) => `<label class="o">${nhan}<select name="${name}">${luaChon(ds, v)}</select></label>`;
const luaChon = (ds, v) => ds.map(x => { const [k, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`; }).join('');
const nutLuu = (them = '') => `${them}<button class="nut chinh">Lưu</button>`;

// ---------- sự kiện: data-a = tên hành động trong H, data-n = việc khi gõ/chọn ----------
const H = {}, N = {};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) H[b.dataset.a](b.dataset, b, e); });
document.addEventListener('submit', e => e.preventDefault());
document.addEventListener('input', e => {
  const t = e.target;
  if (t.classList.contains('tien')) { const v = soTien(t.value); t.value = v ? tien(v) : ''; }
  if (t.dataset.n) N[t.dataset.n](t.type === 'checkbox' ? t.checked : t.value, t.dataset, t);
});
document.addEventListener('focusin', e => { if (e.target.classList.contains('tien')) e.target.select(); });

// ---------- đăng nhập ----------
function veDangNhap(loi = '') {
  $$('dialog[open]').forEach(d => d.close()); $('#goi').hidden = true; S.toi = null;
  $('#app').innerHTML = `<div class="vao"><form class="phieu" id="fvao"><div class="hang" style="flex-wrap:nowrap;gap:16px"><img src="${LOGO}" alt="Ngoại Ô café" width="84" height="84"><div><h1>Sổ Quầy</h1><p class="nhat">Đăng nhập để mở quầy</p></div></div>
    ${oNhap('Tên đăng nhập', 'tenDN', '', 'autocomplete="username" autocapitalize="none" id="tenDN"')}
    <label class="o">Mật khẩu<input name="matKhau" type="password" autocomplete="current-password" id="matKhau"></label>
    <p class="loi" role="alert" ${loi ? '' : 'hidden'}>${esc(loi)}</p><button class="nut chinh">Đăng nhập</button></form></div>`;
  $('#fvao').addEventListener('submit', async () => {
    const p = $('#fvao .loi'), n = $('#fvao button'); n.disabled = true; p.hidden = true;
    try { S.token = (await goi('dangNhap', docForm($('#fvao')))).token; nho.dat('sq_token', S.token); await khoiDong(); }
    catch (e) { p.textContent = e.message; p.hidden = false; n.disabled = false; }
  });
}
async function khoiDong() {
  const d = await goi('khoiDong');
  S.toi = d.toi; S.homNay = d.homNay; S.trang = 'ban'; S.daThay = null;
  nhanDm(d.dm); nhanDon(d.ban); veKhung();
  goi('anhMon').then(a => { S.anh = a; if (G) veDsMon(); }).catch(() => {});
}
function nhanDm(dm) { S.dm = dm; S.cv = dm.cv; }
function nhanDon(b) { S.bv = b.bv; S.don = b.don; baoChuong(); }
const laQl = () => S.toi.vaiTro === 'quanly';
const dsDm = loai => S.dm.danhMuc.filter(d => d.loai === loai).map(d => d.ten);

// ---------- khung app ----------
const TRANG = [['ban', 'Bán hàng', 'ban'], ['hoadon', 'Hóa đơn', 'bill'], ['baocao', 'Báo cáo', 'bieu'], ['nhanvien', 'Nhân viên', 'nguoi'], ['sanpham', 'Sản phẩm', 'ly'], ['dsban', 'Bàn', 'luoi'], ['cauhinh', 'Cấu hình', 'chinh']];
const VE = {};
function veKhung() {
  const ray = laQl() ? `<nav class="ray" aria-label="Chức năng"><img src="${LOGO}" alt="Ngoại Ô café" width="72" height="72">${TRANG.map(([k, t, h]) => `<button data-a="trang" data-k="${k}"${k === S.trang ? ' aria-current="page"' : ''}>${i(h)}${t}</button>`).join('')}<button class="cuoi" data-a="toi">${i('nguoi')}Tài khoản</button></nav>` : '';
  $('#app').innerHTML = `<div class="khung${laQl() ? '' : ' mot'}">${ray}<main></main></div>`;
  $('.ray [aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  VE[S.trang]();
}
H.trang = d => { S.trang = d.k; veKhung(); scrollTo(0, 0); };
H.toi = () => {
  const d = hop(S.toi.ten, `<p class="nhat">${esc(S.toi.tenDN)}, ${laQl() ? 'quản lý' : 'nhân viên'}</p><div class="luoi2" style="margin-top:16px">
    <label class="o ca">Mật khẩu hiện tại<input type="password" name="cu" autocomplete="current-password"></label>
    <label class="o">Mật khẩu mới<input type="password" name="moi" autocomplete="new-password"></label><label class="o">Nhập lại mật khẩu mới<input type="password" name="lai" autocomplete="new-password"></label></div>`,
    '<button type="button" class="nut xoa" data-ra>Đăng xuất</button><button class="nut chinh">Đổi mật khẩu</button>',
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
    if (S.trang === 'ban') VE.ban();
  } catch (e) { /* mất mạng tạm thời: lần sau thử lại */ }
}
setInterval(dongBo, 8000);
document.addEventListener('visibilitychange', () => dongBo());

// ---------- trang, tìm kiếm trong bảng ----------
function phanTrang(ds, tt, moi = 20) {
  const n = Math.max(1, Math.ceil(ds.length / moi)); tt.p = Math.min(Math.max(1, tt.p || 1), n);
  return { ds: ds.slice((tt.p - 1) * moi, tt.p * moi), dau: (tt.p - 1) * moi, html: n < 2 ? '' : `<div class="trangso"><span class="nhat">Trang ${tt.p}/${n}, ${ds.length} mục</span><button class="vuong" data-a="lat" data-d="-1" aria-label="Trang trước"${tt.p < 2 ? ' disabled' : ''}>${i('lui')}</button><button class="vuong" data-a="lat" data-d="1" aria-label="Trang sau" style="transform:scaleX(-1)"${tt.p >= n ? ' disabled' : ''}>${i('lui')}</button></div>` };
}
let latTrang = null;
H.lat = d => latTrang(Number(d.d));
