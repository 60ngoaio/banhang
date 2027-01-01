// Chạy thử app trên máy: node dev/may-chu.js rồi mở http://localhost:8787 (admin / mật khẩu in ra màn hình).
// Dữ liệu chỉ nằm trong bộ nhớ, tắt là mất. Phần mềm in cũng kết nối được tới đây qua /exec.
const http = require('http'), build = require('./build'), moiTruong = require('./gas-gia-lap');
const cong = Number(process.env.PORT || 8787), ma = build(), m = moiTruong(ma['Code.gs'], { link: `http://localhost:${cong}/exec` });
m.ctx.caiDat();
console.log(m.nhatKy.join('\n'));
const cau = `<script>window.google={script:{get run(){let ok=()=>{},hong=()=>{};const r={withSuccessHandler(f){ok=f;return r},withFailureHandler(f){hong=f;return r},api(s){fetch('/api',{method:'POST',body:s}).then(x=>x.text()).then(ok,hong)}};return r}}}</script>`;

// Google cho nhiều lượt chạy song song, còn ở đây chỉ có một luồng: máy chủ đòi ngủ chờ thì bỏ lượt đó, lát sau chạy lại từ đầu.
const choLau = m.ctx.CHO_LAU_; let ngu = 0;
m.ctx.Utilities.sleep = ms => { ngu = ms; throw new Error('ngủ'); };
const chay = (viec, xong, dau = Date.now()) => {
  ngu = 0; m.ctx.CHO_LAU_ = Date.now() - dau > choLau ? -1 : choLau;
  const kq = viec(); if (ngu) setTimeout(() => chay(viec, xong, dau), 150); else xong(kq);
};
const than = (yc, f) => { const d = []; yc.on('data', x => d.push(x)); yc.on('end', () => f(Buffer.concat(d).toString())); };
const echo = {}; let soEcho = 0;
http.createServer((yc, tl) => {
  const u = new URL(yc.url, 'http://localhost'), tra = (s, kieu) => { tl.setHeader('content-type', kieu + '; charset=utf-8'); tl.end(s); };
  // như Google: trả lời của doPost và ContentService nằm ở một địa chỉ khác, phải đi theo lệnh chuyển hướng
  const chuyen = kq => { const k = ++soEcho; echo[k] = kq; tl.statusCode = 302; tl.setHeader('location', '/echo?k=' + k); tl.end(); };
  if (u.pathname === '/api') return than(yc, s => chay(() => m.ctx.api(s), kq => tl.end(kq)));
  if (u.pathname === '/exec' && yc.method === 'POST') return than(yc, s => chay(() => m.ctx.doPost({ postData: { contents: s } }), chuyen));
  if (u.pathname === '/exec' && u.searchParams.has('caidat')) return chuyen(m.ctx.doGet({ parameter: Object.fromEntries(u.searchParams) }));
  if (u.pathname === '/echo') { const kq = echo[u.searchParams.get('k')]; delete echo[u.searchParams.get('k')]; return kq ? tra(kq.chu, kq.kieu) : (tl.statusCode = 404, tl.end()); }
  if (u.pathname !== '/') { tl.statusCode = 404; return tl.end(); }
  tra(ma['Index.html'].replace('<head>', () => '<head>' + cau), 'text/html');
}).listen(cong, () => console.log('http://localhost:' + cong));
