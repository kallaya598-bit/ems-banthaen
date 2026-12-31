// โหมดใช้จริง: ข้อมูลทุกอย่างในเครื่องเข้ารหัสด้วย AES-GCM เปิดได้ด้วยรหัสล็อก 6 หลักเท่านั้น
// กุญแจข้อมูลสุ่มครั้งเดียว แล้วห่อด้วยกุญแจที่ได้จากรหัสล็อก (PBKDF2) เปลี่ยนรหัสล็อกได้โดยไม่ต้องเข้ารหัสเคสใหม่
// โหมดฝึกใช้คีย์ ems.* ส่วนโหมดใช้จริงใช้ emsr.* ข้อมูลสองโหมดจึงไม่ปนกัน
const raw = {
  get(k) { try { return localStorage.getItem('emsr.' + k); } catch { return null; } },
  set(k, x) { localStorage.setItem('emsr.' + k, x); },
  del(k) { try { localStorage.removeItem('emsr.' + k); } catch { } },
  keys() { try { return Object.keys(localStorage).filter(k => k.startsWith('emsr.')).map(k => k.slice(5)); } catch { return []; } },
};
const b64 = u => { let s = ''; for (const x of new Uint8Array(u)) s += String.fromCharCode(x); return btoa(s); };
const unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const VAULT = {
  on: raw.get('mode') === 'real', locked: raw.get('mode') === 'real', bad: 0, key: null, mem: {}, chain: Promise.resolve(),
  able: () => !!(globalThis.crypto && crypto.subtle), exists: () => !!raw.get('meta'),
  async kek(pin, salt, it) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: it }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async wrap(pin, dk) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), it = 600000;
    raw.set('meta', JSON.stringify({ v: 1, it, salt: b64(salt), iv: b64(iv), dk: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.kek(pin, salt, it), dk)) }));
  },
  async unwrap(pin) { // คืน null เมื่อรหัสผิด
    const m = JSON.parse(raw.get('meta')), k = await this.kek(pin, unb(m.salt), m.it);
    try { return await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb(m.iv) }, k, unb(m.dk)); } catch { return null; }
  },
  use(dk) { return crypto.subtle.importKey('raw', dk, 'AES-GCM', false, ['encrypt', 'decrypt']).then(k => this.key = k); },
  async create(pin) { const dk = crypto.getRandomValues(new Uint8Array(32)); await this.wrap(pin, dk); await this.use(dk); this.mem = {}; },
  // ใส่ผิดครบ 5 ครั้งต้องรอ และรอนานขึ้นทุกครั้ง
  wait() { const t = JSON.parse(raw.get('try') || '{"n":0,"until":0}'); return Math.max(0, Math.ceil((t.until - Date.now()) / 1000)); },
  miss() { const t = JSON.parse(raw.get('try') || '{"n":0,"until":0}'); t.n++; t.until = t.n < 5 ? 0 : Date.now() + Math.min(900, 30 * 2 ** (t.n - 5)) * 1000; raw.set('try', JSON.stringify(t)); return t.n; },
  async unlock(pin) {
    const dk = await this.unwrap(pin); if (!dk) return false;
    raw.del('try'); await this.use(dk); this.mem = {}; this.bad = 0;
    for (const k of raw.keys().filter(k => k.startsWith('d.')).map(k => k.slice(2))) {
      try { const u = unb(raw.get('d.' + k)); this.mem[k] = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: new TextEncoder().encode(k) }, this.key, u.subarray(12))); }
      catch { this.bad++; } // ไม่ลบของที่อ่านไม่ได้
    }
    this.locked = false; return true;
  },
  async seal(k) {
    const j = this.mem[k]; if (j === undefined) return raw.del('d.' + k);
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(k) }, this.key, new TextEncoder().encode(j)));
    if (this.mem[k] === undefined) return raw.del('d.' + k);
    const u = new Uint8Array(12 + ct.length); u.set(iv); u.set(ct, 12); raw.set('d.' + k, b64(u));
  },
  put(k, x) { if (this.locked) return; this.mem[k] = JSON.stringify(x); this.queue(k); },
  del(k) { if (this.locked) return; delete this.mem[k]; raw.del('d.' + k); this.queue(k); },
  queue(k) { this.chain = this.chain.then(() => this.seal(k)).then(() => { S.fail = false; }, () => { S.fail = true; onSync(); }); },
  async lock() { this.locked = true; await this.chain; if (this.locked) { this.key = null; this.mem = {}; } },
  async change(old, pin) { const dk = await this.unwrap(old); if (!dk) return false; await this.wrap(pin, dk); return true; },
  wipe() { this.mem = {}; for (const k of raw.keys()) raw.del(k); },
};
const weakPin = p => !/^\d{6}$/.test(p) ? 'รหัสล็อกต้องเป็นตัวเลข 6 หลัก' : /^(\d)\1{5}$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p) ? 'รหัสนี้เดาง่ายเกินไป เลือกเลขอื่น' : '';
