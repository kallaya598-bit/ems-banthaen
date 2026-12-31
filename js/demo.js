// ข้อมูลสมมติทั้งหมด สร้างด้วยสูตรสุ่มแบบคงที่ ไม่ได้มาจากคนไข้จริง
function seedDemo() {
  let s = 20261226; const R = () => ((s = Math.imul(s ^ s >>> 15, s | 1), s ^= s + Math.imul(s ^ s >>> 7, s | 61), (s ^ s >>> 14) >>> 0) / 4294967296);
  const rnd = (a, b) => Math.round(a + R() * (b - a)), pick = a => a[Math.floor(R() * a.length)], now = Date.now();
  const at = (d, m) => localISO(new Date(+d + m * 6e4));
  const full = (d, tr) => {
    const go = rnd(6, 18), sc = go + rnd(10, 24), e = pick([4, 4, 4, 3]), w = pick([5, 5, 4]), sat = rnd(90, 99);
    return {
      type: tr ? 'trauma' : 'non', t_alert: at(d, 0), t_scene: at(d, go), t_hosp: at(d, sc), age: String(rnd(18, 88)), sex: pick(['m', 'f']),
      s_call: tr ? pick(['รถจักรยานยนต์ล้มเอง', 'พลัดตกจากที่สูง 2 เมตร', 'รถชนกันบริเวณสี่แยก']) : pick(['หายใจเหนื่อย', 'ปวดท้องมาก', 'ซึมลง เรียกตอบช้า', 'เวียนศีรษะ หน้ามืด']),
      s_scene: tr ? 'รู้สึกตัว มีแผลถลอก ปวดบริเวณที่บาดเจ็บ' : 'รู้สึกตัว อ่อนเพลีย นอนอยู่บนเตียง', b_now: tr ? 'ก่อนมา 20 นาที เกิดอุบัติเหตุ ไม่สลบ' : 'เริ่มมีอาการก่อนมา 2 ชั่วโมง', b_past: pick(['ความดันโลหิตสูง', 'เบาหวาน', 'ปฏิเสธโรคประจำตัว']),
      avpu: e === 4 ? 'A' : 'V', pos: pick(['flat', 'head']), re_R: ['same'], air: ['clear'], cspine: tr ? 'sus' : 'no', iA: tr ? ['spine'] : ['none'], ...(tr ? { spine_k: ['collar', 'lsb'] } : {}), re_A: ['same'],
      rr: String(rnd(16, 28)), breath: [sat < 94 ? 'dysp' : 'spont'], spo2: String(sat), trachea: 'mid', subq: 'no', bs: 'n', iB: sat < 95 ? ['o2', 'msat'] : ['none'], ...(sat < 95 ? { o2_type: 'cannula', o2_rate: '3' } : {}), re_B: [sat < 95 ? 'better' : 'same'], re_B_sat: String(Math.min(100, sat + 3)),
      ga: ['normal'], cap: 'le2', bp: `${rnd(98, 172)}/${rnd(58, 98)}`, pulse: String(rnd(62, 122)), rhythm: ['full', 'reg'], bt: (36 + R() * 2).toFixed(1), bleed: 'no', iC: ['iv', 'mvs'], iv_n: '0.9% NSS 1000 ml', iv_rate: pick(['80', '100', '120']), re_C: ['same'],
      gcs: `${e}-${w}-6`, pr_mm: '3', pr_rx: 'RTL', pl_mm: '3', pl_rx: 'RTL', dtx: String(rnd(82, 210)), iD: ['none'], re_D: ['same'],
      wound: tr ? 'yes' : 'no', ...(tr ? { wound_n: 'แผลถลอกแขนและเข่าขวา' } : {}), deform: 'no', iE: tr ? ['wcare'] : ['none'], re_E: ['same'], rec: 'เฝ้าระวังสัญญาณชีพต่อเนื่องที่ห้องฉุกเฉิน', job: 'พยาบาลวิชาชีพ',
    };
  };
  const often = ['re_R', 're_A', 're_C', 're_D', 're_E', 're_B_sat', 'pr_mm', 'pr_rx', 'pl_mm', 'pl_rx', 'bt', 'cap', 'b_past', 'rec', 't_scene', 'ga', 'rhythm', 'bs'];
  S.cloud = [];
  for (let i = 0; i < 54; i++) {
    const d = new Date(now - (i * 3.1 + 2 + R() * 2) * 864e5); d.setHours(rnd(0, 23), rnd(0, 59), 0, 0);
    const v = full(d, R() < .42); for (const k of often) if (R() < .24) delete v[k];
    const c = { id: newId(d), v }; S.cloud.push({ ...toRow(c), updated: localISO(d) });
  }
  const mk = (ago, v, p, sent) => { const d = new Date(now - ago * 6e4), c = { id: newId(d), created: localISO(d), sent, rev: 1, synced: sent ? 1 : 0, v: v(d) }; S.cases.push(c); S.pii[c.id] = p; saveCase(c); return c; };
  mk(21, d => ({ type: 'trauma', t_alert: at(d, 0), t_scene: at(d, 9), avpu: 'V', bp: '102/64', pulse: '112', spo2: '93', gcs: '3-4-6', iA: ['spine'], iB: ['o2'], job: 'พยาบาลวิชาชีพ' }), {}, false);
  const c = mk(1500, d => ({ ...full(d, true), pos: 'flat', age: '45', sex: 'm', avpu: 'V', gcs: '3-4-6', spo2: '92', iB: ['o2', 'msat', 'obs'], o2_type: 'mask c bag', o2_rate: '10', re_B: ['better'], re_B_b: 'หายใจเหนื่อยลดลง พูดเป็นประโยคได้', re_B_sat: '98', trachea: 'mid',
    s_call: 'รถจักรยานยนต์ชนเสาไฟฟ้า มีผู้บาดเจ็บ 1 ราย', s_scene: 'นอนหงายข้างถนน เรียกลืมตา สับสนเล็กน้อย มีแผลที่หน้าผากและต้นขาขวาผิดรูป', b_now: 'ก่อนมา 20 นาที ขับรถจักรยานยนต์เสียหลักชนเสาไฟฟ้า สวมหมวกนิรภัย จำเหตุการณ์ไม่ได้ ไม่อาเจียน ปวดต้นขาขวามาก ขยับไม่ได้', b_past: 'ความดันโลหิตสูง รับประทานยาสม่ำเสมอ ปฏิเสธแพ้ยา',
    bleed: 'yes', bleed_n: 'ต้นขาขวา', iC: ['iv', 'press', 'mvs'], iv_n: '0.9% NSS 1000 ml', iv_rate: '120', ga: ['sweat', 'cold'], cap: 'gt2', bp: '96/58', pulse: '118', rhythm: ['reg'], wound: 'yes', wound_n: 'หน้าผาก 3 ซม. และต้นขาขวา 5 ซม.', deform: 'yes', deform_n: 'ต้นขาขวาผิดรูป', iE: ['stop', 'splint', 'wcare', 'warm'], iA: ['spine'], spine_k: ['collar', 'lsb', 'helmet'],
    rec: 'แจ้งห้องฉุกเฉินเตรียมรับผู้บาดเจ็บ ติดตามสัญญาณชีพและระดับความรู้สึกตัวต่อเนื่อง' }), { name: 'นายสมมติ ตัวอย่าง', hn: '000000', recorder: 'ผู้บันทึก ตัวอย่าง' }, true);
  S.cloud.push(toRow(c)); S.cases.sort((a, b) => b.created.localeCompare(a.created));
  saveCloud(); savePii(); LS.put('seeded', 1);
}
