const test = require('node:test'), assert = require('node:assert');
const { maDuAn, docDangNhap, duocGhiDe, chonTrienKhai, ganLink } = require('./trien-khai.js'), build = require('./build.js');
const MA = '1AbCdEfGhIjKlMnOpQrStUvWxYz_0123456789-abcdefghij';

test('nhận mã dự án hoặc nguyên đường link', () => {
  assert.equal(maDuAn(` ${MA}\n`), MA);
  assert.equal(maDuAn(`https://script.google.com/home/projects/${MA}/edit`), MA);
  assert.equal(maDuAn(`https://script.google.com/u/1/home/projects/${MA}/settings`), MA);
  assert.throws(() => maDuAn(''), /SCRIPT_ID/);
  assert.throws(() => maDuAn('Sổ Quầy'), /SCRIPT_ID/);
});
test('báo rõ khi thông tin đăng nhập thiếu hoặc hỏng', () => {
  assert.equal(docDangNhap('{"tokens":{"default":{"refresh_token":"x"}}}').refresh_token, 'x');
  assert.throws(() => docDangNhap(''), /Chưa có secret/);
  assert.throws(() => docDangNhap('{"tokens":'), /JSON/);
  assert.throws(() => docDangNhap('{"tokens":{}}'), /refresh_token/);
});
test('chỉ ghi đè dự án trống hoặc dự án Sổ Quầy', () => {
  assert.ok(duocGhiDe({ 'appsscript.json': '{}', 'Code.js': 'function myFunction() {\n  \n}\n' }));
  assert.ok(duocGhiDe({ 'appsscript.json': '{}' }));
  assert.ok(duocGhiDe({ 'Mã.js': build()['Code.gs'], 'Index.html': '<p>' }));
  assert.ok(!duocGhiDe({ 'appsscript.json': '{}', 'Code.js': 'function doGet() { return 1 }' }));
  assert.ok(!duocGhiDe({ 'Code.js': 'function myFunction() {}', 'POS.html': '<b>app cũ</b>' }));
});
test('cập nhật mọi bản triển khai, hoặc đúng bản được chỉ định', () => {
  const head = { deploymentId: 'h' }, a = { deploymentId: 'a', versionNumber: 3 }, b = { deploymentId: 'b', versionNumber: 5 };
  assert.deepEqual(chonTrienKhai([head]), []);
  assert.deepEqual(chonTrienKhai([head, a]), ['a']);
  assert.deepEqual(chonTrienKhai([head, a, b]), ['a', 'b']);
  assert.deepEqual(chonTrienKhai([head, a, b], ' b '), ['b']);
  assert.throws(() => chonTrienKhai([head, a], 'x'), /DEPLOYMENT_ID/);
});
test('gắn link app vào bản đẩy lên, để app tạo được file cài phần mềm in', () => {
  assert.ok(ganLink(build()['Code.gs'], 'AKfycb_x-1').includes("var LINK_APP_ = 'https://script.google.com/macros/s/AKfycb_x-1/exec';"));
  assert.throws(() => ganLink('khác', 'AKfycb'), /link app/);
  assert.throws(() => ganLink(build()['Code.gs'], "a'b"), /link app/);
});
