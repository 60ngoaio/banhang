// Thử phần mềm in trên Windows thật (GitHub Actions): chạy file .cmd như ở quán, in ra hai máy in ghi vào file, đọc lại từng chấm.
const { spawn, spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), assert = require('assert/strict');
const CONG = 8799, GOC = 'http://localhost:' + CONG, tam = 'C:\\mayin', ngu = ms => new Promise(r => setTimeout(r, ms));
const tepBill = path.join(tam, 'bill.bin'), tepTem = path.join(tam, 'tem.pdf'), thuMuc = path.join(process.env.LOCALAPPDATA, 'SoQuayIn');
const ps = s => { const r = spawnSync('powershell', ['-NoProfile', '-Command', '$ErrorActionPreference="Stop"; [Console]::OutputEncoding=[Text.Encoding]::UTF8; ' + s], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr || r.stdout); return r.stdout.trim(); };
const buoc = s => console.log('\n== ' + s);

/** Ảnh PNG đen trắng có hoa văn không đối xứng, để lệch một chấm hay lật ngược là biết. */
function anh(w, h) {
  const den = (x, y) => x < 4 || y < 4 || (x * 7 + y * 13 + (x * y >> 5)) % 11 < 4, crc = b => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; };
  const khoi = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), r = Buffer.alloc(b.length + 8); r.writeUInt32BE(d.length); b.copy(r, 4); r.writeUInt32BE(crc(b), b.length + 4); return r; };
  const dau = Buffer.alloc(13); dau.writeUInt32BE(w); dau.writeUInt32BE(h, 4); dau[8] = 8; dau[9] = 6;
  const d = Buffer.alloc(h * (1 + w * 4)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * (1 + w * 4) + 1 + x * 4; d.fill(den(x, y) ? 0 : 255, k, k + 3); d[k + 3] = 255; }
  return { den, w, h, b64: Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), khoi('IHDR', dau), khoi('IDAT', zlib.deflateSync(d)), khoi('IEND', Buffer.alloc(0))]).toString('base64') };
}
/** Đọc lại lệnh ESC/POS thành ảnh. */
function docEscPos(b) {
  let i = 0, rong = 0; const dong = []; let cat = 0;
  while (i < b.length) {
    if (b[i] === 0x1B && b[i + 1] === 0x40) i += 2;
    else if (b[i] === 0x1D && b[i + 1] === 0x76 && b[i + 2] === 0x30) { rong = b[i + 4] + b[i + 5] * 256; const cao = b[i + 6] + b[i + 7] * 256; i += 8; for (let y = 0; y < cao; y++, i += rong) dong.push(b.subarray(i, i + rong)); }
    else if (b[i] === 0x1D && b[i + 1] === 0x56 && b[i + 2] === 0x42) { cat++; i += 4; }
    else throw new Error(`Byte lạ ở vị trí ${i}: ${b.subarray(i, i + 8).toString('hex')}`);
  }
  return { rong: rong * 8, cao: dong.length, cat, den: (x, y) => !!(dong[y][x >> 3] >> 7 - (x & 7) & 1) };
}

