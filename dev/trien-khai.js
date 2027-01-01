// Đẩy app lên Apps Script rồi cập nhật mọi link web app của dự án. GitHub Actions chạy file này, xem .github/workflows/trien-khai.yml.
// Biến môi trường: CLASPRC_JSON (nội dung file ~/.clasprc.json), SCRIPT_ID, và DEPLOYMENT_ID nếu chỉ muốn cập nhật đúng một bản triển khai.
// Log của repo công khai thì ai cũng đọc được, nên không in mã dự án, mã triển khai hay link app.
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const build = require('./build.js');
const DAU = 'File này được tạo bằng "node dev/build.js"';
const loi = s => { throw new Error(s); };

/** Nhận cả mã dự án lẫn nguyên đường link của trình soạn thảo. */
function maDuAn(s) {
  s = String(s || '').trim();
  const m = s.match(/\/(?:projects|d)\/([\w-]{20,})/) || s.match(/^([\w-]{20,})$/);
  return m ? m[1] : loi('SCRIPT_ID trống hoặc sai. Lấy ở Apps Script: Cài đặt dự án > Mã nhận dạng > ID tập lệnh.');
}
function docDangNhap(s) {
  if (!String(s || '').trim()) loi('Chưa có secret CLASPRC_JSON. Xem phần "Cài đặt, tự cập nhật từ GitHub" trong README.');
  let o;
  try { o = JSON.parse(s); } catch { loi('CLASPRC_JSON không phải JSON hợp lệ. Chép lại toàn bộ nội dung file .clasprc.json, từ dấu { đầu đến dấu } cuối.'); }
  const t = o.tokens?.default;
  return t?.refresh_token ? t : loi('CLASPRC_JSON thiếu refresh_token. Chạy lại lệnh clasp login rồi chép lại file .clasprc.json.');
}
/** Đẩy code là ghi đè cả dự án, nên chỉ cho đẩy vào dự án mới tạo hoặc dự án đã là Sổ Quầy. tep = { tên file: nội dung } */
function duocGhiDe(tep) {
  const ma = Object.entries(tep).filter(([k]) => path.basename(k) !== 'appsscript.json').map(([, v]) => v);
  return ma.some(v => v.includes(DAU)) || ma.every(v => !v.replace(/function\s+myFunction\s*\(\s*\)\s*\{\s*\}/, '').trim());
}
/** Trả về mã các bản triển khai cần cập nhật, rỗng nếu chưa có bản nào (bỏ qua bản @HEAD dùng để thử). Cập nhật hết để mở link nào của dự án cũng thấy bản mới. */
function chonTrienKhai(ds, muon) {
  const co = ds.filter(d => d.versionNumber);
  muon = String(muon || '').trim();
  if (muon) return co.some(d => d.deploymentId === muon) ? [muon] : loi('Không thấy bản triển khai có mã như DEPLOYMENT_ID trong dự án này.');
  return co.map(d => d.deploymentId);
}
const GOI_Y = [
  [/invalid_grant|invalid_rapt|unauthorized|401/i, 'Phiên đăng nhập Google đã hết hạn hoặc bị thu hồi. Chạy lại clasp login và cập nhật secret CLASPRC_JSON.'],
  [/has not enabled the Apps Script API/i, 'Bật Google Apps Script API tại https://script.google.com/home/usersettings bằng đúng tài khoản chứa app, đợi vài phút rồi chạy lại.'],
  [/version.{0,60}(limit|maximum|exceed|too many)|(limit|maximum|exceed|too many).{0,60}version/i, 'Dự án có thể đã đủ 200 phiên bản. Mở Apps Script > Lịch sử dự án, xóa bớt phiên bản cũ rồi chạy lại.'],
  [/permission|403|not found|404/i, 'Tài khoản đã đăng nhập không mở được dự án này. Kiểm tra SCRIPT_ID và tài khoản dùng khi chạy clasp login.']
];

/** App cần biết link của chính nó để tạo file cài phần mềm in. Chỉ ghi vào bản đẩy lên Apps Script, không ghi vào kho mã. */
function ganLink(ma, id) {
  const moi = ma.replace("var LINK_APP_ = '';", `var LINK_APP_ = 'https://script.google.com/macros/s/${id}/exec';`);
  if (moi === ma || !/^[\w-]+$/.test(id)) loi('Không gắn được link app vào Code.gs.');
  return moi;
}

