// Gộp src/ thành 3 file trong dist/ để dán thẳng vào trình soạn thảo Apps Script.
const fs = require('fs'), path = require('path');
const goc = path.join(__dirname, '..'), doc = (...p) => fs.readFileSync(path.join(goc, 'src', ...p), 'utf8');
const ds = (d, duoi) => fs.readdirSync(path.join(goc, 'src', d)).filter(f => f.endsWith(duoi)).sort();
function build() {
  const gs = '// File này được tạo bằng "node dev/build.js" từ src/server. Đừng sửa trực tiếp.\n\n' + ds('server', '.gs').map(f => doc('server', f)).join('\n');
  const js = ds('ui', '.js').map(f => doc('ui', f)).join('\n');
  if (/<\/script/i.test(js)) throw new Error('JS không được chứa chuỗi đóng thẻ script');
  const html = doc('ui', 'index.html').replace('/*__CSS__*/', () => doc('ui', 'style.css')).replace('/*__JS__*/', () => js)
    .replace(/__HINH:([\w.-]+)__/g, (_, f) => 'data:image/png;base64,' + fs.readFileSync(path.join(goc, 'src/ui/hinh', f)).toString('base64'));
  const ra = { 'Code.gs': gs, 'Index.html': html, 'appsscript.json': doc('appsscript.json') };
  fs.mkdirSync(path.join(goc, 'dist'), { recursive: true });
  for (const k in ra) fs.writeFileSync(path.join(goc, 'dist', k), ra[k]);
  return ra;
}
module.exports = build;
if (require.main === module) { const r = build(); for (const k in r) console.log('dist/' + k, r[k].length, 'ký tự'); }
