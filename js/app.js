const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const I = {
  back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  stat: '<path d="M4 20V11M10 20V4M16 20v-6M21 20H3"/>', set: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
let view = { p: 'home' }, q = '', dash = { days: 90, type: 'all' }, rows = null, rowsErr = '';
let sheetClose = null;

// ---------- หน้าจอ ----------
function go(v) { view = v; render(); scrollTo(0, 0); $('#main').focus({ preventScroll: true }); if (v.p === 'stat') loadRows(); }
function render() {
  if (VAULT.locked) return lockView();
  const c = view.p === 'case' && getCase(view.id); if (view.p === 'case' && !c) view = { p: 'home' };
  drawTop();
  $('#nav').innerHTML = c ? '' : [['home', 'list', 'เคส'], ['stat', 'stat', 'สถิติ'], ['set', 'set', 'ตั้งค่า']].map(([p, i, l]) => `<button data-go="${p}" ${view.p === p ? 'aria-current="page"' : ''}>${ic(i)}${l}</button>`).join('');
  $('#main').innerHTML = c ? caseView(c) : ({ home: homeView, stat: statView, set: setView, setup: setupView })[view.p]();
}
function drawTop() {
  const c = view.p === 'case' && getCase(view.id), T = $('#top');
  const proto = VAULT.on ? '<div class="proto live">โหมดใช้จริง</div>' : '<div class="proto">โหมดฝึก ใช้ข้อมูลสมมติเท่านั้น ห้ามใส่ข้อมูลคนไข้จริง</div>';
  if (!c) { T.innerHTML = `${proto}<div class="wrap row"><div><h1>${{ home: 'บันทึก EMS บ้านแท่น', stat: 'สถิติย้อนหลัง', set: 'ตั้งค่า', setup: 'เริ่มใช้จริง' }[view.p]}</h1></div></div>`; return; }
  const sl = T.querySelector('.jump')?.scrollLeft || 0, n = pct(c.v), miss = missing(c.v), m = tab(), P = PARTS.filter(p => p[1] === m);
  const num = k => k ? `<b aria-label="ขาด ${k} ช่อง">${k}</b>` : '';
  T.innerHTML = `${proto}<div class="wrap"><div class="row"><button class="back" data-go="home" aria-label="กลับไปหน้าเคส">${ic('back')}</button><div><b>เคส ${c.id}</b><br><small>${c.v.t_alert ? 'รับแจ้ง ' + hm(c.v.t_alert) + ' น.' : 'ยังไม่ได้บันทึกเวลารับแจ้ง'}</small></div><div class="p num" style="flex:none">${n}%<small>ครบถ้วน</small></div></div>
  <div class="mode">${TABS.map(([t, l]) => `<button data-mode="${t}" aria-pressed="${m === t}">${l}${num(miss.filter(k => TAB_OF[k] === t).length)}</button>`).join('')}</div>
  ${P.length > 4 ? `<div class="jump">${P.map(([id, , l, , g]) => `<button data-jump="${id}">${l}${num(miss.filter(k => PART_OF[k] === id).length)}</button>`).join('')}</div>` : ''}</div><div class="meter"><i style="width:${n}%"></i></div>`;
  const j = T.querySelector('.jump'); if (j) j.scrollLeft = sl;
}
function syncBar() {
  const n = pending().length, off = offline(), t = S.busy ? 'กำลังส่ง…' : S.err ? `ส่งไม่สำเร็จ: ${esc(S.err)} ข้อมูลยังอยู่ในเครื่อง` : off ? (n ? `ไม่มีเน็ต รอส่ง ${n} เคส` : 'ไม่มีเน็ต กรอกต่อได้ตามปกติ') : n ? `รอส่ง ${n} เคส` : 'ส่งครบแล้ว';
  return `<div class="sync ${S.err ? 'bad' : ''}" id="sync"><p>${t}<br><small>${S.set.url ? 'Google Sheets' : 'คลาวด์จำลองในเครื่องนี้'}</small></p>${n && !off && !S.busy ? '<button class="btn" data-act="sync">ส่งเลย</button>' : ''}</div>`;
}
function caseRow(c) {
  const p = S.pii[c.id] || {}, st = !c.sent ? 'ยังไม่ส่ง' : c.synced === c.rev ? 'ส่งแล้ว' : 'รอส่ง', nm = p.name || p.hn ? (c.pdf ? ' · ยังมีชื่อหรือ HN' : ' · ยังไม่ทำ PDF') : '';
  return `<button class="case" data-open="${c.id}"><b>${esc(p.name || show('s_call', c.v) || 'เคสใหม่')}</b><span class="p num">${pct(c.v)}%</span><small>${c.id} · ${show('type', c.v) || 'ยังไม่ระบุประเภท'} · ${thDate(c.v.t_alert || c.created)} ${hm(c.v.t_alert || c.created)}</small><small class="r">${st}${c.sent ? nm : ''}</small></button>`;
}
const listHTML = () => {
  const l = S.cases.filter(c => !q || [c.id, (S.pii[c.id] || {}).name, (S.pii[c.id] || {}).hn, c.v.s_call].join(' ').toLowerCase().includes(q.toLowerCase()));
  const a = l.filter(c => !c.sent), b = l.filter(c => c.sent);
  if (!l.length) return `<p class="mut">${q ? 'ไม่พบเคสที่ค้นหา' : 'ยังไม่มีเคสในเครื่องนี้ แตะ "เริ่มเคสใหม่" เพื่อบันทึกเวลารับแจ้ง'}</p>`;
  return (a.length ? `<h2>กำลังกรอก</h2><div>${a.map(caseRow).join('')}</div>` : '') + (b.length ? `<h2>ส่งแล้ว</h2><div>${b.map(caseRow).join('')}</div>` : '');
};
const named = () => S.cases.filter(c => c.sent && ((S.pii[c.id] || {}).name || (S.pii[c.id] || {}).hn));
const nameNote = () => (VAULT.bad ? `<p class="note">อ่านข้อมูลในเครื่องไม่ได้ ${VAULT.bad} รายการ แอปเก็บไว้โดยไม่ลบ แจ้งผู้ดูแลก่อนล้างข้อมูล</p>` : '') + (VAULT.on && named().length ? `<p class="note">ชื่อหรือ HN ของ ${named().length} เคสที่ส่งแล้วยังอยู่ในเครื่องนี้ เปิดเคส บันทึก PDF แล้วลบออก</p>` : '');
const homeView = () => `<div class="wrap gap"><button class="btn hv new" data-act="new">เริ่มเคสใหม่</button>${syncBar()}${nameNote()}${S.cases.length > 4 || q ? `<input class="in" id="q" type="search" placeholder="ค้นหาชื่อ HN หรือเลขเคส" aria-label="ค้นหาเคส" value="${esc(q)}">` : ''}<div class="gap" id="list">${listHTML()}</div></div>`;

// ---------- หน้ากรอกเคส ----------
// ลำดับแท็บตามงานจริงและตามกระดาษจากบนลงล่าง: หัวฟอร์ม I-S-B > ตาราง ABCDE > ช่อง Re-evaluate > R ท้ายฟอร์ม
// แต่ละช่องของฟอร์มอยู่ที่เดียว ไม่มีช่องที่ซ่อนอยู่หลังโหมดอื่น
const TABS = [['pt', 'ผู้ป่วย'], ['abc', 'ABCDE'], ['re', 'ประเมินซ้ำ'], ['end', 'ส่งต่อ']];
const TIMES = ['t_alert', 't_scene', 't_hosp'], VIT = ['bp', 'pulse', 'rr', 'spo2', 'bt', 'gcs', 'dtx'];
const isRe = k => k.startsWith('re_'), SEC = Object.fromEntries(SECS.map(s => [s[0], s]));
const part = (s, t, ok, id = s) => [id, t, SEC[s][1], SEC[s][2], SEC[s][3].map(([h, ks]) => [t === 're' ? '' : h, ks.filter(ok)]).filter(g => g[1].length)];
const PARTS = [ // [รหัส, แท็บ, ป้ายสั้น, หัวข้อ, กลุ่มช่อง]
  ['T', 'pt', 'ประเภท', 'ประเภทเหตุ', [['', ['type']]]], ...['I', 'S', 'G'].map(s => part(s, 'pt', () => 1)),
  ['V', 'abc', 'V/S', 'สัญญาณชีพแรกรับ', [['', VIT]]], ...[...'RABCDE'].map(s => part(s, 'abc', k => !isRe(k) && !VIT.includes(k))),
  ...[...'RABCDE'].map(s => part(s, 're', isRe, 're' + s)), part('Z', 'end', () => 1),
];
const PART_OF = { t_alert: 'time', t_scene: 'time', t_hosp: 'time' }, TAB_OF = { t_alert: 'pt', t_scene: 'pt', t_hosp: 'end' };
for (const [id, t, , , g] of PARTS) for (const [, ks] of g) for (const k of ks) { PART_OF[k] = id; TAB_OF[k] = t; }
const tab = () => TABS.some(t => t[0] === view.m) ? view.m : 'pt';
const late = c => !!(c.v.t_hosp || c.sent); // ถึง รพ. แล้ว: เริ่มทวงช่องที่ขาด และไม่ประทับเวลาอัตโนมัติ
const startTab = c => { const m = missing(c.v); return late(c) ? (m.length ? TAB_OF[m[0]] : 'pt') : c.v.t_scene ? 'abc' : 'pt'; };

const timeBtn = (c, k, next) => { const x = c.v[k]; return `<button class="time num ${x ? 'done' : ''} ${next ? 'next' : ''}" data-time="${k}" data-f="${k}"><span>${k === 't_hosp' ? 'ถึง รพ.' : F[k].l}</span><span>${x ? hm(x) + ' <em>น.</em>' : '<em>แตะบันทึก</em>'}</span></button>`; };
const strip = c => { const nx = TIMES.find(k => !c.v[k]); return `<div class="wrap strip">${TIMES.map(k => timeBtn(c, k, k === nx)).join('')}</div>`; };
const vit = (c, k) => { const on = filled(k, c.v), x = k === 'gcs' ? gcsSum(c.v.gcs) : c.v[k]; return `<button class="num ${on ? 'on' : ''}" data-vit="${k}" data-f="${k}"><span>${{ gcs: 'GCS', spo2: 'O2 sat', dtx: 'DTX' }[k] || F[k].l}</span><b>${on ? esc(x) : 'แตะใส่ค่า'}</b><small>${k === 'gcs' ? (on ? show('gcs', c.v).split(' ')[0] : 'E V M') : F[k].u + (k === 'spo2' ? ' RA' : '')}</small></button>`; };
// สิ่งที่พบและทำไว้ แสดงข้างช่องประเมินซ้ำ จะได้ไม่ต้องย้อนกลับไปดู
const DONE = { R: [['avpu', 'Response'], ['pos', 'Position']], A: [['air', 'Airway'], ['cspine', 'C-spine'], ['iA', 'ดูแล'], ['spine_k', 'อุปกรณ์']], B: [['rr', 'RR'], ['spo2', 'O2 sat'], ['iB', 'ดูแล']], C: [['bp', 'BP'], ['pulse', 'P'], ['bleed', 'Major bleeding'], ['iC', 'ดูแล'], ['drugs', 'ยา']], D: [['gcs', 'GCS'], ['iD', 'ดูแล']], E: [['wound', 'Wound'], ['deform', 'Deformity'], ['iE', 'ดูแล']] };
const doneHTML = (c, s) => { const l = DONE[s].filter(([k]) => shown(k, c.v) && filled(k, c.v)); return `<p class="ctx">${l.length ? l.map(([k, n]) => `<span>${n}</span> ${esc(show(k, c.v))}`).join('<br>') : 'ยังไม่ได้บันทึกผลประเมินและการดูแลของหัวข้อนี้'}</p>`; };
const chip = (c, k, [x, l]) => { const m = F[k].t === 'many', on = m ? has(c.v[k], x) : c.v[k] === x; return `<button data-k="${k}" data-x="${x}" aria-pressed="${on}">${esc(l)}</button>`; };
const toks = x => String(x || '').split(/, |\n/).map(t => t.trim()).filter(Boolean);
const quick = (k, x) => `<div class="qk" role="group" aria-label="คำที่ใช้บ่อย">${F[k].q.map(t => `<button data-q="${k}" data-x="${esc(t)}" aria-pressed="${toks(x).includes(t)}">${esc(t)}</button>`).join('')}</div>`;
function fld(c, k) {
  const f = F[k]; if (!shown(k, c.v)) return '';
  const x = val(c, k), lab = f.s || f.l, miss = late(c) && missing(c.v).includes(k), W = h => `<div class="f ${miss ? 'miss' : ''} ${f.when ? 'sub' : ''}" data-f="${k}">${h}${f.q ? quick(k, x) : ''}</div>`;
  if (f.t === 'time') return `<div data-f="${k}" class="f sub ${miss ? 'miss' : ''}">${timeBtn(c, k)}</div>`;
  if (f.o) return W(`<span class="lab" id="l-${k}">${lab}</span><div class="ch" role="group" aria-labelledby="l-${k}">${f.o.map(o => chip(c, k, o)).join('')}</div>`);
  if (f.t === 'bp' || f.t === 'gcs' || f.pad) return W(`<span class="lab">${lab}</span><div class="ch"><button data-vit="${k}">${filled(k, c.v) ? esc(show(k, c.v)) + (f.u ? ' ' + f.u : '') : 'แตะใส่ค่า'}</button></div>`);
  const at = `id="i-${k}" data-in="${k}" placeholder="${esc(f.hint || '')}" autocomplete="off"`;
  if (f.t === 'area') return W(`<label for="i-${k}">${lab}</label><textarea ${at} rows="2">${esc(x)}</textarea>${k === 'drugs' ? '<button class="btn" data-act="drug">เพิ่มยาทีละตัว</button>' : ''}`);
  if (f.t === 'num') return W(`<label for="i-${k}">${lab}</label><div class="u"><input ${at} inputmode="${f.dec ? 'decimal' : 'numeric'}" value="${esc(x)}"><span>${f.u || ''}</span></div><span class="err" hidden></span>`);
  return W(`<label for="i-${k}">${lab}${f.pii ? ' <small>(เก็บในเครื่องนี้เท่านั้น)</small>' : ''}</label><input ${at} value="${esc(x)}">`);
}
const secHTML = (c, [id, t, , h2, g]) => `<div class="wrap ${t === 'abc' || t === 're' ? 'big' : ''}">${id === 'T' ? '' : `<h2>${h2}</h2>`}${id === 'S' ? '<p class="mut">ไม่ต้องพิมพ์ชื่อคนไข้หรือญาติในช่องข้อความ เพราะช่องเหล่านี้จะส่งขึ้นคลาวด์</p>' : ''}${t === 're' ? doneHTML(c, id[2]) : ''}${id === 'V' ? `<div class="vit">${VIT.map(k => vit(c, k)).join('')}</div>` : g.map(([h, ks]) => (h ? `<h3>${h}</h3>` : '') + ks.map(k => fld(c, k)).join('')).join('')}</div>`;
const caseView = c => `<div data-sec="time">${strip(c)}</div>` + PARTS.filter(p => p[1] === tab()).map(p => `<section data-sec="${p[0]}">${secHTML(c, p)}</section>`).join('') + (tab() === 'end' ? `<div class="wrap gap" style="padding-top:20px">${(S.pii[c.id] || {}).name || (S.pii[c.id] || {}).hn ? '<button class="btn" data-act="wipe">ลบชื่อและ HN ออกจากเครื่องนี้</button>' : ''}<button class="btn red" data-act="del">ลบเคสออกจากเครื่องนี้</button></div>` : '') + bottom(c);
const bottom = c => { const nx = TABS[TABS.findIndex(t => t[0] === tab()) + 1]; return `<div class="bot"><div class="wrap"><button class="btn" data-act="pdf">PDF</button><button class="btn" data-act="miss">${missing(c.v).length ? 'ยังขาด ' + missing(c.v).length : 'ครบแล้ว'}</button>${nx ? `<button class="btn main" data-mode="${nx[0]}">ถัดไป: ${nx[1]}</button>` : `<button class="btn main" data-act="send">${!c.sent ? 'ส่งเคส' : c.synced === c.rev ? 'ส่งแล้ว' : 'ส่งใหม่'}</button>`}</div></div>`; };

function refresh(c, k) { // วาดใหม่เฉพาะส่วนที่เปลี่ยน แล้วคืนโฟกัสให้ปุ่มเดิม
  const a = document.activeElement?.dataset || {}, at = ['k', 'q', 'x', 'time', 'vit'].filter(n => a[n] != null).map(n => `[data-${n}="${CSS.escape(a[n])}"]`).join('');
  drawTop();
  if (k === 't_hosp') return render(); // เริ่มแสดงป้าย "ยังขาด" ทุกช่องบนหน้านี้
  const id = PART_OF[k], el = $(`#main [data-sec="${id}"]`); if (el) el.innerHTML = id === 'time' ? strip(c) : secHTML(c, PARTS.find(p => p[0] === id));
  $('.bot').outerHTML = bottom(c);
  if (at) $('#main ' + at)?.focus({ preventScroll: true });
}
const cur = () => getCase(view.id);
function toast(t) { $('#toast').innerHTML = `<span>${esc(t)}</span>`; clearTimeout(toast.t); toast.t = setTimeout(() => $('#toast').innerHTML = '', 3200); }

// ---------- แผ่นกรอกด้านล่าง ----------
function sheet(title, body, onClose) { const d = $('#sheet'); d.innerHTML = `<div class="gap"><div class="hd"><h2>${title}</h2><button class="x" data-act="close" aria-label="ปิด">${ic('x')}</button></div>${body}</div>`; sheetClose = onClose || null; if (!d.open) d.showModal(); }
const tidy = () => { const d = $('#sheet'); d.onclick = d.onkeydown = null; const f = sheetClose; sheetClose = null; f?.(); d.innerHTML = ''; };
const closeSheet = () => { $('#sheet').close(); tidy(); };
function ask(title, text, yes, fn, red) { sheet(title, `<p>${text}</p><button class="btn w ${red ? 'red' : 'main'}" id="yes">${yes}</button><button class="btn w" data-act="close">ยกเลิก</button>`); $('#yes').onclick = () => { closeSheet(); fn(); }; }
function check(k, s) { // ตรวจว่าเป็นตัวเลขที่เป็นไปได้ ไม่ใช่การเตือนค่าผิดปกติทางคลินิก
  const f = F[k]; if (s === '') return '';
  if (!/^\d+(\.\d+)?$/.test(s) || (!f.dec && s.includes('.'))) return 'ใส่เป็นตัวเลขเท่านั้น';
  if (+s > f.max || +s < (f.min || 0)) return `ตรวจตัวเลขอีกครั้ง ช่องนี้รับ ${f.min || 0} ถึง ${f.max}`; return '';
}
function numSheet(k) {
  const c = cur(), bp = k === 'bp'; let a = bp ? (c.v.bp || '/').split('/') : [c.v[k] || ''], i = 0, fresh = true, er = '';
  const nextK = () => !VIT.includes(k) ? undefined : VIT.find((x, n) => n > VIT.indexOf(k) && !filled(x, c.v)) || VIT.find(x => x !== k && !filled(x, c.v));
  const body = () => { const n = nextK(); return `<div class="disp num">${bp ? `<span class="${i ? 'cur' : ''}">${a[0] || '–'}</span><span>/</span><span class="${i ? '' : 'cur'}">${a[1] || '–'}</span>` : `<span>${a[0] || '–'}</span>`}<small>${F[k].u}</small></div><p class="err" role="alert">${er}</p><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, F[k].dec ? '.' : bp ? '/' : 'ล้าง', 0, 'ลบ'].map(x => `<button data-n="${x}">${x}</button>`).join('')}</div><div class="line"><button class="btn ${n ? '' : 'main'}" data-ok="0">บันทึก</button>${n ? `<button class="btn main" data-ok="1">ถัดไป: ${{ gcs: 'GCS', dtx: 'DTX', spo2: 'O2 sat' }[n] || F[n].l}</button>` : ''}</div>`; };
  const draw = () => { sheet(F[k].l, body()); $('#sheet').onclick = click; };
  const press = x => {
    er = '';
    if (x === 'ลบ') { a[i] = fresh ? '' : a[i].slice(0, -1); if (bp && i && a[1] === '' && !fresh) { i = 0; } fresh = false; }
    else if (x === 'ล้าง') a[i] = ''; else if (x === '/') { i = 1; fresh = true; }
    else { if (fresh) a[i] = ''; fresh = false; if (x === '.' && (a[i].includes('.') || !a[i])) return draw(); if (a[i].length < 4) a[i] += x; if (bp && !i && (a[0].length === 3 || (a[0].length === 2 && +a[0] > 30))) { i = 1; fresh = true; } }
    draw();
  };
  const ok = nx => {
    if (bp) { if (a[0] || a[1]) { if (!a[0] || !a[1]) er = 'ใส่ให้ครบทั้งตัวบนและตัวล่าง'; else if (+a[0] > 300 || +a[1] > 200 || +a[0] < +a[1]) er = 'ตรวจตัวเลขอีกครั้ง ตัวบนต้องมากกว่าตัวล่าง'; } } else er = check(k, a[0]);
    if (er) return draw();
    setVal(c, k, bp ? (a[0] ? a.join('/') : '') : a[0].replace(/\.$/, '')); refresh(c, k);
    const n = nextK(); if (nx && n) vitSheet(n); else closeSheet();
  };
  const click = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.n != null) press(b.dataset.n); if (b.dataset.ok) ok(b.dataset.ok === '1'); };
  $('#sheet').onkeydown = e => { if (/^[0-9./]$/.test(e.key) && (e.key !== '/' || bp) && (e.key !== '.' || F[k].dec)) press(e.key); else if (e.key === 'Backspace') press('ลบ'); else if (e.key === 'Enter' && !e.target.closest('button')) ok(false); };
  draw();
}
const G = [['E', 'ลืมตา', [['4', 'ลืมตาเอง'], ['3', 'เมื่อเรียก'], ['2', 'เมื่อเจ็บ'], ['1', 'ไม่ลืมตา']]], ['V', 'พูด', [['5', 'พูดรู้เรื่อง'], ['4', 'สับสน'], ['3', 'เป็นคำๆ'], ['2', 'ส่งเสียง'], ['1', 'ไม่ออกเสียง'], ['T', 'ใส่ท่อ']]], ['M', 'เคลื่อนไหว', [['6', 'ทำตามสั่ง'], ['5', 'ปัดตำแหน่งเจ็บ'], ['4', 'ชักแขนขาหนี'], ['3', 'แขนงอผิดปกติ'], ['2', 'แขนเหยียด'], ['1', 'ไม่ขยับ']]]];
function gcsSheet() {
  const c = cur(), a = (c.v.gcs || '--').split('-');
  const draw = () => {
    sheet('GCS แรกรับ', `<div class="disp num">${gcsSum(a.join('-')) || '–'}<small>${a.every(Boolean) ? 'คะแนนรวม' : 'เลือก E V M ให้ครบ'}</small></div><div class="g3">${G.map(([l, n, o], i) => `<div class="f"><span class="lab">${l} ${n}${a[i] ? ': ' + o.find(x => x[0] === a[i])[1] : ''}</span><div class="ch">${o.map(([x, t]) => `<button data-g="${i}${x}" aria-pressed="${a[i] === x}" aria-label="${l}${x} ${t}">${x}</button>`).join('')}</div></div>`).join('')}</div><button class="btn main w" data-act="close">เสร็จ</button>`);
    $('#sheet').onkeydown = null;
    $('#sheet').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; const [i, x] = b.dataset.g; a[+i] = x; if (a.every(Boolean)) { setVal(c, 'gcs', a.join('-')); refresh(c, 'gcs'); } draw(); };
  };
  draw();
}
const vitSheet = k => k === 'gcs' ? gcsSheet() : numSheet(k);
function timeTap(k) {
  const c = cur(); if (!c.v[k] && !late(c)) { setVal(c, k, localISO(new Date())); refresh(c, k); navigator.vibrate?.(30); toast(`${F[k].l} ${hm(c.v[k])} น.`); return; }
  sheet(`เวลา: ${F[k].l}`, `<input class="in" type="datetime-local" id="dt" aria-label="วันและเวลา" value="${c.v[k] || c.v.t_alert || localISO(new Date())}"><p class="err" role="alert" id="dte"></p><button class="btn main w" id="dts">บันทึกเวลา</button><div class="line"><button class="btn" id="dtn">ใช้เวลาตอนนี้</button><button class="btn red" id="dtc">ล้างเวลา</button></div>`);
  $('#sheet').onclick = $('#sheet').onkeydown = null;
  const set = x => { setVal(c, k, x); refresh(c, k); closeSheet(); };
  $('#dts').onclick = () => { const x = $('#dt').value.slice(0, 16); if (!x) return $('#dte').textContent = 'ใส่วันและเวลาให้ครบ'; const b = k !== 't_alert' && mins(c.v.t_alert, x) < 0; if (b) return $('#dte').textContent = `เวลานี้อยู่ก่อนเวลารับแจ้ง (${thDate(c.v.t_alert)} ${hm(c.v.t_alert)}) ตรวจวันที่อีกครั้ง`; set(x); };
  $('#dtn').onclick = () => set(localISO(new Date())); $('#dtc').onclick = () => set('');
}
function chipTap(k, x) {
  const c = cur(), f = F[k]; let a = c.v[k];
  if (f.t === 'one') a = a === x ? '' : x;
  else { a = a || []; a = a.includes(x) ? a.filter(y => y !== x) : ALONE.includes(x) ? [x] : [...a.filter(y => !ALONE.includes(y)), x]; }
  setVal(c, k, a);
  const t = k === 'iC' && x === 'cpr' ? 'cpr_t' : k === 'iA' && x === 'ett' ? 'ett_time' : '';
  if (t && !late(c) && has(a, x) && !c.v[t]) { setVal(c, t, localISO(new Date())); toast(`${F[t].l} ${hm(c.v[t])} น.`); }
  refresh(c, k);
}
function quickTap(k, x) {
  const c = cur(), v = val(c, k) || '';
  if (F[k].t === 'text') setVal(c, k, v.trim() === x ? '' : x);
  else setVal(c, k, toks(v).includes(x) ? v.split('\n').map(l => l.split(', ').filter(t => t.trim() !== x).join(', ')).filter(Boolean).join('\n') : v.trim() ? `${v.trim()}, ${x}` : x);
  refresh(c, k);
}
const ROUTE = ['IV', 'IM', 'SC', 'พ่น', 'อมใต้ลิ้น', 'กิน'];
function drugSheet() { // ไม่เสนอชื่อยาหรือขนาดยา ให้ผู้ให้ยาเป็นคนระบุเอง
  const c = cur(); let r = '';
  sheet('เพิ่มยาที่ให้', `<div class="f"><label for="dn">ชื่อยา</label><input id="dn" autocomplete="off"></div><div class="f"><label for="dd">ขนาด</label><input id="dd" autocomplete="off" placeholder="เช่น 1 mg"></div><div class="f"><span class="lab">ทางที่ให้</span><div class="ch">${ROUTE.map(x => `<button data-r="${x}" aria-pressed="false">${x}</button>`).join('')}</div></div><div class="f"><label for="dt">เวลา</label><input type="time" id="dt" value="${late(c) ? '' : hm(localISO(new Date()))}"></div><p class="err" role="alert" id="de"></p><button class="btn main w" id="dok">บันทึกยา</button>`);
  $('#sheet').onkeydown = null; $('#sheet').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; r = r === b.dataset.r ? '' : b.dataset.r; for (const x of document.querySelectorAll('#sheet [data-r]')) x.setAttribute('aria-pressed', x.dataset.r === r); };
  $('#dok').onclick = () => {
    const n = $('#dn').value.trim(), d = $('#dd').value.trim(), t = $('#dt').value; if (!n || !d) return $('#de').textContent = 'ใส่ชื่อยาและขนาด';
    setVal(c, 'drugs', [(c.v.drugs || '').trim(), [t, n, d, r].filter(Boolean).join(' ')].filter(Boolean).join('\n')); closeSheet(); refresh(c, 'drugs'); toast(`บันทึก ${n} แล้ว`);
  };
}
function jumpTo(k) { if (TAB_OF[k] !== tab()) go({ ...view, m: TAB_OF[k] }); const e = $(`#main [data-f="${k}"]`); if (e) { e.scrollIntoView({ block: 'center' }); (e.matches('button') ? e : e.querySelector('input,textarea,button'))?.focus({ preventScroll: true }); } }
function missSheet() {
  const c = cur(), m = missing(c.v), by = SECS.map(s => [s[2], m.filter(k => F[k].sec === s[0])]).filter(x => x[1].length);
  sheet(m.length ? `ยังขาด ${m.length} ช่อง` : 'กรอกครบแล้ว', by.map(([t, ks]) => `<div class="f"><span class="lab">${t}</span><div class="ch">${ks.map(k => `<button data-to="${k}">${F[k].s || F[k].l}</button>`).join('')}</div></div>`).join('') || '<p>ทุกช่องที่ใช้คิดคะแนนมีข้อมูลแล้ว</p>');
  $('#sheet').onkeydown = null; $('#sheet').onclick = e => { const b = e.target.closest('[data-to]'); if (b) { closeSheet(); jumpTo(b.dataset.to); } };
}
function send() {
  const c = cur(), m = missing(c.v).length, doit = () => { c.sent = true; if (c.synced === c.rev) c.synced = 0; saveCase(c); const off = offline(); go({ p: 'home' }); toast(off ? 'เก็บในเครื่องแล้ว จะส่งเมื่อมีเน็ต' : 'กำลังส่งเคส'); sync(); };
  if (c.sent && c.synced === c.rev) return toast('เคสนี้ส่งแล้ว และยังไม่มีการแก้ไขเพิ่ม');
  if (!m) return doit();
  sheet('ส่งทั้งที่ยังไม่ครบ?', `<p>เคสนี้ครบ ${pct(c.v)}% ยังขาด ${m} ช่อง ส่งก่อนแล้วกลับมาเติมทีหลังได้</p><button class="btn main w" id="fill">ไปเติมให้ครบ</button><button class="btn w" id="yes">ส่งเลย</button>`);
  $('#sheet').onclick = $('#sheet').onkeydown = null;
  $('#yes').onclick = () => { closeSheet(); doit(); }; $('#fill').onclick = () => { closeSheet(); missSheet(); };
}
function dropName(id) { dropPii(id); savePii(); render(); toast('ลบชื่อและ HN แล้ว'); }
function afterPdf(c) {
  c.pdf = localISO(new Date()); saveCase(c); const p = S.pii[c.id] || {}; if (!p.name && !p.hn) return toast('ส่งออก PDF แล้ว');
  sheet('ลบชื่อและ HN ออกจากเครื่องนี้?', '<p>เปิดไฟล์ PDF ดูก่อนว่าบันทึกไว้แล้วและข้อมูลครบ เพราะชื่อและ HN ไม่มีสำรองในชีต ลบแล้วกู้คืนไม่ได้</p><button class="btn main w" id="yes">ตรวจ PDF แล้ว ลบชื่อและ HN</button><button class="btn w" data-act="close">เก็บไว้ก่อน</button>');
  $('#sheet').onclick = $('#sheet').onkeydown = null; $('#yes').onclick = () => { closeSheet(); dropName(c.id); };
}
async function pdfSheet() {
  const c = cur(), v = { ...c.v, ...(S.pii[c.id] || {}) }; let blob, url;
  sheet('PDF ตามฟอร์มเดิม', '<p id="pw">กำลังสร้างเอกสาร…</p>'); $('#sheet').onclick = $('#sheet').onkeydown = null;
  try {
    const pages = await drawForm(v); blob = await makePDF(v); const u = await new Promise(r => pages[0].toBlob(r, 'image/png')); url = URL.createObjectURL(u);
    if (!$('#pw')) return URL.revokeObjectURL(url);
    $('#pw').outerHTML = `${v.name && v.hn ? '' : '<p class="note">ยังไม่ได้ใส่ชื่อหรือ HN เติมได้ที่หัวข้อ I · Identify</p>'}${dl === null ? `<p class="note">${NODL}</p>` : '<button class="btn main w" id="sv">บันทึกหรือแชร์ PDF</button>'}<p class="mut">${v.name || v.hn ? 'ไฟล์นี้มีชื่อหรือ HN ส่งเฉพาะช่องทางที่ รพ. อนุญาต' : ''}${pages.length > 1 ? ' ข้อความยาวเกินช่อง ส่วนเต็มอยู่หน้า 2' : ''}</p><img class="prev" alt="ตัวอย่างหน้าเอกสาร" src="${url}">`;
    sheetClose = () => URL.revokeObjectURL(url);
    if ($('#sv')) $('#sv').onclick = async () => { try { if (await saveFile(blob, `EMS-${c.id}.pdf`)) afterPdf(c); } catch (e) { toast(ART ? e.message : 'ส่งออกไม่สำเร็จ ลองอีกครั้ง'); } };
  } catch (e) { console.error(e); if ($('#pw')) $('#pw').textContent = 'สร้าง PDF ไม่สำเร็จ ปิดแล้วลองใหม่อีกครั้ง'; }
}

