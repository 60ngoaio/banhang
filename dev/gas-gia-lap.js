// Giả lập các dịch vụ Apps Script mà app dùng, để chạy dist/Code.gs bằng Node khi phát triển và kiểm thử.
const vm = require('vm'), crypto = require('crypto');

function taoMoiTruong(maNguon, { email = 'chu@example.com', link = 'http://localhost/exec' } = {}) {
  const dem = { doc: 0, ghi: 0 }, nhatKy = [], files = {};
  // Ô dạng "@" giữ nguyên chữ; ô khác tự đổi kiểu như Google Sheet thật.
  const vao = (v, dinhDang) => {
    if (typeof v === 'string' && v.startsWith('=')) return '#CÔNG THỨC!';
    if (dinhDang === '@') return v === null || v === undefined ? '' : String(v);
    if (typeof v === 'string' && v !== '' && !isNaN(v)) return Number(v);
    if (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v)) return new Date(v + 'T00:00:00+07:00');
    return v === null || v === undefined ? '' : v;
  };
  class Range {
    constructor(sh, r, c, nr = 1, nc = 1) {
      if (r < 1 || c < 1 || nr < 1 || nc < 1 || r + nr - 1 > sh.hang || c + nc - 1 > sh.cotToiDa) throw new Error('Vùng ô ngoài phạm vi sheet ' + sh.ten);
      Object.assign(this, { sh, r, c, nr, nc });
    }
    getValues() { dem.doc++; const a = []; for (let i = 0; i < this.nr; i++) { const d = []; for (let j = 0; j < this.nc; j++) d.push((this.sh.o[this.r + i - 1] || [])[this.c + j - 1] ?? ''); a.push(d); } return a; }
    setValues(v) {
      dem.ghi++;
      if (v.length !== this.nr || v.some(d => d.length !== this.nc)) throw new Error('Kích thước dữ liệu không khớp vùng ô');
      v.forEach((d, i) => d.forEach((x, j) => {
        if (String(x).length > 50000) throw new Error('Ô vượt 50.000 ký tự');
        const h = this.r + i - 1; (this.sh.o[h] = this.sh.o[h] || [])[this.c + j - 1] = vao(x, this.sh.dd(h, this.c + j - 1));
      }));
      return this;
    }
    setNumberFormat(f) { for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.sh.f[(this.r + i - 1) + '_' + (this.c + j - 1)] = f; return this; }
    setFontWeight() { return this; }
  }
  class Sheet {
    constructor(ten) { this.ten = ten; this.hang = 1000; this.cotToiDa = 26; this.o = []; this.f = {}; }
    dd(r, c) { return this.f[r + '_' + c]; }
    getLastRow() { for (let i = this.o.length; i > 0; i--) if ((this.o[i - 1] || []).some(x => x !== '' && x !== undefined)) return i; return 0; }
    getMaxRows() { return this.hang; }
    insertRowsAfter(r, n) { for (let i = 0; i < n; i++) for (let j = 0; j < this.cotToiDa; j++) this.f[(r + i) + '_' + j] = this.f[(r - 1) + '_' + j]; this.hang += n; }
    deleteRow(r) { dem.ghi++; this.o.splice(r - 1, 1); this.hang--; }
    getRange(...a) { return new Range(this, ...a); }
    setFrozenRows() {}
  }
  class SS {
    constructor(id) { this.id = id; this.ds = {}; }
    getId() { return this.id; } getUrl() { return 'https://docs.google.com/spreadsheets/d/' + this.id; }
    getSheetByName(t) { return this.ds[t] || null; } insertSheet(t) { return this.ds[t] = new Sheet(t); } setSpreadsheetTimeZone() {}
  }
  const gio = { lech: 0, khiNgu: null }; // lech: tua đồng hồ tới trước, khiNgu: việc xảy ra trong lúc máy chủ ngủ chờ
  const nho = {}, props = {}, phien = { active: email, effective: email };
  const bytes = b => [...b].map(x => x > 127 ? x - 256 : x);
  const ctx = {
    console: { log: s => nhatKy.push(String(s)), error: s => nhatKy.push('LỖI ' + s) },
    SpreadsheetApp: { getActiveSpreadsheet: () => null, create: () => { const s = new SS('ss' + Object.keys(files).length); return files[s.id] = s; }, openById: id => { if (!files[id]) throw new Error('Không mở được file'); return files[id]; }, flush() {} },
    CacheService: { getScriptCache: () => ({ get: k => nho[k] && nho[k].h > Date.now() + gio.lech ? nho[k].v : null, put: (k, v, s = 600) => { if (String(v).length > 102400) throw new Error('Argument too large: value'); nho[k] = { v: String(v), h: Date.now() + gio.lech + s * 1000 }; }, remove: k => { delete nho[k]; }, removeAll: a => a.forEach(k => delete nho[k]) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Session: { getActiveUser: () => ({ getEmail: () => phien.active }), getEffectiveUser: () => ({ getEmail: () => phien.effective }) },
    Utilities: {
      Charset: { UTF_8: 'utf8' }, sleep: ms => { gio.lech += ms; if (gio.khiNgu) gio.khiNgu(ms); }, getUuid: () => crypto.randomUUID(),
      computeHmacSha256Signature: (v, k) => bytes(crypto.createHmac('sha256', k).update(v, 'utf8').digest()),
      formatDate: (d, tz, f) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d).map(x => [x.type, x.value])); return f.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute).replace('ss', p.second); }
    },
    ContentService: { MimeType: { JSON: 'application/json', TEXT: 'text/plain' }, createTextOutput: s => ({ chu: s, setMimeType(k) { this.kieu = k; return this; } }) },
    ScriptApp: { getService: () => ({ getUrl: () => link }) },
    HtmlService: {}
  };
  vm.createContext(ctx);
  vm.runInContext(maNguon, ctx, { filename: 'Code.gs' });
  ctx.luc_ = () => Date.now() + gio.lech;
  return { gio, ctx, dem, nhatKy, files, props, nho, phien, goi: (fn, args, token) => JSON.parse(ctx.api(JSON.stringify({ fn, args, token }))) };
}
module.exports = taoMoiTruong;
