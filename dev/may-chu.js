// Chạy thử app trên máy: node dev/may-chu.js rồi mở http://localhost:8787 (admin / mật khẩu in ra màn hình).
// Dữ liệu chỉ nằm trong bộ nhớ, tắt là mất.
const http = require('http'), build = require('./build'), moiTruong = require('./gas-gia-lap');
const cong = Number(process.env.PORT || 8787), ma = build(), m = moiTruong(ma['Code.gs']);
m.ctx.caiDat();
console.log(m.nhatKy.join('\n'));
const cau = `<script>window.google={script:{get run(){let ok=()=>{},hong=()=>{};const r={withSuccessHandler(f){ok=f;return r},withFailureHandler(f){hong=f;return r},api(s){fetch('/api',{method:'POST',body:s}).then(x=>x.text()).then(ok,hong)}};return r}}}</script>`;
http.createServer((yc, tl) => {
  if (yc.url === '/api') { let s = ''; yc.on('data', d => s += d); return yc.on('end', () => tl.end(m.ctx.api(s))); }
  if (yc.url !== '/') { tl.statusCode = 404; return tl.end(); }
  tl.setHeader('content-type', 'text/html; charset=utf-8'); tl.end(ma['Index.html'].replace('<head>', () => '<head>' + cau));
}).listen(cong, () => console.log('http://localhost:' + cong));
