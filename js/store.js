// เก็บข้อมูลในเครื่อง และส่งขึ้นคลาวด์ (Google Sheets หรือคลาวด์จำลอง)
const S = { cases: [], pii: {}, cloud: [], set: {}, busy: false, err: '', fail: false };
const DEF = { url: '', token: '', offline: false, baseline: '', job: '', rec: '' };
const LS = {
  get(k, d) { try { const x = localStorage.getItem('ems.' + k); return x == null ? d : JSON.parse(x); } catch { return d; } },
  put(k, x) { try { localStorage.setItem('ems.' + k, JSON.stringify(x)); S.fail = false; } catch { S.fail = true; } },
  del(k) { try { localStorage.removeItem('ems.' + k); } catch { } },
  keys() { try { return Object.keys(localStorage).filter(k => k.startsWith('ems.')).map(k => k.slice(4)); } catch { return []; } },
};
function loadAll() {
  S.set = { ...DEF, ...LS.get('set', {}) };
  S.pii = LS.get('pii', {});
  S.cloud = LS.get('cloud', []);
  S.cases = LS.keys().filter(k => k.startsWith('case.')).map(k => LS.get(k)).filter(Boolean).map(c => (upgrade(c.v), c)).sort((a, b) => b.created.localeCompare(a.created));
}
const saveSet = () => LS.put('set', S.set), savePii = () => LS.put('pii', S.pii), saveCloud = () => LS.put('cloud', S.cloud);
const saveCase = c => LS.put('case.' + c.id, c);
const getCase = id => S.cases.find(c => c.id === id);
function newId(d) {
  const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(4));
  return `${String(d.getFullYear()).slice(2)}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${[...r].map(x => a[x % a.length]).join('')}`;
}
function addCase() {
  const d = new Date(), c = { id: newId(d), created: localISO(d), sent: false, rev: 1, synced: 0, v: {} };
  if (S.set.job) c.v.job = S.set.job;
  if (S.set.rec) { S.pii[c.id] = { recorder: S.set.rec }; savePii(); }
  S.cases.unshift(c); saveCase(c); return c;
}
const val = (c, k) => F[k].pii ? (S.pii[c.id] || {})[k] : c.v[k];
function setVal(c, k, x) {
  if (F[k].pii) { (S.pii[c.id] ||= {})[k] = x; savePii(); if (k === 'recorder') { S.set.rec = x; saveSet(); } return; }
  if (x == null || x === '' || (Array.isArray(x) && !x.length)) delete c.v[k]; else c.v[k] = x;
  if (k === 'job') { S.set.job = x; saveSet(); }
  c.rev++; saveCase(c);
}
function delCase(id) { S.cases = S.cases.filter(c => c.id !== id); LS.del('case.' + id); delete S.pii[id]; savePii(); }

// สร้างแถวสำหรับคลาวด์: ใช้เฉพาะ CLOUD_KEYS และตัดชื่อ/HN ที่เผลอพิมพ์ในช่องข้อความ
function toRow(c) {
  const p = S.pii[c.id] || {}, bad = [];
  for (const k of ['name', 'hn', 'recorder']) {
    const s = String(p[k] || '').trim(); if (!s) continue;
    bad.push(s);
    if (k !== 'hn') bad.push(...s.split(/\s+/).map(w => w.replace(/^(นางสาว|นาย|นาง|ด\.ช\.|ด\.ญ\.|น\.ส\.)/, '')).filter(w => w.length > 2));
  }
  bad.sort((a, b) => b.length - a.length);
  const r = { id: c.id, updated: localISO(new Date()), pct: pct(c.v) };
  for (const k of CLOUD_KEYS) {
    if (!shown(k, c.v) || !filled(k, c.v)) { r[k] = ''; continue; }
    let x = c.v[k];
    if (F[k].t === 'text' || F[k].t === 'area') for (const b of bad) x = x.split(b).join('[ตัดออก]');
    r[k] = Array.isArray(x) ? x.join(',') : String(x);
  }
  return r;
}
function fromRow(r) {
  const v = {};
  for (const k of CLOUD_KEYS) if (r[k] != null && r[k] !== '') v[k] = String(r[k]);
  upgrade(v);
  for (const k of CLOUD_KEYS) if (F[k].t === 'many' && typeof v[k] === 'string') v[k] = v[k].split(',');
  return { id: String(r.id), v };
}
const offline = () => S.set.offline || navigator.onLine === false;
const pending = () => S.cases.filter(c => c.sent && c.synced !== c.rev);
const why = e => e.name === 'TimeoutError' ? 'เซิร์ฟเวอร์ไม่ตอบ' : e.name === 'TypeError' || e.name === 'SyntaxError' ? 'ติดต่อปลายทางไม่ได้' : e.message;
async function api(body) {
  // text/plain เพื่อไม่ให้เบราว์เซอร์ยิง preflight ซึ่ง Apps Script ไม่รองรับ
  const res = await fetch(S.set.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token: S.set.token, ...body }), signal: AbortSignal.timeout ? AbortSignal.timeout(25000) : undefined });
  const j = await res.json(); if (!j.ok) throw new Error(j.error || 'ส่งไม่สำเร็จ'); return j;
}
async function sync() {
  if (S.busy || offline()) return false;
  const list = pending().map(c => ({ c, rev: c.rev, row: toRow(c) }));
  if (!list.length) return true;
  S.busy = true; S.err = ''; onSync();
  try {
    if (S.set.url) await api({ action: 'upsert', rows: list.map(x => x.row) });
    else {
      await new Promise(r => setTimeout(r, 500));
      for (const { row } of list) { const i = S.cloud.findIndex(r => r.id === row.id); if (i < 0) S.cloud.push(row); else S.cloud[i] = row; }
      saveCloud();
    }
    for (const { c, rev } of list) if (getCase(c.id) === c) { c.synced = rev; saveCase(c); } // แก้ระหว่างส่ง จะยังค้างรอบถัดไป
  } catch (e) { S.err = why(e); }
  S.busy = false; onSync(); return !S.err;
}
async function pull() { // ข้อมูลสำหรับแดชบอร์ด
  if (S.set.url && !offline()) { const j = await api({ action: 'list' }); LS.put('cache', j.rows); return j.rows; }
  return S.set.url ? LS.get('cache', []) : S.cloud;
}
