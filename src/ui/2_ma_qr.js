// ---------- mã QR chuyển khoản (chuẩn VietQR), vẽ ngay trong app, không gọi trang nào khác ----------
/** Ngân hàng nhận được chuyển khoản qua VietQR: [mã BIN của Napas, tên]. Các ngân hàng hay dùng xếp trước. */
const NGAN_HANG = [['970422', 'MB Bank'], ['970436', 'Vietcombank'], ['970415', 'VietinBank'], ['970418', 'BIDV'], ['970405', 'Agribank'], ['970407', 'Techcombank'], ['970416', 'ACB'], ['970432', 'VPBank'], ['970423', 'TPBank'], ['970403', 'Sacombank'], ['970437', 'HDBank'], ['970441', 'VIB'], ['970443', 'SHB'], ['970426', 'MSB'], ['970448', 'OCB'], ['970440', 'SeABank'], ['970449', 'LPBank'],
  ['970425', 'ABBANK'], ['970409', 'Bac A Bank'], ['970438', 'BaoViet Bank'], ['970454', 'BVBank (Bản Việt)'], ['546034', 'CAKE by VPBank'], ['970444', 'CBBank'], ['422589', 'CIMB'], ['970446', 'Co-opBank'], ['970431', 'Eximbank'], ['970434', 'Indovina Bank'], ['668888', 'KBank'], ['970452', 'KienlongBank'], ['970463', 'Kookmin HCM'], ['970462', 'Kookmin Hà Nội'], ['970414', 'MBV (OceanBank)'], ['970428', 'Nam A Bank'], ['970419', 'NCB'],
  ['970430', 'PGBank'], ['970412', 'PVcomBank'], ['970400', 'SaigonBank'], ['970429', 'SCB'], ['970424', 'Shinhan Bank'], ['963388', 'Timo'], ['546035', 'Ubank by VPBank'], ['970427', 'VietABank'], ['970433', 'VietBank'], ['970457', 'Woori Bank']];
