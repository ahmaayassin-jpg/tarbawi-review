/** @OnlyCurrentDoc */
/**
 * خادم استمارة مراجعة منظومة المتابعة التربوية
 * يحفظ الردود في جدول Google Sheets الذي ينتمي إليه هذا السكربت.
 *
 * الأمان:
 * - لا يمكن قراءة ردّ أي مشارك إلا بمعرّفه السري (32 حرفًا عشوائيًا في رابطه الخاص).
 * - لا يمكن عرض كل الردود أو فرزها إلا بمفتاح المنسّق، ويُرسل المفتاح داخل الطلب لا في الرابط.
 * - البحث بالاسم يجيب بـ«موجود/غير موجود» فقط، ولا يكشف أي بيانات.
 * - كل نص يكتبه المشارك يُحفظ نصًا لا صيغة، حتى لا يُنفَّذ شيء داخل الجدول.
 */

// ⚠️ غيّر هذا المفتاح قبل النشر إلى كلمة سر طويلة (16 حرفًا على الأقل). لا تضعه في GitHub.
const ADMIN_KEY = 'CHANGE-ME-to-a-long-secret';

const SH_RESP = 'الردود';
const SH_NOTES = 'الملاحظات';
const SH_TRIAGE = 'الفرز';
const ID_RE = /^[a-zA-Z0-9]{16,40}$/;
const MAX_JSON = 45000, MAX_TEXT = 2000, MAX_COMMENTS = 200;
const STATUSES = ['new', 'review', 'ok', 'no', 'later'];

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'load') return out({ ok: true, data: ID_RE.test(p.id || '') ? loadById_(p.id) : null });
    if (p.action === 'exists') return out({ ok: true, exists: nameExists_(p.name) });
    return out({ ok: true, service: 'review' });
  } catch (err) {
    return out({ ok: false, error: 'server' });
  }
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'bad request' }); }
  if (b.action === 'all' || b.action === 'triage') {
    if (!adminOk_(b.key)) return out({ ok: false, error: 'unauthorized' });
    if (b.action === 'all') return out({ ok: true, responses: all_(), triage: triage_() });
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (b.action === 'save') { save_(b.data); return out({ ok: true }); }
    if (b.action === 'triage') { setTriage_(b.cid, b.status, b.note); return out({ ok: true }); }
    return out({ ok: false, error: 'unknown action' });
  } catch (err) {
    return out({ ok: false, error: String(err.message || err).slice(0, 80) });
  } finally {
    lock.releaseLock();
  }
}

function adminOk_(key) {
  return ADMIN_KEY.length >= 16 && ADMIN_KEY !== 'CHANGE-ME-to-a-long-secret' && typeof key === 'string' && key === ADMIN_KEY;
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// يمنع تحويل النص إلى صيغة في الجدول (=، +، -، @)
function safe_(v, max) {
  let s = String(v == null ? '' : v).slice(0, max || MAX_TEXT);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return s;
}

function sheet_(name, header) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(header);
    sh.setFrozenRows(1);
    sh.setRightToLeft(true);
    sh.getRange(1, 1, 1, header.length).setFontWeight('bold');
  }
  return sh;
}
const respSheet_ = () => sheet_(SH_RESP, ['المعرّف', 'الاسم', 'الاسم الموحّد', 'الأدوار', 'البرامج', 'الحلقة', 'الحالة', 'آخر تعديل', 'تاريخ الإرسال', 'عدد الملاحظات', 'البيانات']);
const notesSheet_ = () => sheet_(SH_NOTES, ['معرّف الملاحظة', 'معرّف المشارك', 'الاسم', 'الأدوار', 'الشاشة', 'العنصر', 'النوع', 'النص', 'التاريخ']);
const triageSheet_ = () => sheet_(SH_TRIAGE, ['معرّف الملاحظة', 'الحالة', 'ملاحظة المنسّق', 'آخر تعديل']);

const ROLE_T = { dir: 'المدير العام', sup: 'مشرف برنامج', men: 'مربي حلقة', crs: 'مسؤول النشاطات', fin: 'المدير المالي' };
const PROG_T = { bina: 'البناء التربوي', tasis: 'التأسيس التربوي', hamil: 'حامل القرآن' };

