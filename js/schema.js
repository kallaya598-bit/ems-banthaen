// โครงฟอร์ม BTH-EMS Record: ทุกช่องในแอป, PDF, Excel และ Google Sheets อ้างอิงจากไฟล์นี้
// t: one = เลือกได้หนึ่ง, many = เลือกได้หลายอย่าง, num, bp, gcs, text, area, time
// pii: true = ข้อมูลระบุตัวบุคคล เก็บในเครื่องเท่านั้น ห้ามส่งขึ้นคลาวด์
const has = (a, x) => Array.isArray(a) && a.includes(x);
const RE = [['same', 'คงเดิม'], ['better', 'ทุเลา'], ['other', 'อื่นๆ']];
const NONE = ['none', 'ไม่จำเป็น'];
const ALONE = ['none', 'same']; // เลือกแล้วต้องอยู่เดี่ยว: ไม่จำเป็น, คงเดิม
const FOUND = [['no', 'ไม่พบ'], ['yes', 'พบ']];
const RX = [['RTL', 'RTL'], ['SL', 'SL'], ['NRTL', 'NRTL']];

const F = {
  type: { l: 'ประเภท', t: 'one', o: [['trauma', 'Trauma'], ['non', 'Non-trauma']], req: 1 },
  t_alert: { l: 'รับแจ้ง', t: 'time', req: 1 },
  t_scene: { l: 'ถึงที่เกิดเหตุ', t: 'time', req: 1 },
  t_hosp: { l: 'ถึงโรงพยาบาล', t: 'time', req: 1 },

  name: { l: 'ชื่อผู้ป่วย', t: 'text', pii: 1 },
  hn: { l: 'Hospital Number', t: 'text', pii: 1 },
  age: { l: 'อายุ', t: 'num', u: 'ปี', max: 120, req: 1 },
  sex: { l: 'เพศ', t: 'one', o: [['m', 'ชาย'], ['f', 'หญิง']], req: 1 },

  s_call: { l: 'อาการ/เหตุการณ์รับแจ้ง', t: 'area', q: ['อุบัติเหตุจราจร', 'พลัดตกหกล้ม', 'หายใจเหนื่อย', 'เจ็บหน้าอก', 'หมดสติ', 'ชัก', 'แขนขาอ่อนแรง', 'ปวดท้อง'], req: 1 },
  s_scene: { l: 'อาการ ณ จุดเกิดเหตุ', t: 'area', q: ['รู้สึกตัวดี', 'สับสน', 'ไม่รู้สึกตัว', 'นอนหงาย', 'มีแผลเลือดออก'], req: 1 },
  b_now: { l: 'ประวัติการเจ็บป่วยปัจจุบัน', t: 'area', req: 1 },
  b_past: { l: 'ประวัติในอดีต/โรคประจำตัว', t: 'area', q: ['ปฏิเสธโรคประจำตัว', 'ความดันโลหิตสูง', 'เบาหวาน', 'โรคหัวใจ', 'โรคหลอดเลือดสมอง', 'โรคไต', 'หอบหืด/COPD', 'ปฏิเสธแพ้ยา'], req: 1 },

  avpu: { l: 'Response', t: 'one', o: [['A', 'Alert'], ['V', 'Verbal'], ['P', 'Pain response'], ['U', 'Unconscious']], req: 1 },
  pos: { l: 'จัด Position', t: 'one', o: [['flat', 'นอนหงายราบ'], ['head', 'ศีรษะสูง'], ['other', 'อื่นๆ']], req: 1 },
  pos_n: { l: 'ระบุท่า', t: 'text', q: ['นอนตะแคง', 'นั่ง', 'ยกปลายเท้าสูง'], when: v => v.pos === 'other', req: 1 },
  re_R: { l: 'ประเมินซ้ำ', t: 'many', o: RE, req: 1 },
  re_R_n: { l: 'ประเมินซ้ำ: อื่นๆ', s: 'อื่นๆ ระบุ', t: 'text', when: v => has(v.re_R, 'other'), req: 1 },

  air: { l: 'Airway', t: 'many', o: [['clear', 'Clear'], ['obs', 'Obstructed'], ['art', 'Artificial']], req: 1 },
  cspine: { l: 'C-spine injury', t: 'one', o: [['yes', 'มี'], ['sus', 'สงสัย'], ['no', 'ไม่มี']], req: 1 },
  iA: { l: 'Clear airway', t: 'many', o: [NONE, ['suction', 'Suction secretion'], ['open', 'Open airway'], ['fb', 'Remove FB'], ['opa', 'Apply OPA'], ['ett', 'ET tube intubation'], ['spine', 'Spine stabilizer']], req: 1 },
  ett_time: { l: 'เวลาใส่ ET tube', t: 'time', when: v => has(v.iA, 'ett'), req: 1 },
  ett_try: { l: 'จำนวนครั้ง (attempt)', t: 'num', max: 20, when: v => has(v.iA, 'ett'), req: 1 },
  ett_no: { l: 'ET Tube No.', t: 'num', dec: 1, max: 12, when: v => has(v.iA, 'ett'), req: 1 },
  ett_deep: { l: 'ความลึก', t: 'num', dec: 1, u: 'cm', max: 40, when: v => has(v.iA, 'ett'), req: 1 },
  spine_k: { l: 'อุปกรณ์ดามกระดูกสันหลัง', t: 'many', o: [['collar', 'Hard collar'], ['lsb', 'LSB'], ['scoop', 'Scoop'], ['ked', 'KED'], ['helmet', 'Helmet removal']], when: v => has(v.iA, 'spine'), req: 1 },
  re_A: { l: 'ประเมินซ้ำ', t: 'many', o: RE, req: 1 },
  re_A_b: { l: 'ประเมินซ้ำ: ทุเลา', s: 'ทุเลา ระบุ', t: 'area', q: ['หายใจโล่งขึ้น', 'เสมหะลดลง'], when: v => has(v.re_A, 'better') },
  re_A_n: { l: 'ประเมินซ้ำ: อื่นๆ', s: 'อื่นๆ ระบุ', t: 'area', when: v => has(v.re_A, 'other'), req: 1 },

  rr: { l: 'RR', t: 'num', u: '/min', max: 99, req: 1 },
  breath: { l: 'ลักษณะการหายใจ', t: 'many', o: [['spont', 'Spontaneous'], ['dysp', 'Dyspnea'], ['apnea', 'Apnea'], ['hyper', 'Hyperventilation']], req: 1 },
  spo2: { l: 'O2 sat (RA)', t: 'num', u: '%', max: 100, req: 1 },
  trachea: { l: 'Trachea', t: 'one', o: [['mid', 'In midline'], ['R', 'Right shift'], ['L', 'Left shift']] },
  subq: { l: 'Subcutaneous emphysema', t: 'one', o: FOUND },
  bs: { l: 'Breath sound', t: 'one', o: [['n', 'Normal'], ['ab', 'Abnormal']], req: 1 },
  bs_n: { l: 'ระบุเสียงผิดปกติ', t: 'text', q: ['Wheezing', 'Crepitation', 'Rhonchi', 'Stridor', 'Decreased'], when: v => v.bs === 'ab', req: 1 },
  iB: { l: 'ดูแลการหายใจ', t: 'many', o: [NONE, ['o2', 'O2 delivery'], ['bvm', 'Bag-valve-mask'], ['et', 'On ET tube'], ['neb', 'พ่นยา'], ['msat', 'Monitor O2 sat'], ['obs', 'Observe respiratory']], req: 1 },
  o2_type: { l: 'ชนิด O2', t: 'text', q: ['Cannula', 'Simple mask', 'Mask c bag'], hint: 'เช่น cannula, mask c bag', when: v => has(v.iB, 'o2'), req: 1 },
  o2_rate: { l: 'อัตรา O2', t: 'num', u: 'LPM', max: 60, when: v => has(v.iB, 'o2'), req: 1 },
  bvm_rate: { l: 'อัตรา O2 ผ่าน BVM', t: 'num', u: 'LPM', max: 60, when: v => has(v.iB, 'bvm'), req: 1 },
  et_k: { l: 'On ET tube', t: 'many', o: [['equal', 'Equal breath sound both lungs'], ['care', 'ดูแล ET tube']], when: v => has(v.iB, 'et'), req: 1 },
  neb_n: { l: 'ยาที่พ่น', t: 'area', when: v => has(v.iB, 'neb'), req: 1 },
  re_B: { l: 'ประเมินซ้ำ', t: 'many', o: RE, req: 1 },
  re_B_sat: { l: 'O2 sat หลังดูแล', t: 'num', pad: 1, u: '%', max: 100, req: 1 },
  re_B_b: { l: 'ประเมินซ้ำ: ทุเลา', s: 'ทุเลา ระบุ', t: 'area', q: ['หายใจเหนื่อยลดลง', 'พูดเป็นประโยคได้'], when: v => has(v.re_B, 'better') },
  re_B_n: { l: 'ประเมินซ้ำ: อื่นๆ', s: 'อื่นๆ ระบุ', t: 'area', when: v => has(v.re_B, 'other'), req: 1 },

  ga: { l: 'General appearance', t: 'many', o: [['normal', 'Normal'], ['sweat', 'Sweating'], ['cold', 'Cold'], ['warm', 'Warm']], req: 1 },
  cap: { l: 'Capillary filling', t: 'one', o: [['le2', '1-2 sec'], ['gt2', '> 2 sec']], req: 1 },
  bp: { l: 'BP', t: 'bp', u: 'mmHg', req: 1 },
  pulse: { l: 'Pulse', t: 'num', u: '/min', max: 300, req: 1 },
  rhythm: { l: 'ลักษณะชีพจร', t: 'many', o: [['full', 'Full'], ['reg', 'Regular'], ['irr', 'Irregular'], ['abs', 'Absence']], req: 1 },
  bt: { l: 'BT', t: 'num', dec: 1, u: '°C', min: 20, max: 45, req: 1 },
  bleed: { l: 'Major bleeding', t: 'one', o: FOUND, req: 1 },
  bleed_n: { l: 'ระบุตำแหน่งเลือดออก', t: 'text', when: v => v.bleed === 'yes', req: 1 },
  iC: { l: 'ดูแลระบบไหลเวียนโลหิต', t: 'many', o: [NONE, ['cpr', 'CPR'], ['iv', 'IV fluid'], ['press', 'Pressure stop bleeding'], ['mvs', 'Monitor V/S']], req: 1 },
  cpr_t: { l: 'เริ่ม CPR', t: 'time', when: v => has(v.iC, 'cpr'), req: 1 },
  iv_n: { l: 'ชนิดสารน้ำ', t: 'text', q: ['0.9% NSS 1000 ml', 'LRS 1000 ml', '5% D/N/2 1000 ml'], when: v => has(v.iC, 'iv'), req: 1 },
  iv_rate: { l: 'Rate', t: 'num', u: 'cc/hr', max: 9999, when: v => has(v.iC, 'iv'), req: 1 },
  drugs: { l: 'ยาที่ให้', t: 'area', hint: 'ชื่อยา ขนาด เวลา' },
  re_C: { l: 'ประเมินซ้ำ', t: 'many', o: RE, req: 1 },
  re_C_b: { l: 'ประเมินซ้ำ: ทุเลา', s: 'ทุเลา ระบุ', t: 'area', q: ['เลือดหยุด', 'ชีพจรแรงขึ้น', 'ปลายมือปลายเท้าอุ่นขึ้น'], when: v => has(v.re_C, 'better') },
  re_C_n: { l: 'ประเมินซ้ำ: อื่นๆ', s: 'อื่นๆ ระบุ', t: 'area', when: v => has(v.re_C, 'other'), req: 1 },

  gcs: { l: 'GCS แรกรับ', t: 'gcs', req: 1 },
  pr_mm: { l: 'Pupil Rt', t: 'num', dec: 1, u: 'mm', max: 10, req: 1 },
  pr_rx: { l: 'ปฏิกิริยา Rt', t: 'one', o: RX, req: 1 },
  pl_mm: { l: 'Pupil Lt', t: 'num', dec: 1, u: 'mm', max: 10, req: 1 },
  pl_rx: { l: 'ปฏิกิริยา Lt', t: 'one', o: RX, req: 1 },
  ekg: { l: 'EKG', t: 'text', q: ['Normal sinus rhythm', 'Sinus tachycardia', 'Sinus bradycardia', 'AF', 'VT', 'VF', 'PEA', 'Asystole'] },
  dtx: { l: 'DTX stat', t: 'num', u: 'mg%', max: 999 },
  iD: { l: 'ดูแลความรู้สึกตัว/คลื่นไฟฟ้าหัวใจ', t: 'many', o: [NONE, ['ekgm', 'EKG monitor'], ['defib', 'Defibrillation'], ['cardio', 'Cardioversion'], ['ekgc', 'ประเมิน EKG ต่อเนื่อง'], ['glu', '50% glucose 50 ml iv']], req: 1 },
  re_D: { l: 'ประเมินซ้ำ', t: 'many', o: RE, req: 1 },
  re_D_b: { l: 'ประเมินซ้ำ: ทุเลา', s: 'ทุเลา ระบุ', t: 'area', q: ['รู้สึกตัวดีขึ้น', 'ทำตามคำสั่งได้'], when: v => has(v.re_D, 'better') },
  re_D_n: { l: 'ประเมินซ้ำ: อื่นๆ', s: 'อื่นๆ ระบุ', t: 'area', when: v => has(v.re_D, 'other'), req: 1 },

  wound: { l: 'Wound', t: 'one', o: FOUND, req: 1 },
  wound_n: { l: 'ตำแหน่งแผล', t: 'area', when: v => v.wound === 'yes', req: 1 },
  deform: { l: 'Deformity', t: 'one', o: FOUND, req: 1 },
  deform_n: { l: 'ระบุ Deformity', t: 'area', when: v => v.deform === 'yes', req: 1 },
  iE: { l: 'การดูแล', t: 'many', o: [NONE, ['stop', 'Stop bleeding'], ['splint', 'Splint'], ['wcare', 'Wound care'], ['warm', 'Keep warm']], req: 1 },
  re_E: { l: 'ประเมินซ้ำ', t: 'many', o: RE, req: 1 },
  re_E_b: { l: 'ประเมินซ้ำ: ทุเลา', s: 'ทุเลา ระบุ', t: 'area', q: ['ปวดลดลง', 'เลือดซึมลดลง'], when: v => has(v.re_E, 'better') },
  re_E_n: { l: 'ประเมินซ้ำ: อื่นๆ', s: 'อื่นๆ ระบุ', t: 'area', when: v => has(v.re_E, 'other'), req: 1 },

  rec: { l: 'Recommendation', t: 'area', q: ['แจ้ง ER เตรียมรับผู้ป่วย', 'เฝ้าระวังสัญญาณชีพต่อเนื่อง', 'เฝ้าระวังระดับความรู้สึกตัว', 'ติดตาม O2 sat ต่อเนื่อง'], req: 1 },
  recorder: { l: 'ผู้บันทึก', t: 'text', pii: 1 },
  job: { l: 'ตำแหน่ง', t: 'text', q: ['พยาบาลวิชาชีพ'], req: 1 },
};