/** Chỉ giữ chữ không dấu, số và khoảng trắng: app ngân hàng không nhận ký tự khác trong nội dung chuyển khoản. */
const chuNganHang = (s, dai) => khongDau(s).toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/ +/g, ' ').trim().slice(0, dai).trim();
/** Nội dung mã VietQR. tk = { nganHang, soTk } */
function noiDungQr(tk, soTien, loiNhan) {
  const o = (ma, v) => ma + String(v.length).padStart(2, '0') + v;
  const s = o('00', '01') + o('01', '12') + o('38', o('00', 'A000000727') + o('01', o('00', tk.nganHang) + o('01', tk.soTk)) + o('02', 'QRIBFTTA')) + o('53', '704') + o('54', String(soTien)) + o('58', 'VN') + o('62', o('08', loiNhan)) + '6304';
  let c = 0xFFFF;
  for (const k of s) { c ^= k.charCodeAt(0) << 8; for (let b = 0; b < 8; b++) c = (c & 0x8000 ? c << 1 ^ 0x1021 : c << 1) & 0xFFFF; }
  return s + c.toString(16).toUpperCase().padStart(4, '0');
}
/** Bảng ô đen trắng của mã QR: kiểu byte, mức sửa lỗi M, phiên bản 1 đến 10 (tối đa 213 ký tự không dấu). */
function bangQr(s) {
  const SUA = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26], KHOI = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const tongO = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const a = (v / 7 | 0) + 2; r -= (25 * a - 10) * a - 55; if (v > 6) r -= 36; } return r >> 3; };
  let v = 1; const sucChua = () => tongO(v) - SUA[v - 1] * KHOI[v - 1];
  while (sucChua() * 8 < 4 + (v > 9 ? 16 : 8) + s.length * 8) if (++v > 10) throw new Error('Nội dung mã QR quá dài.');
  // dữ liệu
  const bit = [], them = (x, n) => { while (n--) bit.push(x >> n & 1); };
  them(4, 4); them(s.length, v > 9 ? 16 : 8); for (const k of s) them(k.charCodeAt(0), 8);
  them(0, Math.min(4, sucChua() * 8 - bit.length)); them(0, -bit.length & 7);
  for (let d = 0xEC; bit.length < sucChua() * 8; d ^= 0xEC ^ 0x11) them(d, 8);
  const byte = []; for (let k = 0; k < bit.length; k += 8) byte.push(parseInt(bit.slice(k, k + 8).join(''), 2));
  // mã sửa lỗi Reed-Solomon, chia khối rồi xen kẽ
  const nhan = (x, y) => { let z = 0; for (let b = 7; b >= 0; b--) { z = z << 1 ^ (z >> 7) * 0x11D; z ^= (y >> b & 1) * x; } return z; };
  const ns = SUA[v - 1], nk = KHOI[v - 1], dt = Array(ns).fill(0); dt[ns - 1] = 1;
  for (let k = 0, g = 1; k < ns; k++, g = nhan(g, 2)) for (let j = 0; j < ns; j++) { dt[j] = nhan(dt[j], g); if (j + 1 < ns) dt[j] ^= dt[j + 1]; }
  const ngan = nk - tongO(v) % nk, dai = tongO(v) / nk | 0, khoi = [];
  for (let k = 0, p = 0; k < nk; k++) {
    const d = byte.slice(p, p += dai - ns + (k < ngan ? 0 : 1)), du = Array(ns).fill(0);
    for (const x of d) { const h = x ^ du.shift(); du.push(0); dt.forEach((c, j) => { du[j] ^= nhan(c, h); }); }
    khoi.push({ d, du });
  }
  const ma = [];
  for (let k = 0; k <= dai - ns; k++) khoi.forEach(x => { if (k < x.d.length) ma.push(x.d[k]); });
  for (let k = 0; k < ns; k++) khoi.forEach(x => ma.push(x.du[k]));
  // các phần cố định
  const n = v * 4 + 17, o = Array.from({ length: n }, () => Array(n).fill(false)), co = o.map(d => d.slice()), dat = (x, y, den) => { o[y][x] = !!den; co[y][x] = true; };
  for (let k = 0; k < n; k++) { dat(6, k, k % 2 === 0); dat(k, 6, k % 2 === 0); }
  for (const [x0, y0] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); if (x0 + x >= 0 && x0 + x < n && y0 + y >= 0 && y0 + y < n) dat(x0 + x, y0 + y, r !== 2 && r !== 4); }
  const vt = []; if (v > 1) { const a = (v / 7 | 0) + 2, b = Math.ceil((v * 4 + 4) / (a * 2 - 2)) * 2; for (let p = n - 7; vt.length < a - 1; p -= b) vt.unshift(p); vt.unshift(6); }
  vt.forEach((y0, a) => vt.forEach((x0, b) => { if (!a && !b || !a && b === vt.length - 1 || a === vt.length - 1 && !b) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) dat(x0 + x, y0 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
  const ghiKieu = mat => {
    let r = mat; for (let k = 0; k < 10; k++) r = r << 1 ^ (r >> 9) * 0x537;
    const b = (mat << 10 | r) ^ 0x5412, t = k => b >> k & 1;
    for (let k = 0; k < 6; k++) dat(8, k, t(k));
    dat(8, 7, t(6)); dat(8, 8, t(7)); dat(7, 8, t(8));
    for (let k = 9; k < 15; k++) dat(14 - k, 8, t(k));
    for (let k = 0; k < 8; k++) dat(n - 1 - k, 8, t(k));
    for (let k = 8; k < 15; k++) dat(8, n - 15 + k, t(k));
    dat(8, n - 8, 1);
  };
  ghiKieu(0);
  if (v > 6) { let r = v; for (let k = 0; k < 12; k++) r = r << 1 ^ (r >> 11) * 0x1F25; const b = v << 12 | r; for (let k = 0; k < 18; k++) { const x = n - 11 + k % 3, y = k / 3 | 0; dat(x, y, b >> k & 1); dat(y, x, b >> k & 1); } }
  // rải dữ liệu theo đường zic zắc
  let p = 0;
  for (let c = n - 1; c > 0; c -= 2) { if (c === 6) c = 5; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const x = c - j, y = c + 1 & 2 ? k : n - 1 - k; if (!co[y][x] && p < ma.length * 8) { o[y][x] = !!(ma[p >> 3] >> 7 - (p & 7) & 1); p++; } } }
  // thử 8 kiểu che, lấy kiểu dễ quét nhất
  const CHE = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const che = m => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!co[y][x] && !CHE[m](x, y)) o[y][x] = !o[y][x]; };
  const diem = () => {
    let d = 0, den = 0;
    for (const lay of [(a, b) => o[a][b], (a, b) => o[b][a]]) for (let a = 0; a < n; a++) {
      let h = ''; for (let b = 0; b < n; b++) h += lay(a, b) ? 1 : 0;
      for (const m of h.match(/0{5,}|1{5,}/g) || []) d += m.length - 2;
      for (let b = 0; b + 11 <= n; b++) { const t = h.substr(b, 11); if (t === '10111010000' || t === '00001011101') d += 40; }
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (o[y][x]) den++; if (x && y && o[y][x] === o[y - 1][x] && o[y][x] === o[y][x - 1] && o[y][x] === o[y - 1][x - 1]) d += 3; }
    return d + Math.floor(Math.abs(den * 20 - n * n * 10) / (n * n)) * 10;
  };
  let tot = 0, it = Infinity;
  for (let m = 0; m < 8; m++) { che(m); ghiKieu(m); const d = diem(); if (d < it) { it = d; tot = m; } che(m); }
  che(tot); ghiKieu(tot);
  return o;
}
/** Hình mã QR, mỗi ô 0,625 mm = đúng 5 chấm của máy in nhiệt 203 dpi nên cạnh ô không bị răng cưa. */
function hinhQr(s) {
  const o = bangQr(s), n = o.length; let d = '';
  o.forEach((h, y) => { for (let x = 0; x < n; x++) if (h[x]) { let k = x; while (h[k + 1]) k++; d += `M${x} ${y}h${k - x + 1}v1h-${k - x + 1}z`; x = k; } });
  return `<svg class="qr" role="img" aria-label="Mã QR chuyển khoản" viewBox="0 0 ${n} ${n}" style="width:${n * .625}mm;height:${n * .625}mm" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
}
const coTk = c => !!(c.nganHang && c.soTk && c.tenTk);