// ---------- สถิติ ----------
const med = a => { a = a.filter(x => x != null && x >= 0).sort((x, y) => x - y); if (!a.length) return null; const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null, r1 = x => x == null ? '–' : String(Math.round(x * 10) / 10);
const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
async function loadRows() { if (VAULT.locked) return; rowsErr = ''; try { rows = await pull(); } catch (e) { rowsErr = why(e); rows = LS.get('cache', []); } if (view.p === 'stat' && !VAULT.locked) render(); }
const rowDate = r => r.t_alert || r.updated || '';
function picked() {
  const lim = dash.days ? localISO(new Date(Date.now() - dash.days * 864e5)) : '';
  return (rows || []).filter(r => rowDate(r) >= lim && (dash.type === 'all' || r.type === dash.type)).map(r => ({ r, ...fromRow(r) })).map(x => ({ ...x, p: pct(x.v) })).sort((a, b) => rowDate(b.r).localeCompare(rowDate(a.r)));
}
function statView() {
  const seg = (k, o) => `<div class="ch">${o.map(([x, l]) => `<button data-dash="${k}" data-x="${x}" aria-pressed="${String(dash[k]) === String(x)}">${l}</button>`).join('')}</div>`;
  const head = `<div class="line">${seg('days', [[30, '30 วัน'], [90, '90 วัน'], [0, 'ทั้งหมด']])}${seg('type', [['all', 'ทุกประเภท'], ['trauma', 'Trauma'], ['non', 'Non-trauma']])}</div>`;
  if (!rows) return `<div class="wrap dash gap">${head}<p>กำลังโหลด…</p></div>`;
  const L = picked(), warn = rowsErr ? `<p class="note">โหลดข้อมูลล่าสุดไม่สำเร็จ (${esc(rowsErr)}) กำลังแสดงข้อมูลที่โหลดไว้ครั้งก่อน</p>` : S.set.url ? '' : '<p class="mut">เคสในหน้านี้เป็นข้อมูลสมมติที่สุ่มขึ้น ใช้ดูหน้าตาเท่านั้น ไม่ใช่ผลการทดลอง</p>';
  if (!L.length) return `<div class="wrap dash gap">${head}${warn}<p>ไม่มีเคสในช่วงที่เลือก</p></div>`;
  const base = +S.set.baseline || 0, all = avg(L.map(x => x.p)), by = {}; for (const x of L) (by[rowDate(x.r).slice(0, 7)] ||= []).push(x);
  const M = Object.keys(by).sort().slice(-7), sec = SECS.filter(s => required({}).some(k => F[k].sec === s[0])).map(s => { let a = 0, b = 0; for (const x of L) for (const k of required(x.v)) if (F[k].sec === s[0]) { b++; if (filled(k, x.v)) a++; } return [s[2].split(' c ')[0], b ? Math.round(100 * a / b) : null]; }).filter(x => x[1] != null).sort((a, b) => a[1] - b[1]);
  const cnt = {}; for (const x of L) for (const k of missing(x.v)) cnt[k] = (cnt[k] || 0) + 1; const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const tr = L.filter(x => x.v.type === 'trauma').length, resp = med(L.map(x => mins(x.v.t_alert, x.v.t_scene))), tot = med(L.map(x => mins(x.v.t_alert, x.v.t_hosp)));
  return `<div class="wrap dash gap">${head}${warn}
  <div class="kpi num"><div><b>${r1(all)}%</b><span>ความครบถ้วนเฉลี่ย</span>${base ? `<small>${all >= base ? 'สูงกว่า' : 'ต่ำกว่า'}ใบกระดาษ ${r1(Math.abs(all - base))} จุด</small>` : ''}</div><div><b>${L.length}</b><span>เคส</span><small>Trauma ${tr} · Non-trauma ${L.length - tr}</small></div><div><b>${r1(resp)}</b><span>นาที รับแจ้งถึงที่เกิดเหตุ</span><small>ค่ามัธยฐาน</small></div><div><b>${r1(tot)}</b><span>นาที รับแจ้งถึง รพ.</span><small>ค่ามัธยฐาน</small></div></div>
  <div><h2>ความครบถ้วนรายเดือน</h2><div class="cols num">${base ? `<div class="base" style="bottom:${base}%"></div>` : ''}${M.map(m => { const p = avg(by[m].map(x => x.p)), l = `${MON[+m.slice(5) - 1]} ${String(+m.slice(0, 4) + 543).slice(2)}`; return `<button data-tip="${l}: ครบถ้วนเฉลี่ย ${r1(p)}% จาก ${by[m].length} เคส" aria-label="${l} ${r1(p)}% จาก ${by[m].length} เคส"><i style="height:${p}%"></i><b style="bottom:${p}%">${Math.round(p)}%</b><span>${l}</span></button>`; }).join('')}</div><p class="mut" id="tip">${base ? `เส้นประคือค่าเฉลี่ยของใบกระดาษเดิม ${base}%` : 'แตะแท่งเพื่อดูจำนวนเคส ใส่ค่าของใบกระดาษเดิมในหน้าตั้งค่าเพื่อเทียบก่อนและหลัง'}</p></div>
  <div class="half"><div><h2>ความครบถ้วนรายหัวข้อ</h2>${sec.map(([l, p]) => `<div class="hb num"><span>${l}</span><div><i style="width:${p}%"></i></div><b>${p}%</b></div>`).join('')}</div>
  <div><h2>ช่องที่ขาดบ่อย</h2><table class="num"><thead><tr><th>ช่อง</th><th class="r">เคสที่ขาด</th></tr></thead><tbody>${top.map(([k, n]) => `<tr><td>${SEC_NAME[F[k].sec].split(' c ')[0]}: ${F[k].l}</td><td class="r">${n} (${Math.round(100 * n / L.length)}%)</td></tr>`).join('')}</tbody></table></div></div>
  ${dl === null ? `<p class="note">${NODL}</p>` : `<button class="btn main" data-act="xlsx">ส่งออก Excel (${L.length} เคส)</button>`}
  <div><h2>เคสล่าสุด</h2><table class="num"><thead><tr><th>วันที่</th><th>ประเภท</th><th class="r">ถึงที่เกิดเหตุ</th><th class="r">ครบถ้วน</th></tr></thead><tbody>${L.slice(0, 12).map(x => { const t = mins(x.v.t_alert, x.v.t_scene); return `<tr><td>${esc(thDate(rowDate(x.r)))}<br><small>${esc(x.id)}</small></td><td>${esc(show('type', x.v)) || '–'}</td><td class="r">${t == null ? '–' : t + ' นาที'}</td><td class="r">${x.p}%</td></tr>`; }).join('')}</tbody></table>${L.length > 12 ? `<p class="mut">แสดง 12 จาก ${L.length} เคส ดูทั้งหมดได้ในไฟล์ Excel</p>` : ''}</div></div>`;
}
async function xlsx() {
  const L = picked(), n = (k, v) => { const f = F[k]; if (!filled(k, v)) return ''; if (f.t === 'num') return Number.isFinite(+v[k]) ? +v[k] : v[k]; if (f.t === 'time') return { d: v[k] }; return show(k, v); };
  const A = [['เลขเคส', 'ความครบถ้วน (%)', 'รับแจ้งถึงที่เกิดเหตุ (นาที)', 'รับแจ้งถึง รพ. (นาที)', 'GCS รวม', ...CLOUD_KEYS.map(k => `${F[k].l.startsWith('ประเมินซ้ำ') ? SEC_NAME[F[k].sec].split(' c ')[0] + ' ' : ''}${F[k].l}${F[k].u ? ` (${F[k].u})` : ''}`)], ...L.map(x => { const g = gcsSum(x.v.gcs); return [x.id, x.p, mins(x.v.t_alert, x.v.t_scene), mins(x.v.t_alert, x.v.t_hosp), g && !g.includes('T') ? +g : g, ...CLOUD_KEYS.map(k => n(k, x.v))]; })];
  const B = [['ช่อง', 'หัวข้อ', 'เคสที่ต้องกรอก', 'เคสที่กรอกแล้ว', 'ความครบถ้วน (%)'], ...CLOUD_KEYS.map(k => { const q = L.filter(x => required(x.v).includes(k)), d = q.filter(x => filled(k, x.v)).length; return q.length ? [F[k].l, SEC_NAME[F[k].sec], q.length, d, Math.round(1000 * d / q.length) / 10] : null; }).filter(Boolean)];
  const C = [['รายการ', 'ค่า'], ['ที่มาของข้อมูล', S.set.url ? 'Google Sheets' : 'ข้อมูลสมมติจากต้นแบบ'], ['ช่วงเวลา', dash.days ? `${dash.days} วันล่าสุด` : 'ทั้งหมด'], ['ประเภท', { all: 'ทุกประเภท', trauma: 'Trauma', non: 'Non-trauma' }[dash.type]], ['จำนวนเคส', L.length], ['ความครบถ้วนเฉลี่ย (%)', Math.round(avg(L.map(x => x.p)) * 10) / 10], ...(S.set.baseline ? [['ความครบถ้วนของใบกระดาษเดิม (%)', +S.set.baseline]] : []), ['มัธยฐานรับแจ้งถึงที่เกิดเหตุ (นาที)', med(L.map(x => mins(x.v.t_alert, x.v.t_scene)))], ['มัธยฐานรับแจ้งถึง รพ. (นาที)', med(L.map(x => mins(x.v.t_alert, x.v.t_hosp)))]];
  try { if (await saveFile(makeXLSX([['สรุป', C, [40, 28]], ['เคส', A, [16]], ['ความครบถ้วนรายช่อง', B, [34, 28]]]), `EMS-สถิติ-${localISO(new Date()).slice(0, 10)}.xlsx`)) toast('ส่งออก Excel แล้ว'); } catch (e) { console.error(e); toast(ART ? e.message : 'ส่งออกไม่สำเร็จ ลองอีกครั้ง'); }
}

// ---------- ตั้งค่า ----------
const linkForm = () => `<div class="f"><label for="url">ลิงก์ Apps Script</label><input id="url" type="url" placeholder="https://script.google.com/.../exec" autocomplete="off" value="${esc(S.set.url)}"></div><div class="f"><label for="tok">รหัสของทีม</label><input id="tok" type="password" autocomplete="off" autocapitalize="off" value="${esc(S.set.token)}"></div>`;
const pinBox = (id, l, h = '') => `<div class="f"><label for="${id}">${l}</label><input id="${id}" class="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off">${h ? `<small>${h}</small>` : ''}</div>`;
const HOWPCT = `<details><summary>คะแนนความครบถ้วนคิดอย่างไร</summary><p>จำนวนช่องที่กรอกแล้ว หารด้วยช่องที่ต้องกรอกของเคสนั้น เช่น ถ้าเลือก O2 delivery ช่องชนิดและอัตราจะนับเพิ่ม ไม่นับชื่อ HN ผู้บันทึก Trachea, Subcutaneous emphysema, EKG, DTX และยาที่ให้ รายการนี้เป็นข้อเสนอ ให้ทีมพยาบาลปรับได้</p></details>`;
const baseForm = () => `<h2>เทียบก่อนและหลัง</h2><div class="f"><label for="base">ความครบถ้วนเฉลี่ยของใบกระดาษเดิม (%)</label><input id="base" inputmode="decimal" value="${esc(S.set.baseline)}"><small>นับจากใบ EMS เก่าด้วยรายการช่องชุดเดียวกับแอป แล้วใส่ค่าเฉลี่ยที่นี่</small></div>`;
const goLive = () => ART ? '<h2>ใช้จริง</h2><p>หน้านี้ใช้ฝึกเท่านั้น เคสอยู่ในเครื่องของแต่ละคนและไม่ข้ามเครื่อง</p>'
  : !VAULT.able() ? '<h2>ใช้จริง</h2><p>เปิดโหมดใช้จริงได้จากลิงก์ https เท่านั้น</p>'
  : VAULT.exists() ? '<h2>ใช้จริง</h2><p>เครื่องนี้ตั้งค่าโหมดใช้จริงไว้แล้ว</p><button class="btn main" data-act="toreal">กลับไปโหมดใช้จริง</button>'
  : '<h2>ใช้จริง</h2><p>ตั้งรหัสล็อกและเชื่อม Google Sheets ก่อน โหมดใช้จริงจะเริ่มโดยไม่มีเคสสมมติปน</p><button class="btn main" data-go="setup">ตั้งค่าเพื่อเริ่มใช้จริง</button>';
const setView = () => VAULT.on ? `<div class="wrap gap">${syncBar()}
  <h2>Google Sheets</h2>${linkForm()}<p class="err" id="ue" role="alert" hidden></p><button class="btn" data-act="saveurl">บันทึกและทดสอบ</button><small>การทดสอบส่งเคสสมมติเข้าแท็บ test ไม่ปนกับเคสจริง ชื่อผู้ป่วย HN และชื่อผู้บันทึกจะไม่ถูกส่งไปที่ชีต</small>
  <h2>รหัสล็อก</h2><p>แอปล็อกเองเมื่อไม่ได้ใช้ 5 นาที</p><div class="line"><button class="btn" data-act="lock">ล็อกตอนนี้</button><button class="btn" data-act="newpin">เปลี่ยนรหัสล็อก</button></div>
  ${baseForm()}
  <h2>ข้อมูลในเครื่องนี้</h2><button class="btn" data-act="wipeall">ลบชื่อและ HN ของทุกเคส</button><button class="btn" data-act="todemo">ไปโหมดฝึก</button><button class="btn red" data-act="wipereal">ล้างข้อมูลใช้จริงออกจากเครื่องนี้</button>
  ${HOWPCT}</div>` : `<div class="wrap gap">${goLive()}${syncBar()}
  <h2>ทดลองเน็ตหลุด</h2><label class="sw"><span>จำลองว่าไม่มีเน็ต<br><small>ส่งเคสตอนเปิดไว้ เคสจะรอในเครื่อง แล้วส่งเองเมื่อปิด</small></span><input type="checkbox" id="off" ${S.set.offline ? 'checked' : ''}></label>
  ${baseForm()}
  <h2>ข้อมูลในเครื่องนี้</h2><button class="btn" data-act="wipeall">ลบชื่อและ HN ของทุกเคส</button><button class="btn red" data-act="reset">ล้างทุกอย่างแล้วเริ่มด้วยข้อมูลสมมติ</button>
  ${HOWPCT}</div>`;
const setupView = () => `<div class="wrap gap"><h2>1. ตั้งรหัสล็อก</h2>${pinBox('p1', 'รหัสล็อก 6 หลัก', 'ใช้เปิดแอปในเครื่องนี้ ถ้าลืมจะเปิดข้อมูลในเครื่องไม่ได้ และไม่มีใครกู้ให้ได้')}${pinBox('p2', 'ใส่รหัสล็อกอีกครั้ง')}
  <h2>2. เชื่อม Google Sheets</h2>${linkForm()}<small>ขอทั้งสองอย่างจากผู้ดูแลชีตของ รพ.</small>
  <h2>3. ยืนยัน</h2><label class="sw"><span>รพ. อนุญาตให้ใช้มือถือเครื่องนี้และชีตนี้กับข้อมูลคนไข้แล้ว</span><input type="checkbox" id="okh"></label>
  <p class="err" id="ue" role="alert"></p><button class="btn main" id="fin" data-act="finish">ทดสอบชีตและเปิดโหมดใช้จริง</button><button class="btn" data-go="set">ยกเลิก</button></div>`;
const okUrl = u => /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(u) || /^http:\/\/(localhost|127\.0\.0\.1):\d+\/\S*$/.test(u);
const BADURL = 'ลิงก์ต้องขึ้นต้นด้วย https://script.google.com/ และลงท้ายด้วย /exec';
async function finish() {
  const e = $('#ue'), b = $('#fin'), p = $('#p1').value, to = { url: $('#url').value.trim(), token: $('#tok').value.trim() };
  const bad = weakPin(p) || (p !== $('#p2').value ? 'รหัสล็อกสองช่องไม่ตรงกัน' : '') || (!okUrl(to.url) ? BADURL : '') || (!to.token ? 'ใส่รหัสของทีม' : '') || (!$('#okh').checked ? 'ต้องได้รับอนุญาตจาก รพ. ก่อนใช้กับคนไข้จริง' : '');
  if (bad) return e.textContent = bad;
  b.disabled = true; e.textContent = 'กำลังทดสอบชีต…';
  try {
    await testSheet(to); await VAULT.create(p);
    VAULT.on = true; VAULT.locked = false; VAULT.put('set', { ...DEF, ...to, baseline: S.set.baseline, job: S.set.job }); await VAULT.chain;
    if (S.fail) { VAULT.wipe(); VAULT.on = false; throw new Error('บันทึกในเครื่องไม่ได้ ปิดโหมดส่วนตัวแล้วลองใหม่'); }
    raw.set('mode', 'real'); await navigator.storage?.persist?.().catch(() => { }); location.reload();
  } catch (x) { b.disabled = false; e.textContent = `ยังเปิดไม่ได้: ${why(x)}`; }
}
async function saveUrl() {
  const u = $('#url').value.trim(), t = $('#tok').value.trim(), e = $('#ue'), fail = m => { e.hidden = false; e.textContent = m; };
  if (!okUrl(u)) return fail(BADURL); if (!t) return fail('ใส่รหัสของทีม');
  let n; fail('กำลังทดสอบ…'); try { n = await testSheet({ url: u, token: t }); } catch (x) { return fail(`เชื่อมต่อไม่สำเร็จ: ${why(x)} ยังใช้ค่าเดิมอยู่`); }
  if (VAULT.locked) return;
  if (u !== S.set.url) for (const c of S.cases) { c.synced = 0; saveCase(c); } // ปลายทางใหม่ยังไม่มีเคสใดเลย
  S.set.url = u; S.set.token = t; rows = null; LS.del('cache'); saveSet(); if (view.p === 'set') render(); toast(`ชีตใช้ได้ มีเคสทดสอบ ${n} เคส`); sync();
}

// ---------- รหัสล็อก ----------
let lastAct = Date.now(), opening = false;
const IDLE = 5 * 6e4;
function lockView(msg = '') {
  $('#nav').innerHTML = ''; $('#top').innerHTML = '<div class="proto live">โหมดใช้จริง</div><div class="wrap row"><div><h1>บันทึก EMS บ้านแท่น</h1></div></div>';
  const left = +raw.get('left') || 0;
  $('#main').innerHTML = `<div class="wrap gap lock">${pinBox('pin', 'ใส่รหัสล็อก')}<p class="err" id="pe" role="alert">${esc(msg)}</p>${left ? `<p class="mut">มี ${left} เคสในเครื่องนี้ที่ยังไม่อยู่ในชีต</p>` : ''}<button class="btn" data-act="forgot">ลืมรหัสล็อก</button></div>`;
  $('#pin').focus({ preventScroll: true });
}
async function tryPin(p) {
  if (opening) return; const w = VAULT.wait(); if (w) return lockView(`ใส่ผิดหลายครั้ง รอ ${w} วินาทีแล้วลองใหม่`);
  opening = true; $('#pin').disabled = true; $('#pe').textContent = 'กำลังเปิด…';
  const ok = await VAULT.unlock(p).catch(() => false); opening = false;
  if (!ok) { const n = VAULT.miss(), t = VAULT.wait(); return lockView(t ? `รหัสไม่ถูกต้อง รอ ${t} วินาทีแล้วลองใหม่` : `รหัสไม่ถูกต้อง เหลืออีก ${5 - n} ครั้งก่อนต้องรอ`); }
  peers?.postMessage('open'); lastAct = Date.now(); loadAll(); countLeft(); render(); scrollTo(0, 0); if (view.p === 'stat') loadRows(); sync();
}
async function lockNow() {
  if (!VAULT.on || VAULT.locked) return; if ($('#sheet').open) closeSheet();
  const done = VAULT.lock(); lockView(); await done; if (VAULT.locked) { S.cases = []; S.pii = {}; S.set = { ...DEF }; rows = null; q = ''; $('#toast').innerHTML = ''; }
}
// เปิดพร้อมกันหลายหน้าต่างไม่ได้ในโหมดใช้จริง หน้าต่างที่เพิ่งปลดล็อกจะทำให้หน้าต่างอื่นล็อก ข้อมูลจึงไม่เขียนทับกัน
const peers = typeof BroadcastChannel === 'function' ? new BroadcastChannel('emsr') : null; if (peers) peers.onmessage = () => lockNow();
const idle = () => { if (VAULT.on && !VAULT.locked && Date.now() - lastAct > IDLE) lockNow(); };
for (const t of ['pointerdown', 'keydown', 'input']) document.addEventListener(t, () => { idle(); lastAct = Date.now(); }, true);
setInterval(idle, 15000);
function newPin() {
  sheet('เปลี่ยนรหัสล็อก', `${pinBox('o', 'รหัสล็อกเดิม')}${pinBox('p1', 'รหัสล็อกใหม่ 6 หลัก')}${pinBox('p2', 'ใส่รหัสใหม่อีกครั้ง')}<p class="err" id="de" role="alert"></p><button class="btn main w" id="yes">เปลี่ยนรหัส</button>`);
  $('#sheet').onclick = $('#sheet').onkeydown = null;
  $('#yes').onclick = async () => {
    const p = $('#p1').value, m = weakPin(p) || (p !== $('#p2').value ? 'รหัสใหม่สองช่องไม่ตรงกัน' : ''); if (m) return $('#de').textContent = m;
    if (VAULT.wait()) return $('#de').textContent = `รอ ${VAULT.wait()} วินาทีแล้วลองใหม่`;
    $('#yes').disabled = true; if (await VAULT.change($('#o').value, p)) { raw.del('try'); closeSheet(); toast('เปลี่ยนรหัสล็อกแล้ว'); } else { VAULT.miss(); $('#yes').disabled = false; $('#de').textContent = 'รหัสเดิมไม่ถูกต้อง'; }
  };
}
const wipeReal = () => { const n = VAULT.locked ? +raw.get('left') || 0 : unsent().length, m = VAULT.locked ? '' : named().filter(c => !c.pdf).length;
  ask('ล้างข้อมูลใช้จริงในเครื่องนี้?', `${n ? `<b>มี ${n} เคสที่ยังไม่อยู่ในชีต และจะหายถาวร</b> ` : ''}${m ? `มี ${m} เคสที่ยังไม่ได้บันทึก PDF ` : ''}เคส ชื่อ HN รหัสล็อก และลิงก์ชีตในเครื่องนี้จะถูกลบ กู้คืนไม่ได้ ข้อมูลที่ส่งเข้าชีตแล้วยังอยู่`, 'ล้างทั้งหมด', () => { VAULT.locked = true; VAULT.chain.then(() => { VAULT.wipe(); location.reload(); }); }, 1); };
function onSync() { if (VAULT.locked) return; const e = $('#sync'); if (e) e.outerHTML = syncBar(); if (view.p === 'home' && $('#list')) $('#list').innerHTML = listHTML(); if (view.p === 'case' && !S.busy && $('.bot')) $('.bot').outerHTML = bottom(cur()); if (S.fail) toast('บันทึกในเครื่องไม่ได้ พื้นที่เต็มหรือเปิดโหมดส่วนตัวอยู่'); }

// ---------- เหตุการณ์ ----------
const ACT = {
  new() { const c = addCase(); c.v.t_alert = localISO(new Date()); saveCase(c); go({ p: 'case', id: c.id, m: 'pt' }); toast(`รับแจ้ง ${hm(c.v.t_alert)} น. แตะที่เวลาเพื่อแก้ได้`); },
  sync, close: closeSheet, pdf: pdfSheet, miss: missSheet, send, xlsx, drug: drugSheet, saveurl: saveUrl, finish, lock: lockNow, newpin: newPin, forgot: wipeReal, wipereal: wipeReal,
  toreal() { raw.set('mode', 'real'); location.reload(); }, async todemo() { await lockNow(); raw.set('mode', 'demo'); location.reload(); },
  wipe() { ask('ลบชื่อและ HN?', 'ถ้ายังไม่ได้ส่งออก PDF ให้ทำก่อน เพราะชื่อและ HN ไม่มีสำรองบนคลาวด์', 'ลบชื่อและ HN', () => dropName(view.id), 1); },
  wipeall() { const n = named().filter(c => !c.pdf).length; ask('ลบชื่อและ HN ของทุกเคส?', `${n ? `<b>มี ${n} เคสที่ส่งแล้วแต่ยังไม่ได้บันทึก PDF</b> ` : ''}กู้คืนไม่ได้ และไม่มีสำรองบนคลาวด์`, 'ลบทุกเคส', () => { for (const k in S.pii) dropPii(k); savePii(); render(); toast('ลบชื่อและ HN แล้ว'); }, 1); },
  del() { const c = cur(), ok = c.sent && c.synced === c.rev; ask('ลบเคสออกจากเครื่องนี้?', ok ? 'ข้อมูลที่ส่งขึ้นคลาวด์แล้วยังอยู่ แต่ชื่อและ HN จะหายถาวร' : 'ข้อมูลล่าสุดของเคสนี้ยังไม่ได้ส่งขึ้นคลาวด์ ลบแล้วกู้คืนไม่ได้', 'ลบเคส', () => { delCase(c.id); go({ p: 'home' }); toast('ลบเคสแล้ว'); }, 1); },
  reset() { ask('ล้างทุกอย่างในเครื่องนี้?', 'เคส ชื่อ HN และการตั้งค่าทั้งหมดจะหายถาวร แล้วเริ่มใหม่ด้วยข้อมูลสมมติ', 'ล้างทั้งหมด', () => { LS.keys().forEach(LS.del); loadAll(); seedDemo(); rows = null; go({ p: 'home' }); }, 1); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.act) ACT[d.act](); else if (d.go) go({ p: d.go }); else if (d.open) go({ p: 'case', id: d.open, m: startTab(getCase(d.open)) });
  else if (d.mode) go({ ...view, m: d.mode }); else if (d.jump) { const s = $(`[data-sec="${d.jump}"]`); scrollTo(0, s.offsetTop - $('#top').offsetHeight); }
  else if (d.time) timeTap(d.time); else if (d.vit) vitSheet(d.vit); else if (d.k) chipTap(d.k, d.x); else if (d.q) quickTap(d.q, d.x);
  else if (d.dash) { dash[d.dash] = d.dash === 'days' ? +d.x : d.x; render(); } else if (d.tip) $('#tip').textContent = d.tip;
});
for (const t of ['mouseover', 'focusin']) document.addEventListener(t, e => { const b = e.target.closest?.('[data-tip]'); if (b && $('#tip')) $('#tip').textContent = b.dataset.tip; });
$('#sheet').addEventListener('close', () => { if (!$('#sheet').open) tidy(); }); // เหตุการณ์นี้มาช้า แผ่นใหม่อาจเปิดไปแล้ว
$('#sheet').addEventListener('mousedown', e => { if (e.target.id === 'sheet' && e.clientY < $('#sheet').getBoundingClientRect().top) closeSheet(); });
document.addEventListener('input', e => {
  const t = e.target, k = t.dataset.in;
  if (t.classList.contains('pin')) { t.value = t.value.replace(/\D/g, ''); if (t.id === 'pin' && t.value.length === 6) tryPin(t.value); return; }
  if (VAULT.locked) return;
  if (t.id === 'q') { q = t.value; $('#list').innerHTML = listHTML(); return; }
  if (t.id === 'base') { const x = t.value.trim(); if (x === '' || (+x >= 0 && +x <= 100)) { S.set.baseline = x; saveSet(); } return; }
  if (t.id === 'off') { S.set.offline = t.checked; saveSet(); onSync(); if (!t.checked) sync(); return; }
  if (!k) return;
  const c = cur(); let x = t.value;
  if (F[k].t === 'num') { x = x.trim(); const m = check(k, x), er = t.closest('.f').querySelector('.err'); er.hidden = !m; er.textContent = m; if (m) x = ''; }
  setVal(c, k, x); drawTop(); t.closest('.f').classList.toggle('miss', late(c) && missing(c.v).includes(k)); $('.bot').outerHTML = bottom(c);
  if (F[k].q) for (const b of t.closest('.f').querySelectorAll('[data-q]')) b.setAttribute('aria-pressed', toks(x).includes(b.dataset.x));
});
addEventListener('online', () => { onSync(); sync(); }); addEventListener('offline', onSync);
document.addEventListener('visibilitychange', () => { if (document.hidden) return; idle(); sync(); });
setInterval(sync, 60000);
if (!VAULT.on) { loadAll(); if (!LS.get('seeded', 0)) seedDemo(); }
const hot = window.claude?.hot; // หน้าใหม่บน claude.ai จะโหลดซ้ำ ให้กลับมาหน้าจอเดิม
const boot = d => { if (d?.view) { view = d.view; q = d.q || ''; dash = d.dash || dash; } render(); if (view.p === 'stat') loadRows(); sync(); };
hot?.snapshot?.(() => ({ view, q, dash }));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
if ('serviceWorker' in navigator && !ART) navigator.serviceWorker.register('sw.js').catch(() => { });