// [รหัส, ป้ายสั้น, หัวข้อ, กลุ่มช่อง]
const SECS = [
  ['T', 'เวลา', 'เวลาและประเภท', [['', ['t_alert', 't_scene', 't_hosp', 'type']]]],
  ['I', 'ผู้ป่วย', 'I · Identify', [['', ['name', 'age', 'sex', 'hn']]]],
  ['S', 'อาการ', 'S · Situation', [['', ['s_call', 's_scene']]]],
  ['G', 'ประวัติ', 'B · Background', [['', ['b_now', 'b_past']]]],
  ['R', 'Response', 'Response', [['ประเมิน', ['avpu']], ['การดูแล', ['pos', 'pos_n']], ['ประเมินซ้ำ', ['re_R', 're_R_n']]]],
  ['A', 'Airway', 'Airway c Protect C-spine', [['ประเมิน', ['air', 'cspine']], ['การดูแล', ['iA', 'ett_time', 'ett_try', 'ett_no', 'ett_deep', 'spine_k']], ['ประเมินซ้ำ', ['re_A', 're_A_b', 're_A_n']]]],
  ['B', 'Breathing', 'Breathing', [['ประเมิน', ['rr', 'spo2', 'breath', 'trachea', 'subq', 'bs', 'bs_n']], ['การดูแล', ['iB', 'o2_type', 'o2_rate', 'bvm_rate', 'et_k', 'neb_n']], ['ประเมินซ้ำ', ['re_B', 're_B_sat', 're_B_b', 're_B_n']]]],
  ['C', 'Circulation', 'Circulation', [['ประเมิน', ['bp', 'pulse', 'rhythm', 'bt', 'ga', 'cap', 'bleed', 'bleed_n']], ['การดูแล', ['iC', 'cpr_t', 'iv_n', 'iv_rate', 'drugs']], ['ประเมินซ้ำ', ['re_C', 're_C_b', 're_C_n']]]],
  ['D', 'Disability', 'Disability/Defib.', [['ประเมิน', ['gcs', 'pr_mm', 'pr_rx', 'pl_mm', 'pl_rx', 'ekg', 'dtx']], ['การดูแล', ['iD']], ['ประเมินซ้ำ', ['re_D', 're_D_b', 're_D_n']]]],
  ['E', 'Exposure', 'Exposure', [['ประเมิน', ['wound', 'wound_n', 'deform', 'deform_n']], ['การดูแล', ['iE']], ['ประเมินซ้ำ', ['re_E', 're_E_b', 're_E_n']]]],
  ['Z', 'ส่งต่อ', 'R · Recommendation', [['', ['rec', 'recorder', 'job']]]],
];
for (const [s, , , g] of SECS) for (const [, ks] of g) for (const k of ks) F[k].sec = s;
const SEC_NAME = Object.fromEntries(SECS.map(s => [s[0], s[2]]));
const KEYS = SECS.flatMap(s => s[3].flatMap(g => g[1]));
const CLOUD_KEYS = KEYS.filter(k => !F[k].pii); // รายการเดียวที่อนุญาตให้ออกจากเครื่อง

