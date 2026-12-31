// สร้างไฟล์ PDF และ Excel ในเครื่อง ไม่ต้องใช้อินเทอร์เน็ตและไม่ส่งข้อมูลออก
// พิกัดเป็นหน่วย point ของฟอร์มต้นฉบับ (595.32 x 841.92)
const TICK = {
  type: { trauma: [451.8, 44.5], non: [497.9, 45] }, sex: { m: [331.9, 101.3], f: [360.8, 101.7] },
  avpu: { A: [30.2, 247.2], V: [126.1, 247.3], P: [30.3, 257], U: [126, 257.2] },
  pos: { flat: [200.4, 246.8], head: [308.4, 246.8], other: [200.4, 258] },
  air: { clear: [30.2, 282.1], obs: [90.3, 282.7], art: [30.2, 291.9] }, cspine: { yes: [35.4, 314.5], sus: [94.8, 314.5], no: [165.1, 314.8] },
  iA: { none: [200.8, 281.2], suction: [264.9, 282], open: [200.8, 292.5], fb: [264.9, 292.1], opa: [336.4, 292.8], ett: [200.8, 305], spine: [200.8, 338.6] },
  spine_k: { collar: [212.6, 348.7], lsb: [262, 348.7], scoop: [335.1, 348.7], ked: [212.6, 360], helmet: [262, 360.3] },
  breath: { spont: [31.7, 384.8], dysp: [105, 384.1], apnea: [31.7, 395.5], hyper: [105, 394.4] },
  trachea: { mid: [41.5, 428.3], R: [105, 428.5], L: [105, 428.5] }, subq: { yes: [32, 439.4] }, bs: { n: [41.5, 463.9], ab: [41.5, 472.9] },
  iB: { none: [200.8, 384], o2: [200.8, 394.7], bvm: [200.8, 405.3], et: [200.8, 418.2], neb: [200.8, 452], msat: [200.8, 485.2], obs: [200.8, 496.8] },
  et_k: { equal: [214.7, 428.5], care: [214.7, 440.9] },
  ga: { normal: [41, 530.8], sweat: [82.1, 530.8], cold: [127.5, 530.8], warm: [160.4, 530.8] }, cap: { le2: [102.2, 542.1], gt2: [138.2, 542.1] },
  rhythm: { full: [41, 576.1], reg: [66.2, 576.1], irr: [102.2, 576.1], abs: [140.4, 576.1] }, bleed: { yes: [32.8, 598.8] },
  iC: { none: [200.8, 519.1], cpr: [263.5, 519.3], iv: [200.7, 530.6], press: [201.1, 598.4], mvs: [334.4, 599] },
  iD: { none: [200.8, 621.7], ekgm: [200.8, 633], defib: [297, 632.6], cardio: [200.8, 644.1], ekgc: [296.8, 644.2], glu: [297.2, 655.7] },
  wound: { yes: [30.6, 712.8] }, deform: { yes: [30.6, 746.7] },
  iE: { none: [200.8, 712.8], stop: [200.8, 724.1], splint: [263.5, 724.3], wcare: [200.8, 735.2], warm: [263.7, 735.6] },
};
const REY = { R: [235.5, 246.8, 258], A: [269.9, 281.2, 326.5], B: [372.1, 383.5, 451.3], C: [508.3, 519.6, 564.7], D: [610.4, 621.7, 655.7], E: [701.5, 712.9, 746.7] };
for (const s in REY) TICK['re_' + s] = { same: [413, REY[s][0]], better: [413, REY[s][1]], other: [413, REY[s][2]] };
const PARENT = [ // กล่องหัวข้อที่ติ๊กตามเมื่อมีค่า
  ['ett_no', 212.6, 325.8], ['spo2', 31.6, 406.1], ['trachea', 32.1, 417.8], ['bs', 31.7, 450.5], ['re_B_sat', 413, 439.9], ['ga', 32.1, 519.7], ['cap', 32.1, 541.9],
  ['bp', 32.1, 553.2], ['pulse', 32.2, 564.8], ['bt', 32.8, 587.2], ['gcs', 30.6, 622.5], ['ekg', 30.6, 655.7], ['dtx', 30.6, 667.3]];