function main() {
  const che = s => { if (s && process.env.GITHUB_ACTIONS) console.log('::add-mask::' + s); };
  const t = docDangNhap(process.env.CLASPRC_JSON);
  [t.refresh_token, t.access_token, t.id_token, t.client_secret, t.clientSecret].forEach(che);
  const ma = maDuAn(process.env.SCRIPT_ID); che(ma); che(process.env.DEPLOYMENT_ID?.trim());
  const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'so-quay-'));
  try {
    fs.writeFileSync(path.join(tam, '.clasprc.json'), process.env.CLASPRC_JSON, { mode: 0o600 });
    const moi = ten => {
      const d = path.join(tam, ten); fs.mkdirSync(d);
      fs.writeFileSync(path.join(d, '.clasp.json'), JSON.stringify({ scriptId: ma, rootDir: 'app' })); fs.mkdirSync(path.join(d, 'app'));
      return d;
    };
    // clasp có lúc gặp lỗi mà vẫn thoát với mã 0, nên chỉ coi là xong khi nó trả về JSON
    const clasp = (cwd, ...a) => {
      const env = { ...process.env, HOME: tam, USERPROFILE: tam }; delete env.CLASPRC_JSON;
      const r = spawnSync(process.execPath, [path.join(__dirname, '../node_modules/@google/clasp/build/src/index.js'), ...a, '--json'], { cwd, env, encoding: 'utf8', timeout: 120000 });
      if (r.status === 0) try { return JSON.parse(r.stdout); } catch {}
      const noiDung = `${r.stderr || ''}\n${r.stdout || ''}`.trim() || r.error?.message || 'không rõ lý do', g = GOI_Y.find(([re]) => re.test(noiDung));
      loi(`clasp ${a[0]} bị lỗi: ${noiDung.slice(0, 1500)}${g ? '\n' + g[1] : ''}`);
    };
    const cu = moi('cu'), ban = moi('moi');
    clasp(cu, 'pull');
    const tep = {};
    for (const f of fs.readdirSync(path.join(cu, 'app'), { recursive: true })) { const p = path.join(cu, 'app', f); if (fs.statSync(p).isFile()) tep[f] = fs.readFileSync(p, 'utf8'); }
    if (!duocGhiDe(tep)) loi('Dự án Apps Script này đang chứa code khác, không phải Sổ Quầy. Đã dừng, chưa ghi đè gì. Kiểm tra lại SCRIPT_ID.');
    const ra = build();
    const ids = chonTrienKhai(clasp(ban, 'list-deployments'), process.env.DEPLOYMENT_ID); ids.forEach(che);
    if (ids.length) ra['Code.gs'] = ganLink(ra['Code.gs'], ids[0]);
    for (const k in ra) fs.writeFileSync(path.join(ban, 'app', k), ra[k]);
    clasp(ban, 'push', '--force');
    const moTa = 'GitHub ' + (process.env.GITHUB_SHA || 'chạy tay').slice(0, 7);
    // Link đầu tạo phiên bản mới, các link sau dùng lại đúng phiên bản đó để không tốn thêm phiên bản.
    let kq;
    for (const id of ids.length ? ids : ['']) {
      const r = id ? clasp(ban, 'update-deployment', id, ...(kq ? ['-V', String(kq.versionNumber)] : []), '-d', moTa) : clasp(ban, 'create-deployment', '-d', moTa);
      che(r.deploymentId);
      if (!r.versionNumber || (id && r.deploymentId !== id)) loi('Apps Script không xác nhận phiên bản mới.');
      kq = r;
    }
    const tin = ids.length ? `Đã cập nhật web app lên phiên bản ${kq.versionNumber}${ids.length > 1 ? ` cho cả ${ids.length} link` : ''}. Link app giữ nguyên.`
      : `Đã tạo web app, phiên bản ${kq.versionNumber}. Lấy link ở Apps Script: Triển khai > Quản lý các tùy chọn triển khai. Nếu chưa chạy hàm caiDat thì chạy trước khi mở link.`;
    console.log(tin);
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, tin + '\n');
    if (kq.versionNumber >= 180) console.log(`::warning::Đã tới phiên bản ${kq.versionNumber}. Apps Script chỉ giữ 200 phiên bản mỗi dự án, nên xóa bớt bản cũ ở Lịch sử dự án.`);
    return ids[0];
  } finally { fs.rmSync(tam, { recursive: true, force: true }); }
}
/** Gọi thử link app vừa cập nhật như phần mềm in sẽ gọi. Hỏng thì chỉ nhắc, vì bán hàng vẫn chạy bình thường. */
async function thuLink(id) {
  const link = `https://script.google.com/macros/s/${id}/exec`, hong = [];
  for (const [ten, them, dung] of [['tải bộ cài', {}, s => s.startsWith('Write-Host')], ['hỏi việc in', { method: 'POST', body: '{"viec":"thu"}' }, s => JSON.parse(s).loi === 'Không có chức năng này.']]) {
    const t = Date.now();
    try { const s = await (await fetch(link + (them.method ? '' : '?caidat=thu'), { ...them, signal: AbortSignal.timeout(40000) })).text(); if (!dung(s)) throw new Error('trả lời lạ: ' + (s.match(/<title>([^<]*)/) || [, s])[1].slice(0, 80)); console.log(`Thử ${ten}: đạt, ${Date.now() - t} ms`); }
    catch (e) { hong.push(`${ten} (${e.message})`); }
  }
  if (hong.length) console.log('::warning::Link app chưa trả lời phần mềm in: ' + hong.join('; '));
}
module.exports = { maDuAn, docDangNhap, duocGhiDe, chonTrienKhai, ganLink };
if (require.main === module) try { const id = main(); if (id) thuLink(id); } catch (e) {
  console.error(process.env.GITHUB_ACTIONS ? '::error::' + e.message.replace(/%/g, '%25').replace(/\r?\n/g, '%0A') : e.message);
  process.exit(1);
}