// ข้อมูลรุ่นแรกเก็บประเมินซ้ำได้ค่าเดียว และใช้ช่องรายละเอียดร่วมกัน
function upgrade(v) {
  for (const s of 'RABCDE') {
    const k = 're_' + s, old = typeof v[k] === 'string'; if (!v[k]) continue; if (old) v[k] = v[k].split(',');
    if (old && s !== 'R' && v[k].join() === 'better' && v[k + '_n']) { v[k + '_b'] = v[k + '_n']; delete v[k + '_n']; }
  }
  return v;
}
const shown = (k, v) => !F[k].when || !!F[k].when(v);
function filled(k, v) {
  const x = v[k], t = F[k].t;
  if (t === 'many') return Array.isArray(x) && x.length > 0;
  if (t === 'gcs') return /^[1-4]-[1-5T]-[1-6]$/.test(x || '');
  if (t === 'bp') return /^\d+\/\d+$/.test(x || '');
  return x != null && String(x).trim() !== '';
}
// ความครบถ้วน = ช่องที่ต้องกรอกซึ่งมีข้อมูลแล้ว / ช่องที่ต้องกรอกทั้งหมดของเคสนั้น
function required(v) {
  return KEYS.filter(k => {
    const r = F[k].req;
    return !F[k].pii && r && shown(k, v) && (typeof r !== 'function' || r(v));
  });
}
function missing(v) { return required(v).filter(k => !filled(k, v)); }
function pct(v) { const r = required(v); return Math.round(100 * r.filter(k => filled(k, v)).length / r.length); }
function gcsSum(x) {
  if (!filled('gcs', { gcs: x })) return '';
  const [e, v, m] = x.split('-');
  return v === 'T' ? (+e + +m) + 'T' : String(+e + +v + +m);
}
const p2 = n => String(n).padStart(2, '0');
const localISO = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
const hm = s => (s || '').slice(11, 16);
const thDate = s => s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${+s.slice(0, 4) + 543}` : '';
const mins = (a, b) => a && b ? Math.round((new Date(b) - new Date(a)) / 6e4) : null;
function show(k, v) { // ค่าแบบอ่านได้
  const x = v[k], f = F[k]; if (!filled(k, v)) return '';
  const lab = y => (f.o.find(o => o[0] === y) || [y, y])[1];
  if (f.t === 'one') return lab(x);
  if (f.t === 'many') return x.map(lab).join(', ');
  if (f.t === 'time') return `${thDate(x)} ${hm(x)}`;
  if (f.t === 'gcs') { const [e, w, m] = x.split('-'); return `E${e}V${w}M${m} = ${gcsSum(x)}`; }
  return String(x);
}
if (typeof module !== 'undefined') module.exports = { F, SECS, KEYS, CLOUD_KEYS, required, missing, pct, filled, gcsSum, show, shown, upgrade };
