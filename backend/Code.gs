/**
 * خادم استمارة مراجعة منظومة المتابعة التربوية
 * يحفظ الردود في جدول Google Sheets الذي ينتمي إليه هذا السكربت.
 * طريقة النشر في README.md
 */

// غيّر هذا المفتاح قبل النشر. تستخدمه في لوحة المنسّق فقط.
const ADMIN_KEY = 'CHANGE-ME-to-a-long-secret';

const SH_RESP = 'الردود';
const SH_NOTES = 'الملاحظات';
const SH_TRIAGE = 'الفرز';

function doGet(e) {
  const p = e.parameter || {};
  try {
    if (p.action === 'load') return out({ ok: true, data: loadById_(p.id) });
    if (p.action === 'find') return out({ ok: true, items: findByName_(p.name) });
    if (p.action === 'all') {
      if (p.key !== ADMIN_KEY) return out({ ok: false, error: 'unauthorized' });
      return out({ ok: true, responses: all_(), triage: triage_() });
    }
    return out({ ok: true, service: 'review' });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.action === 'save') { save_(b.data); return out({ ok: true }); }
    if (b.action === 'triage') {
      if (b.key !== ADMIN_KEY) return out({ ok: false, error: 'unauthorized' });
      setTriage_(b.cid, b.status, b.note);
      return out({ ok: true });
    }
    return out({ ok: false, error: 'unknown action' });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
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
  return String(s || '').trim().replace(/\s+/g, ' ').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/^(ا\.|أ\.|الاستاذ|الأستاذ|الشيخ|د\.)\s*/, '');
}

function save_(d) {
  if (!d || !d.id || !/^[a-zA-Z0-9]{8,40}$/.test(d.id)) throw new Error('bad id');
  const json = JSON.stringify(d);
  if (json.length > 45000) throw new Error('too large');
  const sh = respSheet_();
  const ids = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues().map(r => r[0]);
  const progs = (d.programs || []).concat(d.menProgram ? [d.menProgram] : []).map(p => PROG_T[p] || p);
  const row = [d.id, d.name, norm_(d.name), (d.roles || []).map(r => ROLE_T[r] || r).join('، '), progs.join('، '), d.halaqa || '',
    d.status === 'submitted' ? 'مرسل' : 'مسودة', new Date(d.updatedAt || Date.now()), d.submittedAt ? new Date(d.submittedAt) : '',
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
  const roles = (d.roles || []).map(r => ROLE_T[r] || r).join('، ');
  const rows = (d.comments || []).map(c => [d.id + ':' + c.id, d.id, d.name, roles, c.sid, c.label || '', c.kind === 'add' ? 'اقتراح إضافة' : 'تعليق على عنصر', c.text, new Date(c.at || Date.now())]);
  Object.keys(d.screens || {}).forEach(sid => {
    const s = d.screens[sid];
    if (s && s.note) rows.push([d.id + ':s:' + sid, d.id, d.name, roles, sid, '', 'رأي في الشاشة (' + ({ ok: 'مناسبة', mod: 'تحتاج تعديلًا', no: 'لا أحتاجها' }[s.r] || 'بلا تقييم') + ')', s.note, new Date(d.updatedAt || Date.now())]);
  });
  if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
}

function loadById_(id) {
  const sh = respSheet_();
  const v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] === id) return JSON.parse(v[i][10]);
  return null;
}

function findByName_(name) {
  const n = norm_(name);
  if (!n) return [];
  const v = respSheet_().getDataRange().getValues();
  const out = [];
  for (let i = 1; i < v.length; i++) if (v[i][2] === n) {
    const d = JSON.parse(v[i][10]);
    out.push({ id: d.id, updatedAt: d.updatedAt, status: d.status });
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}

function all_() {
  const v = respSheet_().getDataRange().getValues();
  return v.slice(1).map(r => JSON.parse(r[10]));
}

function triage_() {
  const v = triageSheet_().getDataRange().getValues();
  const o = {};
  v.slice(1).forEach(r => { o[r[0]] = { status: r[1], note: r[2] }; });
  return o;
}

function setTriage_(cid, status, note) {
  const sh = triageSheet_();
  const v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] === cid) {
    sh.getRange(i + 1, 2, 1, 3).setValues([[status || '', note || '', new Date()]]);
    return;
  }
  sh.appendRow([cid, status || '', note || '', new Date()]);
}
