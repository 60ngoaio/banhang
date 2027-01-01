// ---------- in thẳng ra máy in ----------
// Tờ in vẫn là HTML như khi in qua trình duyệt. Ở đây nó được vẽ lại thành ảnh đen trắng đúng 8 chấm mỗi mm
// (máy in nhiệt 203 dpi), gửi lên máy chủ, rồi phần mềm trên máy tính ở quầy lấy về đưa ra máy in.
const CHAM = 8, TL = CHAM * 25.4 / 96, LOAI_IN = { bill: 'Bill', bep: 'Bep', tem: 'Tem' };
const coMay = loai => !!S.dm.cauHinh['in' + LOAI_IN[loai]];

/** Vẽ một phần tử đã có bố cục lên canvas: chữ, đường kẻ, ảnh, mã QR. goc là góc trên trái của tờ giấy, tính bằng px màn hình. */
function veLen(c, goc, el) {
  const X = v => (v - goc.x) * TL, Y = v => (v - goc.y) * TL, cs = getComputedStyle(el), r = el.getBoundingClientRect();
  if (cs.display === 'none' || !r.width) return;
  if (el.tagName === 'IMG') return void c.drawImage(el, X(r.left), Y(r.top), r.width * TL, r.height * TL);
  if (el.tagName === 'svg') {
    const vb = el.viewBox.baseVal; let tl = r.width * TL / vb.width, x = X(r.left), y = Y(r.top);
    if (el.classList.contains('qr')) { tl = Math.max(1, Math.round(tl)); x = Math.round(x); y = Math.round(y); } // mỗi ô mã QR phải tròn số chấm
    c.save(); c.translate(x, y); c.scale(tl, tl);
    for (const n of el.children) {
      const k = getComputedStyle(n);
      if (n.tagName === 'path') c.fill(new Path2D(n.getAttribute('d')));
      else if (n.tagName === 'line') { c.lineCap = k.strokeLinecap; c.lineWidth = parseFloat(k.strokeWidth); c.setLineDash(k.strokeDasharray.split(/[\s,]+/).map(parseFloat).filter(v => v >= 0)); c.beginPath(); c.moveTo(n.x1.baseVal.value, n.y1.baseVal.value); c.lineTo(n.x2.baseVal.value, n.y2.baseVal.value); c.stroke(); }
    }
    return void c.restore();
  }
  for (const [canh, ngang, cuoi] of [['Top', 1, 0], ['Bottom', 1, 1], ['Left', 0, 0], ['Right', 0, 1]]) {
    const kieu = cs[`border${canh}Style`], day = parseFloat(cs[`border${canh}Width`]);
    if (kieu === 'none' || !day) continue;
    const w = Math.max(1, Math.round(day * TL)), dau = Math.round(ngang ? X(r.left) : Y(r.top)), het = Math.round(ngang ? X(r.right) : Y(r.bottom)), moc = Math.round(ngang ? Y(cuoi ? r.bottom : r.top) : X(cuoi ? r.right : r.left)) - (cuoi ? w : 0);
    const ke = (tu, dai, lui, rong) => ngang ? c.fillRect(tu, moc + lui, dai, rong) : c.fillRect(moc + lui, tu, rong, dai);
    if (kieu === 'double') { const m = Math.max(1, Math.round(w / 3)); ke(dau, het - dau, 0, m); ke(dau, het - dau, w - m, m); }
    else if (kieu === 'dashed' || kieu === 'dotted') { const d = kieu === 'dashed' ? w * 3 : w, h = kieu === 'dashed' ? w * 2 : w; for (let t = dau; t < het; t += d + h) ke(t, Math.min(d, het - t), 0, w); }
    else ke(dau, het - dau, 0, w);
  }
  const cat = cs.overflowX !== 'visible';
  if (cat) { c.save(); c.beginPath(); c.rect(X(r.left), Y(r.top), r.width * TL, r.height * TL); c.clip(); }
  for (const n of el.childNodes) if (n.nodeType === 1) veLen(c, goc, n); else if (n.nodeType === 3) veChu(c, n, cs, X, Y);
  if (cat) c.restore();
}
/** Vẽ từng từ đúng chỗ trình duyệt đã xếp. Từ dài bị ngắt giữa chừng thì vẽ từng chữ cái. */
function veChu(c, n, cs, X, Y) {
  const g = document.createRange(), hoa = s => cs.textTransform === 'uppercase' ? s.toUpperCase() : s;
  c.font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize) * TL}px ${cs.fontFamily}`; c.textBaseline = 'alphabetic';
  const ve = (tu, den) => {
    g.setStart(n, tu); g.setEnd(n, den);
    const o = [...g.getClientRects()].filter(r => r.width), s = n.data.slice(tu, den); if (!o.length) return;
    const chu = o.length > 1 || parseFloat(cs.letterSpacing) ? [...s.matchAll(/.[\u0300-\u036f]*/gsu)] : [];
    if (chu.length > 1) return chu.forEach(k => ve(tu + k.index, tu + k.index + k[0].length));
    const m = c.measureText('Ấg'), len = m.fontBoundingBoxAscent, xuong = m.fontBoundingBoxDescent;
    c.fillText(hoa(s), X(o[0].left), Y(o[0].top) + o[0].height * TL * len / (len + xuong));
  };
  for (const t of n.data.matchAll(/\S+/g)) ve(t.index, t.index + t[0].length);
}
/** Ảnh PNG đen trắng của một tờ, tính bằng chấm. Tờ dài được cắt thành nhiều mảnh vì điện thoại giới hạn cỡ canvas. */
function chup(el, goc, rong, cao) {
  const MANH = 2400, ra = [];
  for (let y = 0; y < cao; y += MANH) {
    const v = document.createElement('canvas'), h = Math.min(MANH, cao - y); v.width = rong; v.height = h;
    const c = v.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#fff'; c.fillRect(0, 0, rong, h); c.fillStyle = c.strokeStyle = '#000'; c.translate(0, -y);
    veLen(c, goc, el);
    const d = c.getImageData(0, 0, rong, h), a = d.data;
    for (let k = 0; k < a.length; k += 4) { a[k] = a[k + 1] = a[k + 2] = a[k] * .3 + a[k + 1] * .59 + a[k + 2] * .11 < 150 ? 0 : 255; a[k + 3] = 255; }
    c.putImageData(d, 0, 0); ra.push(v.toDataURL('image/png').split(',')[1]);
  }
  return ra;
}

/** Dựng tờ giấy ngoài màn hình để đo và vẽ. Đợi phông chữ và logo, nhưng mạng chậm thì cũng chỉ đợi 3 giây. */
async function dungGiay(to) {
  const nho = S.dm.cauHinh.khoGiay === '58', thu = document.createElement('div');
  thu.style.setProperty('--kho', nho ? '48mm' : '72mm'); thu.className = 'thutem'; thu.innerHTML = to; document.body.append(thu);
  const phong = $('.tobill', thu) ? ['400 12px Inter', '700 12px Inter', '700 12px "Barlow Condensed"', 'italic 400 14px Lora'] : [];
  await Promise.race([Promise.all([...phong.map(p => document.fonts.load(p, thu.textContent)), ...$$('img', thu).map(x => x.decode())]).catch(() => {}), new Promise(r => setTimeout(r, 3000))]);
  return { thu, rong: nho ? 58 : 80, inDuoc: nho ? 48 : 72 };
}
// trang không bao giờ thấp hơn bề rộng, nếu không máy in tưởng là giấy nằm ngang và xoay chữ
const khoTrang = (rong, cao) => Math.max(rong + 1, Math.ceil(cao) + 2);

let hangIn = Promise.resolve();
/** In lần lượt qua trình duyệt: lệnh sau đợi lệnh trước xong, để hai tờ bấm liền nhau không ghi đè lên nhau. lay() trả về nội dung cần in. */
const inRa = lay => { hangIn = hangIn.then(async () => { $('#in').innerHTML = await lay(); await new Promise(r => setTimeout(r, 60)); window.print(); }).catch(e => console.error(e)); return hangIn; };
/** In một tờ giấy cuộn. Chưa chọn máy in cho loại này thì in qua trình duyệt: trang dài đúng bằng nội dung để tờ dài không bị ngắt. */
function inGiay(to, loai, ten) {
  const quaTrang = () => inRa(async () => {
    const { thu, rong, inDuoc } = await dungGiay(to), cao = $('.to', thu).getBoundingClientRect().height * 25.4 / 96; thu.remove();
    $('#in').style.setProperty('--kho', inDuoc + 'mm');
    return `<style>@page { size: ${rong}mm ${khoTrang(rong, cao)}mm; margin: 0; }</style>${to}`;
  });
  if (!coMay(loai)) return quaTrang();
  return guiMay(loai, ten, async () => {
    const { thu, rong, inDuoc } = await dungGiay(to), el = $('.to', thu), r = el.getBoundingClientRect();
    try { return { rong, cao: khoTrang(rong, r.height * 25.4 / 96), trang: [chup(el, { x: r.left - (inDuoc * 96 / 25.4 - r.width) / 2, y: r.top }, inDuoc * CHAM, Math.ceil(r.height * TL))] }; } finally { thu.remove(); }
  }, quaTrang);
}

// Tem dán ly: mỗi ly một tem, khổ tem và nhóm món cần tem chọn ở trang Máy in.
const khoTem = () => [Number(S.dm.cauHinh.temRong) || 50, Number(S.dm.cauHinh.temCao) || 30];
/** Món này có in tem không. Chưa chọn nhóm nào nghĩa là món nào cũng in. */
const canTem = m => { const n = S.dm.cauHinh.nhomTem; return !n || n.split(', ').includes(S.dm.sanPham.find(s => s.id === m.sp)?.nhom); };
function inTem(o, ds) {
  const [rong, cao] = khoTem(), thu = document.createElement('div'), tam = []; thu.className = 'thutem'; document.body.append(thu);
  for (const m of ds) {
    const sl = Math.max(1, m.sl), phu = [m.tc, ...(m.tp || [])].filter(Boolean).join(', ');
    const tem = (k, co) => `<div class="tem" style="width:${rong}mm;height:${cao - .2}mm;font-size:${co}mm"><div class="dau"><b>${o.ban ? esc(chuBan(o.ban, 'Bàn')) : ''}</b><b>${sl > 1 ? k + '/' + sl : ''}</b></div>
    <div class="giua1"><div><b class="ten">${esc(m.ten)}</b>${phu ? `<div>${esc(phu)}</div>` : ''}${m.gc ? `<div><i>Ghi chú: ${esc(m.gc)}</i></div>` : ''}</div></div><div class="cuoi"><span>${o.so ? 'HĐ: ' + esc(o.so) : ''}</span><span>${esc(m.luc || ngayGio().slice(-8, -3))}</span></div></div>`;
    // thu nhỏ chữ dần tới khi mọi thứ nằm gọn trong tem
    let co = Math.min(cao * .15, rong * .09, 6);
    for (; co > 1.5; co -= .1) { thu.innerHTML = tem(sl, co.toFixed(1)); const g = $('.giua1', thu); if (g.scrollHeight <= g.clientHeight && g.scrollWidth <= g.clientWidth) break; }
    for (let k = 1; k <= sl; k++) tam.push(tem(k, co.toFixed(1)));
  }
  thu.remove();
  const quaTrang = () => inRa(() => `<style>@page { size: ${rong}mm ${cao}mm; margin: 0; }</style>${tam.join('')}`);
  if (!coMay('tem')) return quaTrang();
  return guiMay('tem', ds.length > 1 ? 'tem HĐ ' + o.so : 'tem ' + ds[0].ten, () => {
    thu.innerHTML = tam.join(''); document.body.append(thu);
    try { return { rong, cao, trang: $$('.tem', thu).map(el => { const r = el.getBoundingClientRect(); return chup(el, { x: r.left, y: r.top }, rong * CHAM, cao * CHAM); }) }; } finally { thu.remove(); }
  }, quaTrang);
}

/** Gửi tờ in tới máy tính ở quầy rồi chờ báo kết quả. Hỏng thì hiện popup cho in lại, vì bill đã thu tiền không bấm in lại ở Trang chủ được. */
async function guiMay(loai, ten, ve, quaTrang) {
  let viec;
  const gui = async () => {
    let daGui = false;
    try {
      viec = viec || { loai, ten, ...await ve() };
      const { id, may } = await goi('guiIn', viec); daGui = true;
      for (let hut = 0; ;) {
        let r; try { r = await goi('xemIn', { id, may }); } catch (e) { if (e.code || ++hut > 3) throw e; await new Promise(x => setTimeout(x, 1500)); continue; }
        if (r.xong) return true;
        if (r.loi) throw new Error(r.loi);
      }
    } catch (e) {
      if (e.code === 'DANG_NHAP') return false;
      const d = hop(`Chưa in được ${ten}`, `<p class="nhat">${esc(daGui && !e.message.startsWith('Máy') && !e.message.startsWith('Lệnh') ? 'Chưa biết giấy đã ra chưa. ' + e.message : e.message)}</p>`,
        '<button type="button" class="nut chinh" data-lai>In lại</button><button type="button" class="nut" data-trang>In qua trình duyệt</button><button type="button" class="nut" data-dong>Bỏ qua</button>', { lop: 'giua', dau: '!', giu: true });
      d.classList.add('tin', 'hong', 'honin'); d.setAttribute('role', 'alertdialog');
      $('[data-lai]', d).onclick = () => { d.close(); gui(); };
      $('[data-trang]', d).onclick = () => { d.close(); quaTrang(); };
      return false;
    }
  };
  return gui();
}

// ---------- trang Máy in ----------
let MI = null; // { ban, may: [{ id, ten, song, ban, in: [{ t, l, ao }] }] }
const DONG_IN = [
  ['bill', 'bill', 'Hóa đơn', 'In khi bấm In bill và khi in lại hóa đơn (có mã QR chuyển khoản ở cuối)'],
  ['bep', 'lua', 'Phiếu pha chế', 'In khi bấm Pha chế. Quán có 1 máy in thì chọn cùng máy với hóa đơn'],
  ['tem', 'nhan', 'Tem dán ly', 'Mỗi ly 1 tem, in bằng nút máy in cạnh từng món và ở mục Chờ phục vụ']
];
const KIEU_IN = [['', 'Tự động (khuyên dùng)'], ['tho', 'Gửi thẳng, tự cắt giấy'], ['driver', 'Qua driver Windows']], KHO_TEM = ['50x30', '40x30', '35x22', '60x40', '70x50'];
/** Tình trạng máy in đang chọn: [kiểu màu, chữ]. */
function ttMayIn(loai) {
  const v = S.dm.cauHinh['in' + LOAI_IN[loai]]; if (!v) return ['', 'In qua cửa sổ in của trình duyệt'];
  const m = MI.may.find(x => v.startsWith(x.id + ':')), p = m?.in.find(x => m.id + ':' + x.t === v);
  if (!m) return ['hong', 'Máy tính này đã gỡ, bạn chọn lại'];
  if (!m.song) return ['hong', `Máy tính ${m.ten} đang tắt hoặc mất mạng`];
  if (!p) return ['hong', 'Không thấy máy in này trên máy tính'];
  return p.l ? ['hong', p.l] : p.ao ? ['ao', 'Máy in ảo, không ra giấy'] : ['tot', 'Sẵn sàng'];
}
function chonMayIn(loai) {
  const v = S.dm.cauHinh['in' + LOAI_IN[loai]], co = MI.may.some(m => m.in.some(p => m.id + ':' + p.t === v));
  return `<select data-n="chonMayIn" data-k="in${LOAI_IN[loai]}" aria-label="Máy in"><option value="">Chưa chọn (in qua trình duyệt)</option>${v && !co ? `<option value="${esc(v)}" selected>${esc(v.slice(v.indexOf(':') + 1))}</option>` : ''}${MI.may.filter(m => m.in.length).map(m => { const o = luaChon(m.in.map(p => [m.id + ':' + p.t, p.t]), v); return MI.may.length > 1 ? `<optgroup label="${esc(m.ten)}">${o}</optgroup>` : o; }).join('')}</select>`;
}
VE.mayin = () => {
  if (!MI) { $('main').innerHTML = '<h1 class="an1">Máy in</h1><section class="bang"><div class="ruotbang" id="khungMi"><div class="cho">Đang tải…</div></div></section>'; return void taiMi(); }
  const c = S.dm.cauHinh, kho = khoTem().join('x'), nhom = c.nhomTem ? c.nhomTem.split(', ') : [], cu = MI.may.some(m => m.ban && m.ban !== MI.ban);
  const oKieu = k => `<label>Kiểu in <select data-n="chonMayIn" data-k="kieu${k}">${luaChon(KIEU_IN, c['kieu' + k])}</select></label>`;
  const them = {
    bill: `<label>Khổ giấy <select data-n="chonMayIn" data-k="khoGiay">${luaChon([['80', '80 mm'], ['58', '58 mm']], c.khoGiay)}</select></label>${c.inBill ? oKieu('Bill') : ''}`,
    bep: c.inBep ? oKieu('Bep') : '',
    tem: `<label>Khổ tem <select data-n="chonKhoTem">${luaChon([...new Set([...KHO_TEM, kho])].concat([['khac', 'Khổ khác…']]), kho)}</select> mm</label><span class="ol">Nhóm món in tem: <button type="button" class="nut vienx gon" data-a="nhomTem">${esc(nhom.length ? (nhom.length > 2 ? nhom.length + ' nhóm' : nhom.join(', ')) : 'Tất cả món')}${i('but')}</button></span><label class="gat"><input type="checkbox" data-n="temTuDong"${c.temTuDong ? ' checked' : ''}>Tự in tem khi bấm Pha chế</label>`
  };
  $('main').innerHTML = `<div class="daumi"><h1>Máy in</h1><button class="nut vuonglai" data-a="taiMi" aria-label="Tải lại" title="Tải lại">${i('moi')}</button></div>
    <section class="bang"><div class="ruotbang"><h2 class="demuc">${i('in')}Phần mềm in trên máy tính</h2>
      ${MI.may.map(m => `<div class="maytinh${m.song ? ' song' : ''}"><span class="cham1"></span><div><b>${esc(m.ten)}</b> · <b class="tt">${m.song ? 'Đang chạy' : 'Đang tắt'}</b><div class="nho nhat">${m.in.length} máy in${m.in.length ? ': ' + esc(m.in.map(p => p.t).join(', ')) : ''}${m.ban ? ' · bản ' + esc(m.ban) : ''}</div></div><button class="vuong" data-a="goMay" data-id="${esc(m.id)}" aria-label="Gỡ ${esc(m.ten)}" title="Gỡ máy tính này">${i('x')}</button></div>`).join('') || '<p class="nhat">Cài phần mềm in trên máy tính Windows nối với máy in, để bấm In bill, Pha chế hay In tem ở máy nào cũng ra giấy luôn, không hiện cửa sổ in.</p>'}
      ${cu ? '<p class="nhacmi">Phần mềm in đã có bản mới. Bạn mở app trên máy tính đó và bấm Cài lại.</p>' : ''}
      <button class="nut ${MI.may.length ? 'vienx' : 'chinh'}" data-a="taiPm">${i('taive')}${MI.may.length ? 'Cài lại / cài trên máy khác' : 'Tải phần mềm in'}</button></div></section>
    <section class="bang"><div class="ruotbang"><h2 class="demuc">${i('gach')}Phiếu nào in ra máy in nào</h2>
      ${DONG_IN.map(([k, h, ten, mo]) => { const [mau, chu] = ttMayIn(k); return `<div class="dongin"><span class="hinhin">${i(h)}</span><div class="tenin"><b>${ten}</b><div class="nho nhat">${mo}</div></div><div class="chonin">${chonMayIn(k)}<div class="ttin ${mau}">${mau ? '<span class="cham1"></span>' : ''}${esc(chu)}</div>${them[k] ? `<div class="themin">${them[k]}</div>` : ''}</div><button class="nut vienx thuin" data-a="thuIn" data-k="${k}">${i('in')}In thử</button></div>`; }).join('')}</div></section>`;
};
let dangMi = 0;
/** Hỏi tình trạng máy tính và máy in. Trang chỉ vẽ lại khi có gì đổi, để không giật lúc đang chọn. */
async function taiMi(ngam) {
  if (dangMi) return; dangMi = 1;
  try {
    const cu = MI, r = await goi('mayIn'); if (S.trang !== 'mayin') return;
    MI = r;
    if (JSON.stringify(cu) !== JSON.stringify(r)) giuCho(VE.mayin);
    const moi = cu && r.may.find(m => m.song && !cu.may.some(x => x.id === m.id && x.song)), cho = $('dialog.taipm');
    if (moi && cho) { cho.close(); bao(`Đã kết nối máy tính ${moi.ten}`, 0, S.dm.cauHinh.inBill ? '' : 'Giờ bạn chọn máy in cho từng loại phiếu.'); }
  } catch (e) { if (!ngam && $('#khungMi')) $('#khungMi').innerHTML = theLoi(e, 'taiMi'); else if (!ngam) bao(e.message, 1); } finally { dangMi = 0; }
}
setInterval(() => { if (S.toi && S.trang === 'mayin' && MI && !document.hidden) taiMi(1); }, 4000);
H.taiMi = () => taiMi();
/** Mỗi lựa chọn ở trang này lưu ngay, không cần nút Lưu. Lưu hỏng thì vẽ lại để ô chọn về giá trị cũ. */
async function luuMi(f) { const r = await lam(() => goi('luuCauHinh', f)); if (r) nhanDm(r); giuCho(VE.mayin); return !!r; }
N.chonMayIn = (v, d) => { luuMi({ [d.k]: v }); };
N.temTuDong = v => { luuMi({ temTuDong: v }); };
N.chonKhoTem = v => {
  if (v !== 'khac') { const [temRong, temCao] = v.split('x'); return void luuMi({ temRong, temCao }); }
  giuCho(VE.mayin);
  hop('Khổ tem dán ly', `<div class="luoi2">${oNhap('Rộng (mm)', 'temRong', khoTem()[0], 'inputmode="numeric" maxlength="3"')}${oNhap('Cao (mm)', 'temCao', khoTem()[1], 'inputmode="numeric" maxlength="3"')}</div>`, nutLuu(), { lop: 'hep', luu: async f => { nhanDm(await goi('luuCauHinh', f)); VE.mayin(); } });
};
H.nhomTem = () => {
  const ds = dsDm('nhom'), co = S.dm.cauHinh.nhomTem ? S.dm.cauHinh.nhomTem.split(', ') : ds;
  hop('Nhóm món in tem', nhomTich('Chọn nhóm cần dán tem', 'nhom', ds, co), nutLuu(), { lop: 'hep', luu: async f => {
    if (!f.nhom?.length) throw new Error('Bạn chọn ít nhất một nhóm.');
    nhanDm(await goi('luuCauHinh', { nhomTem: f.nhom.length === ds.length ? '' : f.nhom.join(', ') })); VE.mayin();
  } });
};
H.goMay = async d => {
  const m = MI.may.find(x => x.id === d.id);
  if (!await hoi(`Gỡ máy tính ${m.ten}?`, 'Gỡ', '<p class="nhat">Phần mềm in trên máy đó sẽ ngừng. Phiếu đang chọn máy in của máy tính này quay về in qua trình duyệt.</p>')) return;
  const r = await lam(() => goi('goMay', { id: m.id })); if (!r) return;
  nhanDm(r); MI.may = MI.may.filter(x => x.id !== m.id); VE.mayin();
};
H.taiPm = async () => {
  const r = await lam(() => goi('taoBoCai')); if (!r) return;
  const tai = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([r.than], { type: 'application/octet-stream' })); a.download = r.ten; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  tai();
  const d = hop('Tải phần mềm in', `<ol class="buoc"><li>Trình duyệt đang tải file <b>${esc(r.ten)}</b>. Nếu trình duyệt hỏi, bấm <b>Giữ lại</b>.</li><li>Mở file đó trên máy tính Windows nối với máy in. Nếu Windows hiện "Windows đã bảo vệ PC của bạn", bấm <b>Thông tin bổ sung</b> rồi <b>Vẫn chạy</b>.</li><li>Đợi chữ <b>XONG</b>. Trang này sẽ tự hiện máy tính vừa kết nối.</li></ol>
    <div class="ghichu1">${i('khoa')}<p>File chỉ dùng được 1 lần trong 60 phút. <button type="button" class="lien" data-tai>Bấm vào đây nếu chưa thấy file tải về.</button></p></div>`, '<button type="button" class="nut chinh" data-dong>Đã hiểu</button>', { giu: true });
  d.classList.add('taipm'); $('[data-tai]', d).onclick = tai;
};
/** In một tờ mẫu bằng đúng cấu hình đang chọn. */
H.thuIn = async d => {
  const mon = [{ ten: 'Cà phê sữa', dvt: 'Ly', gia: 22000, sl: 2, tc: 'Đá', tp: ['Kem muối'], gc: 'ít ngọt', luc: '' }, { ten: 'Trà sen', dvt: 'Ly', gia: 30000, sl: 1, tc: 'Ít đá', tp: [], gc: '', luc: '' }];
  const o = { so: '000', ban: 'Thử', mon, tong: 74000, giam: 0, thanhTien: 74000, khachDua: 100000, tienThoi: 26000, hinhThuc: TIEN_MAT, thuLuc: S.homNay + ' ' + ngayGio().slice(-8), ghiChu: '' };
  const r = d.k === 'bill' ? inGiay(giayBill(o), 'bill', 'bill thử') : d.k === 'bep' ? inGiay(giayBep(o, mon), 'bep', 'phiếu pha chế thử') : inTem(o, mon.slice(0, 1));
  if (coMay(d.k) && await r) bao('Đã gửi tờ in thử', 0, 'Bạn xem giấy ra có đủ chữ, có bị lệch hay mờ không.');
};