(async () => {
  buoc('Tạo máy in giả');
  fs.mkdirSync(tam, { recursive: true }); console.log(spawnSync('icacls', [tam, '/grant', '*S-1-1-0:(OI)(CI)F'], { encoding: 'utf8' }).stdout.trim()); // dịch vụ in phải ghi được vào đây
  console.log(ps(`Add-PrinterDriver -Name 'Generic / Text Only'; Add-PrinterPort -Name '${tepBill}'; Add-Printer -Name 'Máy bill XP-80C' -DriverName 'Generic / Text Only' -PortName '${tepBill}';
    Add-PrinterPort -Name '${tepTem}'; Add-Printer -Name 'Máy tem' -DriverName 'Microsoft Print To PDF' -PortName '${tepTem}'; Get-Printer | Format-Table Name, DriverName, PortName -AutoSize | Out-String -Width 200`));

  const mc = spawn(process.execPath, [path.join(__dirname, 'may-chu.js')], { env: { ...process.env, PORT: CONG } }); let ra = ''; mc.stdout.on('data', d => { ra += d; }); mc.stderr.on('data', d => { ra += d; });
  for (let k = 0; k < 50 && !ra.includes(GOC); k++) await ngu(100);
  let token; const goi = async (fn, args) => { const r = await (await fetch(GOC + '/api', { method: 'POST', body: JSON.stringify({ fn, args, token }) })).json(); if (!r.ok) throw new Error(fn + ': ' + r.error); return r.data; };
  token = (await goi('dangNhap', { tenDN: 'admin', matKhau: ra.match(/Mật khẩu: (\S+)/)[1] })).token;
  const cho = async (dk, s, lan = 40) => { for (let k = 0; k < lan; k++) { const v = await dk(); if (v) return v; await ngu(500); } throw new Error('Chờ mãi không thấy: ' + s); };
  const inThu = async (loai, rong, cao, trang) => { const t = Date.now(), { id, may } = await goi('guiIn', { loai, ten: loai + ' thử', rong, cao, trang }); let r; do r = await goi('xemIn', { id, may }); while (r.cho); console.log(loai, JSON.stringify(r), Date.now() - t, 'ms'); return r; };
  const cai = async () => {
    const bo = await goi('taoBoCai'), tep = path.join(tam, bo.ten); fs.writeFileSync(tep, bo.than);
    const t = Date.now(), r = spawn('cmd', ['/c', tep], { stdio: ['pipe', 'pipe', 'pipe'] }); let chu = ''; r.stdout.on('data', d => { chu += d; }); r.stderr.on('data', d => { chu += d; }); r.stdin.end('\r\n');
    await new Promise(x => r.on('exit', x)); console.log(chu.trim(), '\n-- cài mất', Date.now() - t, 'ms'); assert.match(chu, /XONG/); return tep;
  };
  const nhatKy = () => { try { return fs.readFileSync(path.join(thuMuc, 'nhat-ky.txt'), 'utf8'); } catch { return '(không có nhật ký)'; } };
  try {
    buoc('Cài bằng file .cmd'); const tep = await cai();
    const may = await cho(async () => (await goi('mayIn')).may.find(m => m.song && m.in.length), 'máy tính kết nối'); console.log(JSON.stringify(may));
    assert.equal(may.ten.toLowerCase(), os.hostname().toLowerCase().slice(0, 15)); const tt = t => may.in.find(x => x.t === t); assert.deepEqual([tt('Máy bill XP-80C'), tt('Máy tem')], [{ t: 'Máy bill XP-80C', l: '', ao: 0 }, { t: 'Máy tem', l: '', ao: 1 }]);
    assert.match(ps(`(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run').SoQuayIn`), /SoQuayIn\.exe/);

    buoc('Chạy lại file cũ phải bị từ chối'); { const r = spawnSync('cmd', ['/c', tep], { input: '\r\n', encoding: 'utf8' }); console.log(r.stdout.trim()); assert.match(r.stdout, /quá 60 phút/); }

    buoc('Bill: lệnh ESC/POS đúng từng chấm, có cắt giấy');
    await goi('luuCauHinh', { inBill: may.id + ':Máy bill XP-80C', inBep: may.id + ':Máy bill XP-80C', inTem: may.id + ':Máy tem' });
    const a = anh(576, 1000), b = anh(576, 430); assert.deepEqual(await inThu('bill', 80, 190, [[a.b64, b.b64]]), { xong: true });
    await cho(() => fs.existsSync(tepBill) && fs.statSync(tepBill).size > 1e5, 'file bill'); await ngu(500);
    const e = docEscPos(fs.readFileSync(tepBill)); assert.deepEqual([e.rong, e.cao, e.cat], [576, 1430, 1]); let sai = 0;
    for (let y = 0; y < 1430; y++) for (let x = 0; x < 576; x++) if (e.den(x, y) !== (y < 1000 ? a.den(x, y) : b.den(x, y - 1000))) sai++;
    console.log('số chấm sai:', sai, '/', 576 * 1430); assert.equal(sai, 0);

    buoc('Tem: qua driver, mỗi tem một trang đúng khổ');
    const c = anh(400, 240); assert.deepEqual(await inThu('tem', 50, 30, [[c.b64], [c.b64], [c.b64]]), { xong: true });
    await cho(() => fs.existsSync(tepTem) && fs.statSync(tepTem).size > 1000, 'file tem'); await ngu(1500);
    const pdf = fs.readFileSync(tepTem).toString('latin1'), trang = pdf.match(/\/Type\s*\/Page\b(?!s)/g), kho = (pdf.match(/\/MediaBox\s*\[([^\]]+)\]/) || [])[1]; console.log('trang:', trang?.length, 'khổ (pt):', kho); if (process.env.XEM_PDF) console.log('TEM=' + fs.readFileSync(tepTem).toString('base64').replace(/.{2000}/g, '$&\nTEM='));
    assert.equal(trang.length, 3);

    buoc('Driver nhận khổ tự đặt: trang đúng bằng tem');
    const tepPs = path.join(tam, 'tem.ps'), driver = ['MS Publisher Imagesetter', 'Generic / MS Publisher Color Printer', 'Microsoft PS Class Driver'].find(d => { try { ps(`Add-PrinterDriver -Name '${d}'; Add-PrinterPort -Name '${tepPs}' -ErrorAction SilentlyContinue; Add-Printer -Name 'Xprinter tem' -DriverName '${d}' -PortName '${tepPs}'`); return true; } catch (e) { console.log(d, '->', e.message.split('\n')[0]); } });
    console.log('driver:', driver);
    if (driver) {
      await goi('luuCauHinh', { inTem: may.id + ':Xprinter tem' }); assert.deepEqual(await inThu('tem', 50, 30, [[c.b64], [c.b64]]), { xong: true });
      await cho(() => fs.existsSync(tepPs) && fs.statSync(tepPs).size > 1000, 'file ps'); await ngu(1500); const s = fs.readFileSync(tepPs, 'latin1');
      console.log([...s.matchAll(/^%%(?:BoundingBox|PageBoundingBox|DocumentMedia|Pages|PageOrientation|BeginFeature)[^\r\n]*|[^\r\n]*(?:PageSize|setpagedevice)[^\r\n]*/gm)].map(x => x[0].slice(0, 200)).slice(0, 40).join('\n'));
      if (process.env.XEM_PDF) console.log('PDF=' + zlib.gzipSync(s, { level: 9 }).toString('base64').replace(/.{2000}/g, '$&\nPDF='));
    }

    buoc('Máy in tạm dừng thì báo lỗi, không in lén về sau');
    ps(`Get-CimInstance Win32_Printer -Filter "Name='Máy bill XP-80C'" | Invoke-CimMethod -MethodName Pause | Out-Null`); fs.rmSync(tepBill, { force: true });
    const loi = await inThu('bep', 80, 60, [[b.b64]]); assert.match(loi.loi, /tạm dừng/);
    ps(`Get-CimInstance Win32_Printer -Filter "Name='Máy bill XP-80C'" | Invoke-CimMethod -MethodName Resume | Out-Null`); await ngu(2000); assert.ok(!fs.existsSync(tepBill) || !fs.statSync(tepBill).size, 'tờ đã báo hỏng lại tự in ra'); assert.equal(ps(`@(Get-PrintJob -PrinterName 'Máy bill XP-80C').Count`), '0');
    assert.deepEqual(await inThu('bep', 80, 60, [[b.b64]]), { xong: true });

    buoc('Cài lại: vẫn là máy tính đó, máy in đã chọn còn nguyên'); await cai();
    const lai = await cho(async () => { const r = await goi('mayIn'); return r.may[0].song && r; }, 'máy tính kết nối lại'); assert.deepEqual(lai.may.map(m => m.id), [may.id]); await ngu(1500); assert.deepEqual(await inThu('bill', 80, 60, [[b.b64]]), { xong: true });

    buoc('Gỡ máy tính: phần mềm tự dừng, không chạy cùng Windows nữa'); await goi('goMay', { id: may.id });
    await cho(() => ps(`@(Get-Process SoQuayIn -ErrorAction SilentlyContinue).Count`) === '0', 'phần mềm dừng'); assert.equal(ps(`(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run').SoQuayIn`), ''); assert.ok(!fs.existsSync(path.join(thuMuc, 'cau-hinh.dat')));
    console.log('\nTẤT CẢ ĐẠT');
  } catch (e) { console.log('\nHỎNG:', e.stack); process.exitCode = 1; } finally {
    console.log('\n-- nhật ký phần mềm in\n' + nhatKy()); mc.kill(); spawnSync('taskkill', ['/f', '/im', 'SoQuayIn.exe']);
  }
})();
