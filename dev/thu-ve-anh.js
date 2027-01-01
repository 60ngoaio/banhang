// Vẽ bill thành ảnh trên Safari (WebKit) và Chrome rồi so: đúng khổ, mã QR đúng từng ô, chữ nằm cùng chỗ.
const { spawn } = require('child_process'), path = require('path'), assert = require('assert/strict'), pw = require('playwright');
const CONG = 8798, GOC = 'http://localhost:' + CONG;
(async () => {
  const mc = spawn(process.execPath, [path.join(__dirname, 'may-chu.js')], { env: { ...process.env, PORT: CONG } }); let ra = ''; mc.stdout.on('data', d => { ra += d; });
  while (!ra.includes(GOC)) await new Promise(r => setTimeout(r, 100));
  const api = async (fn, args, token) => (await (await fetch(GOC + '/api', { method: 'POST', body: JSON.stringify({ fn, args, token }) })).json()).data;
  const { token } = await api('dangNhap', { tenDN: 'admin', matKhau: ra.match(/Mật khẩu: (\S+)/)[1] });
  await api('luuCauHinh', { tenQuan: 'Quán Thử Đẹp', diaChi: '12 Đường Mẫu, Phường Thử', dienThoai: '0900 000 000', wifi: 'matkhau', loiCam: 'Cảm ơn quý khách – Hẹn gặp lại!', nganHang: '970436', soTk: '0123456789', tenTk: 'NGUYEN VAN THU' }, token);
  const kq = {};
  for (const ten of ['chromium', 'webkit']) {
    const b = await pw[ten].launch(), { defaultBrowserType, ...may } = pw.devices['iPhone 13'], p = await (await b.newContext(may)).newPage(), loi = []; p.on('pageerror', e => loi.push(e.message));
    await p.goto(GOC); await p.evaluate(t => localStorage.setItem('sq_token', t), token); await p.reload(); await p.waitForSelector('.luoiban');
    kq[ten] = await p.evaluate(async () => {
      const mon = [{ ten: 'Cà phê sữa', dvt: 'Ly', gia: 22000, sl: 2, tc: 'Đá', tp: ['Kem muối'], gc: '' }], o = { so: '001', ban: '1', mon, tong: 44000, giam: 0, thanhTien: 44000, khachDua: 44000, tienThoi: 0, hinhThuc: 'Tiền mặt', thuLuc: '2027-01-02 08:00:00' };
      S.dm.cauHinh.inBill = S.dm.cauHinh.inTem = 'x:y'; const gui = []; // chặn lệnh gửi để lấy ảnh
      Object.defineProperty(google.script, 'run', { get() { let ok; const r = { withSuccessHandler(f) { ok = f; return r; }, withFailureHandler() { return r; }, api(s) { const yc = JSON.parse(s); if (yc.fn === 'guiIn') gui.push(yc.args); ok(JSON.stringify({ ok: true, data: yc.fn === 'guiIn' ? { id: 'a', may: 'b' } : { xong: true } })); } }; return r; } });
      await inGiay(giayBill(o), 'bill', 'bill'); await inTem(o, mon);
      const diem = async s => { const a = new Image(); a.src = 'data:image/png;base64,' + s; await a.decode(); const v = document.createElement('canvas'); v.width = a.width; v.height = a.height; const c = v.getContext('2d'); c.drawImage(a, 0, 0); const d = c.getImageData(0, 0, a.width, a.height).data, den = []; for (let y = 0; y < a.height; y++) { let n = ''; for (let x = 0; x < a.width; x++) n += d[(y * a.width + x) * 4] < 128 ? 1 : 0; den.push(n); } return den; };
      return { bill: await diem(gui[0].trang[0][0]), tem: await diem(gui[1].trang[0][0]), soTem: gui[1].trang.length, qr: bangQr(noiDungQr(S.dm.cauHinh, o.thanhTien, chuNganHang(o.so + ' ' + S.dm.cauHinh.tenQuan, 25))).map(h => h.map(x => x ? 1 : 0).join('')) };
    });
    assert.deepEqual(loi, []); await b.close();
    const { bill, qr, tem, soTem } = kq[ten], n = qr.length, dong = bill.findIndex((h, y) => { const x = h.indexOf('1'.repeat(35)); return x > 100 && bill[y + 5]?.[x + 6] === '0' && h.slice(x + 35, x + 40) === '00000' && y > 600; }), x0 = bill[dong].indexOf('1'.repeat(35));
    let sai = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (bill[dong + y * 5 + 2][x0 + x * 5 + 2] !== qr[y][x]) sai++;
    console.log(ten, 'bill', bill[0].length + 'x' + bill.length, '| tem', tem[0].length + 'x' + tem.length, 'x', soTem, '| mã QR sai', sai, '/', n * n, 'ô'); assert.deepEqual([bill[0].length, tem[0].length, tem.length, soTem, sai], [576, 400, 240, 2, 0]);
  }
  // so vị trí chữ: mỗi ô 8x8 chấm có mực ở bản này thì bản kia cũng phải có mực ở ngay đó hoặc ô bên cạnh
  for (const k of ['bill', 'tem']) {
    const o = d => { const r = new Set(); d.forEach((h, y) => { for (let x = 0; x < h.length; x++) if (h[x] === '1') r.add((x >> 3) + ',' + (y >> 3)); }); return r; }, a = o(kq.chromium[k]), b = o(kq.webkit[k]);
    const le = (p, q) => [...p].filter(s => { const [x, y] = s.split(',').map(Number); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (q.has((x + i) + ',' + (y + j))) return false; return true; }).length;
    console.log(k, 'số ô lệch giữa Safari và Chrome:', le(a, b) + le(b, a), '/', a.size + b.size); assert.ok((le(a, b) + le(b, a)) / (a.size + b.size) < .01);
  }
  if (process.env.XEM) for (const t in kq) console.log('ANH=' + t + '=' + require('zlib').gzipSync(kq[t].bill.join('\n')).toString('base64'));
  mc.kill(); console.log('TẤT CẢ ĐẠT');
})().catch(e => { console.log(e.stack.slice(0, 1500)); process.exit(1); });