function norm_(s) {
  return String(s || '').trim().replace(/\s+/g, ' ').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/^(ا\.|الاستاذ|الشيخ|د\.)\s*/, '');
}

function save_(d) {
  if (!d || typeof d !== 'object' || !ID_RE.test(d.id || '')) throw new Error('bad id');
  if (!Array.isArray(d.roles) || !d.roles.every(r => ROLE_T[r])) throw new Error('bad roles');
  if (Array.isArray(d.comments) && d.comments.length > MAX_COMMENTS) throw new Error('too many comments');
  const json = JSON.stringify(d);
  if (json.length > MAX_JSON) throw new Error('too large');
  const sh = respSheet_();
  const ids = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues().map(r => r[0]);
  const progs = (d.programs || []).concat(d.menProgram ? [d.menProgram] : []).filter(p => PROG_T[p]).map(p => PROG_T[p]);
  const row = [d.id, safe_(d.name, 80), safe_(norm_(d.name), 80), d.roles.map(r => ROLE_T[r]).join('، '), progs.join('، '), safe_(d.halaqa, 60),
    d.status === 'submitted' ? 'مرسل' : 'مسودة', new Date(Number(d.updatedAt) || Date.now()), d.submittedAt ? new Date(Number(d.submittedAt)) : '',
    (d.comments || []).length, json];
  const i = ids.indexOf(d.id);
  if (i > -1) sh.getRange(i + 2, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
  writeNotes_(d);
}

// جدول الملاحظات المسطّح ليسهل فرزه في Sheets وExcel
function writeNotes_(d) {
  const sh = notesSheet_();
  const last = sh.getLastRow();
  if (last > 1) {
    const col = sh.getRange(2, 2, last - 1, 1).getValues();
    for (let r = col.length - 1; r >= 0; r--) if (col[r][0] === d.id) sh.deleteRow(r + 2);
  }
  const roles = d.roles.map(r => ROLE_T[r]).join('، ');
  const rows = (d.comments || []).map(c => [d.id + ':' + safe_(c.id, 20), d.id, safe_(d.name, 80), roles, safe_(c.sid, 40), safe_(c.label, 120),
    c.kind === 'add' ? 'اقتراح إضافة' : 'تعليق على عنصر', safe_(c.text), new Date(Number(c.at) || Date.now())]);
  Object.keys(d.screens || {}).forEach(sid => {
    const s = d.screens[sid];
    if (s && s.note) rows.push([d.id + ':s:' + safe_(sid, 40), d.id, safe_(d.name, 80), roles, safe_(sid, 40), '',
      'رأي في الشاشة (' + ({ ok: 'مناسبة', mod: 'تحتاج تعديلًا', no: 'لا أحتاجها' }[s.r] || 'بلا تقييم') + ')', safe_(s.note), new Date(Number(d.updatedAt) || Date.now())]);
  });
  if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
}

function loadById_(id) {
  const v = respSheet_().getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] === id) return JSON.parse(v[i][10]);
  return null;
}

function nameExists_(name) {
  const n = safe_(norm_(name), 80);
  if (!n) return false;
  const v = respSheet_().getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][2] === n) return true;
  return false;
}

function all_() {
  return respSheet_().getDataRange().getValues().slice(1).map(r => JSON.parse(r[10]));
}

function triage_() {
  const o = {};
  triageSheet_().getDataRange().getValues().slice(1).forEach(r => { o[r[0]] = { status: r[1], note: r[2] }; });
  return o;
}

function setTriage_(cid, status, note) {
  if (typeof cid !== 'string' || cid.length > 80 || STATUSES.indexOf(status) < 0) throw new Error('bad triage');
  const sh = triageSheet_();
  const v = sh.getDataRange().getValues();
  const row = [status, safe_(note, 500), new Date()];
  for (let i = 1; i < v.length; i++) if (v[i][0] === cid) { sh.getRange(i + 1, 2, 1, 3).setValues([row]); return; }
  sh.appendRow([safe_(cid, 80)].concat(row));
}