const full = ys => ys.map(y => [410, 552.6, y]);
const LINE = {
  age: [[264.3, 288, 104.8]], name: [[126.1, 251.4, 104.8]],
  s_call: [[171.1, 431.8, 126.1]], s_scene: [[162.5, 540.1, 147.6]], b_now: [[178.9, 540.1, 169], [36, 538.7, 182.4]], b_past: [[242.1, 540.1, 203.8]],
  pos_n: [[217.6, 340, 261.4]], re_R_n: [[430.1, 552.6, 261.4]],
  ett_try: [[281.8, 340.9, 318.4]], ett_no: [[258.3, 279.9, 329.8]], ett_deep: [[295.7, 340.4, 329.8]],
  rr: [[87.7, 152.5, 375.4]], bs_n: [[95.4, 171.3, 477.2], [27.2, 135.3, 488.5]],
  o2_type: [[269.5, 305.5, 398.1]], o2_rate: [[319.6, 377.5, 398.1]], bvm_rate: [[250.9, 376.1, 409.4]],
  neb_n: [[223.9, 377.5, 454.6], [197.4, 377.5, 465.9], [197.4, 268, 477.2]], re_B_sat: [[438.1, 540.3, 443.2]],
  pulse: [[54.2, 98.9, 568]], bt: [[45.6, 98.9, 590.7]], bleed_n: [[96, 171.3, 602]],
  iv_n: [[229.1, 325.6, 534.2]], iv_rate: [[338.8, 374.8, 534.2]], drugs: [[215.3, 377.5, 545.5], ...[556.8, 568, 579.4, 590.7].map(y => [197.4, 377.5, y])],
  pr_mm: [[67.8, 98.1, 636.4]], pl_mm: [[67.6, 97.8, 647.7]], ekg: [[49.6, 171.3, 659]], dtx: [[63.5, 134.1, 670.3]],
  wound_n: [[95.2, 171.3, 716.3], [27.2, 169.8, 727.5], [27.2, 169.8, 738.8]], deform_n: [[81.3, 171.3, 750.1], [27.2, 169.8, 761.4]],
  rec: [[110.3, 540.6, 778.5], [36.5, 539.1, 791], [36.5, 539.1, 803.5]], recorder: [[62.5, 323.4, 823.9]], job: [[362, 540.6, 823.9]],
};
const RE_LINE = {
  A: { better: [[431.5, 553.9, 284.6], ...full([295.8, 307.1, 318.4])], other: [[430.1, 552.6, 329.8], ...full([341.1, 352.4, 363.6])] },
  B: { better: [[431.5, 553.9, 386.8], ...full([398.1, 409.4, 420.6, 431.9])], other: [[430.1, 552.6, 454.6], ...full([465.9, 477.2, 488.5, 499.8])] },
  C: { better: [[431.5, 553.9, 522.9], ...full([534.2, 545.5, 556.8])], other: [[430.1, 552.6, 568], ...full([579.4, 590.7, 602])] },
  D: { better: [[431.5, 553.9, 625], ...full([636.4, 647.7])], other: [[430.1, 552.6, 659], ...full([670.3, 681.6, 692.9])] },
  E: { better: [[431.5, 553.9, 716.3], ...full([727.5, 738.8])], other: [[430.1, 552.6, 750.1], ...full([761.4])] },
};
const words = s => {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) return [...new Intl.Segmenter('th', { granularity: 'word' }).segment(s)].map(x => x.segment);
  return s.match(/[฀-๿][ัิ-ฺ็-๎]*|\s+|[^\s฀-๿]+/g) || [];
};
const chars = s => (typeof Intl !== 'undefined' && Intl.Segmenter) ? [...new Intl.Segmenter('th').segment(s)].map(x => x.segment) : [...s];
function wrap(g, text, widths) { // คืนบรรทัด; widths ตัวสุดท้ายใช้ซ้ำเมื่อบรรทัดเกิน
  const out = []; let cur = '';
  const w = () => widths[Math.min(out.length, widths.length - 1)];
  for (const para of text.split(/\n/)) {
    for (let tok of words(para)) {
      if (g.measureText(cur + tok).width <= w()) { cur += tok; continue; }
      if (cur.trim()) { out.push(cur.trim()); cur = ''; tok = tok.trimStart(); }
      if (g.measureText(tok).width <= w()) { cur = tok; continue; }
      for (const ch of chars(tok)) { if (g.measureText(cur + ch).width > w() && cur) { out.push(cur); cur = ''; } cur += ch; }
    }
    if (cur.trim()) out.push(cur.trim()); cur = '';
  }
  return out;
}
let formImg;
async function drawForm(v) { // v = ค่าทุกช่องรวมชื่อ/HN; คืน canvas หน้า 1 และหน้าต่อถ้าข้อความยาว
  if (!formImg) { const i = new Image(); i.src = self.FORM_SRC || 'assets/form.png'; await i.decode(); formImg = i; }
  try { await Promise.all([document.fonts.load('400 20px Sarabun', 'กA'), document.fonts.load('700 20px Sarabun', 'กA')]); } catch { }
  const K = 1654 / 595.32, INK = '#10308f', FONT = 'Sarabun,"Noto Sans Thai",Thonburi,sans-serif', over = [];
  const page = () => { const c = document.createElement('canvas'); c.width = 1654; c.height = 2339; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1654, 2339); g.scale(K, K); g.fillStyle = g.strokeStyle = INK; g.lineCap = g.lineJoin = 'round'; return [c, g]; };
  const [c1, g] = page(); g.drawImage(formImg, 0, 0, 595.32, 841.92);
  const font = (z, w = 400) => { g.font = `${w} ${z}px ${FONT}`; };
  const tick = (x, y) => { g.lineWidth = 1.3; g.beginPath(); g.moveTo(x - 2.8, y); g.lineTo(x - .8, y + 2.5); g.lineTo(x + 3.4, y - 3.4); g.stroke(); };
  const ring = (x, y, w) => { g.lineWidth = .9; g.beginPath(); g.ellipse(x, y, w, 4.6, 0, 0, 7); g.stroke(); };
  const mid = (t, x0, x1, y, z = 8) => { do font(z); while (g.measureText(t).width > x1 - x0 + 3 && (z -= .5) > 5); g.textAlign = 'center'; g.fillText(t, (x0 + x1) / 2, y - 1.2); g.textAlign = 'left'; };
  const put = (k, text, L) => {
    if (L.length === 1 && ['num', 'time'].includes(F[k].t)) return mid(text, L[0][0], L[0][1], L[0][2]);
    const W = L.map(l => l[1] - l[0] - 3); let z = 8, ls;
    do { font(z); ls = wrap(g, text, W); } while (ls.length > L.length && (z -= .5) >= 6);
    if (ls.length > L.length) { // ไม่ตัดข้อมูลทิ้ง: ใส่ฉบับเต็มในหน้า 2
      over.push([k, text]); ls = ls.slice(0, L.length); let t = ls[ls.length - 1]; const s = ' (ต่อหน้า 2)';
      while (t && g.measureText(t + s).width > W[W.length - 1]) t = chars(t).slice(0, -1).join('');
      ls[ls.length - 1] = t + s;
    }
    ls.forEach((t, i) => g.fillText(t, L[i][0] + 2, L[i][2] - 1.6));
  };
  const on = k => shown(k, v) && filled(k, v);
  for (const k in TICK) if (on(k)) for (const x of [].concat(v[k])) if (TICK[k][x]) tick(...TICK[k][x]);
  for (const [k, x, y] of PARENT) if (on(k)) tick(x, y);
  for (const k in LINE) if (on(k)) put(k, String(v[k]).trim(), LINE[k]);
  for (const s in RE_LINE) for (const [e, x] of [['_b', 'better'], ['_n', 'other']]) { const k = `re_${s}${e}`; if (on(k)) put(k, v[k].trim(), RE_LINE[s][x]); }
  if (v.t_alert) { mid(`${v.t_alert.slice(8, 10)}/${v.t_alert.slice(5, 7)}/${String(+v.t_alert.slice(0, 4) + 543).slice(2)}`, 70.5, 108, 83.3); mid(hm(v.t_alert), 122.5, 149.1, 83.3); }
  if (v.t_scene) mid(hm(v.t_scene), 207.9, 252.1, 83.3);
  if (v.t_hosp) mid(hm(v.t_hosp), 305.1, 341.1, 83.3);
  if (on('ett_time')) mid(hm(v.ett_time), 227.6, 269.3, 318.4);
  if (on('cpr_t')) mid(hm(v.cpr_t), 304.9, 340.9, 522.9);
  if (on('spo2') && +v.spo2 > 99) mid('= 100%', 82, 102, 409.4); else if (on('spo2')) mid(String(v.spo2), 58.2, 62.4, 409.4, 6.5);
  if (on('bp')) { const [a, b] = v.bp.split('/'); mid(a, 45.5, 70, 556.8); mid(b, 74.5, 98.7, 556.8); }
  if (on('gcs')) { const p = v.gcs.split('-'); mid(p[0], 77, 91.6, 625); mid(p[1], 97, 111.7, 625); mid(p[2], 119, 133.2, 625); mid(gcsSum(v.gcs), 138.5, 157, 625); }
  const RXX = { RTL: [119.3, 7.2], SL: [135, 5.2], NRTL: [148.8, 9] };
  if (v.pr_rx) ring(RXX[v.pr_rx][0], 633.6, RXX[v.pr_rx][1]);
  if (v.pl_rx) ring(RXX[v.pl_rx][0], 644.9, RXX[v.pl_rx][1]);
  if (v.trachea === 'R') ring(120.8, 429.2, 7.6); if (v.trachea === 'L') ring(137, 429.2, 6.6);
  font(8); if (v.wound === 'no') g.fillText('ไม่พบ', 98, 714.6); if (v.deform === 'no') g.fillText('ไม่พบ', 86, 748.4); if (v.bleed === 'no') g.fillText('ไม่พบ', 98, 600.3);
  if (v.name) mid(v.name.trim(), 446, 564, 102.5, 9); if (v.hn) mid(String(v.hn).trim(), 446, 564, 125.5, 10);
  const out = [c1];
  if (over.length) {
    let [c, h] = page(), y = 50; out.push(c);
    const head = () => { h.fillStyle = '#111'; h.font = `700 13px ${FONT}`; h.fillText('BTH-EMS Record: ข้อความต่อ', 40, 50); h.font = `400 10px ${FONT}`; h.fillText([v.name, v.hn && 'HN ' + v.hn, v.t_alert && 'รับแจ้ง ' + thDate(v.t_alert) + ' ' + hm(v.t_alert)].filter(Boolean).join('   '), 40, 66); y = 92; };
    head();
    for (const [k, t] of over) {
      h.font = `400 10.5px ${FONT}`; const ls = wrap(h, t, [515]);
      const title = () => { h.fillStyle = '#111'; h.font = `700 10.5px ${FONT}`; h.fillText(`${SEC_NAME[F[k].sec]}: ${F[k].l}`, 40, y); y += 16; h.fillStyle = INK; h.font = `400 10.5px ${FONT}`; };
      const next = () => { [c, h] = page(); out.push(c); head(); title(); };
      if (y > 770) { [c, h] = page(); out.push(c); head(); } title();
      for (const l of ls) { if (y > 805) next(); h.fillText(l, 40, y); y += 15; } y += 12;
    }
  }
  return out;
}
const enc = s => new TextEncoder().encode(s);
async function makePDF(v) {
  const pages = await drawForm(v), parts = [], off = []; let n = 0;
  const add = x => { const b = typeof x === 'string' ? enc(x) : x; parts.push(b); n += b.length; };
  const obj = (i, ...x) => { off[i] = n; add(`${i} 0 obj\n`); x.forEach(add); add('\nendobj\n'); };
  add('%PDF-1.4\n');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  for (let i = 0; i < pages.length; i++) {
    const a = 3 + i * 3, jpg = new Uint8Array(await (await new Promise(r => pages[i].toBlob(r, 'image/jpeg', .9))).arrayBuffer()), s = 'q 595.32 0 0 841.92 0 0 cm /I Do Q';
    obj(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.32 841.92]/Resources<</XObject<</I ${a + 1} 0 R>>>>/Contents ${a + 2} 0 R>>`);
    obj(a + 1, `<</Type/XObject/Subtype/Image/Width 1654/Height 2339/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`, jpg, '\nendstream');
    obj(a + 2, `<</Length ${s.length}>>\nstream\n${s}\nendstream`);
  }
  const x = n, N = 3 + pages.length * 3;
  add(`xref\n0 ${N}\n0000000000 65535 f \n` + Array.from({ length: N - 1 }, (_, i) => String(off[i + 1]).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${N}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

// ---------- Excel ----------
const CRC = (() => { const t = []; for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return b => { let c = ~0; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; }; })();
function zip(files) {
  const out = [], cen = []; let o = 0;
  const h = (sig, f) => { const a = new Uint8Array(f.reduce((s, x) => s + x[0], 4)), d = new DataView(a.buffer); d.setUint32(0, sig, true); let p = 4; for (const [w, x] of f) { w === 2 ? d.setUint16(p, x, true) : d.setUint32(p, x, true); p += w; } return a; };
  for (const [name, text] of files) {
    const nm = enc(name), b = enc(text), c = CRC(b), m = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x5C21], [4, c], [4, b.length], [4, b.length], [2, nm.length], [2, 0]];
    out.push(h(0x04034b50, m), nm, b); cen.push(h(0x02014b50, [[2, 20], ...m, [2, 0], [2, 0], [2, 0], [4, 0], [4, o]]), nm); o += 30 + nm.length + b.length;
  }
  const cs = cen.reduce((s, x) => s + x.length, 0);
  return [...out, ...cen, h(0x06054b50, [[2, 0], [2, 0], [2, files.length], [2, files.length], [4, cs], [4, o], [2, 0]])];
}
const xe = s => String(s).replace(/[^\t\n\r\x20-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const col = i => { let s = ''; for (i++; i; i = (i - 1) / 26 | 0) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
// sheets: [[ชื่อ, แถว[], ความกว้าง[]]]; เซลล์เป็น string, number หรือ {d:'2026-12-26T10:00'}
function makeXLSX(sheets) {
  const cell = (x, r, c) => {
    const ref = col(c) + (r + 1); if (x == null || x === '') return '';
    if (typeof x === 'number') return `<c r="${ref}"><v>${x}</v></c>`;
    if (x.d) { const [Y, M, D, h, m] = x.d.split(/\D/).map(Number); return `<c r="${ref}" s="2"><v>${(Date.UTC(Y, M - 1, D, h, m) - Date.UTC(1899, 11, 30)) / 864e5}</v></c>`; }
    return `<c r="${ref}" t="inlineStr"${r ? '' : ' s="1"'}><is><t xml:space="preserve">${xe(x)}</t></is></c>`;
  };
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006', CT = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const f = [
    ['[Content_Types].xml', `${X}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${CT}styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${CT}worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${X}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${X}<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${xe(s[0])}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="${P}/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${X}<styleSheet xmlns="${M}"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy\\ hh:mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Tahoma"/></font><font><b/><sz val="11"/><name val="Tahoma"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE4F222"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/></cellXfs></styleSheet>`],
    ...sheets.map(([, rows, w], i) => [`xl/worksheets/sheet${i + 1}.xml`, `${X}<worksheet xmlns="${M}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${rows[0].map((_, c) => `<col min="${c + 1}" max="${c + 1}" width="${(w && w[c]) || 18}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r, y) => `<row r="${y + 1}">${r.map((x, c) => cell(x, y, c)).join('')}</row>`).join('')}</sheetData></worksheet>`]),
  ];
  return new Blob(zip(f), { type: CT + 'sheet' });
}
// เมื่อเปิดเป็นหน้าบน claude.ai: ไม่มี service worker ต่อ Google Sheets ไม่ได้ และบันทึกไฟล์ผ่าน downloads ของหน้าเว็บนั้น
const ART = !!(window.claude && window.claude.use);
let dl; // undefined = ยังไม่รู้, null = หน้านี้บันทึกไฟล์ไม่ได้
const dlReady = ART ? window.claude.use('downloads').catch(() => null).then(d => dl = d || null) : null;
const NODL = 'หน้านี้บันทึกไฟล์ลงเครื่องไม่ได้ ดูตัวอย่างบนจอได้อย่างเดียว';
async function saveFile(blob, filename) { // คืน true เมื่อส่งไฟล์ออกไปแล้ว
  if (ART) {
    const d = dl === undefined ? await dlReady : dl; if (!d) throw new Error(NODL);
    try { await d.save({ filename, data: blob }); return true; } catch (e) {
      if (e && e.code === 'declined') return false;
      throw e && e.code === 'rate_limited' ? new Error('มีหน้าต่างบันทึกไฟล์เปิดอยู่ รอสักครู่แล้วลองใหม่') : e && e.code === 'host_unavailable' ? new Error('แอปนี้บันทึกไฟล์ไม่ได้ ลองเปิดลิงก์ในเบราว์เซอร์') : new Error('ส่งออกไม่สำเร็จ ลองอีกครั้ง');
    }
  }
  const f = new File([blob], filename, { type: blob.type });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); return true;
}
