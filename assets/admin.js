/* لوحة المنسّق */
(() => {
  const { esc, svg, ls, api, fmtDate } = RS;
  const { ROLES, ROLE, PROGRAMS, SCREENS, SECTIONS, QUESTIONS, RATINGS } = RC;
  const $ = (s, r = document) => r.querySelector(s);
  const app = $("#app"), tabsEl = $("#tabs");

  const STATUSES = [["new", "جديدة"], ["review", "قيد المراجعة"], ["ok", "معتمدة"], ["no", "غير معتمدة"], ["later", "مؤجلة"]];
  const ST = Object.fromEntries(STATUSES);
  const GROUPS = [["men", "المربون"], ["sup", "المشرفون"], ["adm", "الإدارة والنشاطات"]];
  const groupsOf = (r) => { const g = []; if (r.roles.includes("men")) g.push("men"); if (r.roles.includes("sup")) g.push("sup"); if (r.roles.some((x) => ["dir", "fin", "crs"].includes(x))) g.push("adm"); return g; };
  const RT = Object.fromEntries(RATINGS.map((r) => [r.k, r.t]));

  let KEY = ls.get("rv:adminKey", "");
  let RESP = [], TRI = {}, tab = "overview", F = { sid: "", grp: "", kind: "", st: "", q: "", rid: "" };
  const localTri = () => ls.get("rv:triage", {});

  /* ---------- البيانات ---------- */
  function items() {
    const out = [];
    RESP.forEach((r) => {
      const base = { rid: r.id, who: r.name, roles: r.roles, groups: groupsOf(r) };
      (r.comments || []).forEach((c) => out.push({ ...base, cid: r.id + ":" + c.id, sid: c.sid, el: c.label, kind: c.kind === "add" ? "add" : "note", text: c.text, at: c.at }));
      Object.entries(r.screens || {}).forEach(([sid, s]) => { if (s.note) out.push({ ...base, cid: r.id + ":s:" + sid, sid, el: "", kind: "screen", rating: s.r, text: s.note, at: r.updatedAt }); });
      Object.entries(r.answers || {}).forEach(([k, a]) => { if (a.c) out.push({ ...base, cid: r.id + ":q:" + k, sid: "", q: k, kind: "answer", text: a.c, at: r.updatedAt }); });
      if (r.extra) out.push({ ...base, cid: r.id + ":extra", sid: "", kind: "extra", text: r.extra, at: r.updatedAt });
    });
    return out.map((x) => ({ ...x, st: TRI[x.cid]?.status || "new", cnote: TRI[x.cid]?.note || "" }));
  }
  const KIND = { note: "تعليق على عنصر", add: "اقتراح إضافة", screen: "رأي في الشاشة", answer: "تعليق على سؤال", extra: "مقترح عام" };

  async function load() {
    app.innerHTML = `<p class="sub" style="padding:40px 0">جارٍ التحميل…</p>`;
    try {
      const j = await api.all(KEY);
      RESP = j.responses || []; TRI = j.triage || {};
      ls.set("rv:adminKey", KEY);
      boot();
    } catch (e) {
      if (String(e.message).includes("unauthorized")) { ls.del("rv:adminKey"); KEY = ""; login("المفتاح غير صحيح"); }
      else login("تعذّر الاتصال بالخادم. تحقق من الرابط في config.js أو من الاتصال.");
    }
  }
  function boot() {
    $("#meta").textContent = `${RESP.length} مشاركًا، آخر تحديث ${fmtDate(Date.now())}`;
    $("#refresh").hidden = !api.enabled; $("#xlsx").disabled = !RESP.length; tabsEl.hidden = false;
    renderTabs(); render();
  }

  /* ---------- الدخول ---------- */
  function login(err = "") {
    tabsEl.hidden = true;
    app.innerHTML = `<section class="adm-login"><h1>لوحة المنسّق</h1>
      ${api.enabled ? `<p class="lead">أدخل مفتاح المنسّق (ADMIN_KEY في السكربت).</p><form id="lf"><input type="text" id="key" autocomplete="off" placeholder="المفتاح" dir="ltr"><button class="btn pri">دخول</button></form>` : `<p class="lead">لم يُضبط رابط الخادم بعد. يمكنك استيراد ملفات الردود المنزَّلة (JSON) من زر «استيراد ملفات».</p>`}
      ${err ? `<p class="adm-err">${esc(err)}</p>` : ""}</section>`;
    $("#lf")?.addEventListener("submit", (e) => { e.preventDefault(); KEY = $("#key").value.trim(); if (KEY) load(); });
  }

  /* ---------- التبويبات ---------- */
  function renderTabs() {
    const n = items().filter((x) => x.st === "new").length;
    tabsEl.innerHTML = [["overview", "نظرة عامة"], ["screens", "الشاشات"], ["notes", `الملاحظات${n ? ` <i>${n}</i>` : ""}`], ["questions", "الأسئلة والأولويات"], ["people", "المشاركون"]]
      .map(([k, t]) => `<button class="${tab === k ? "on" : ""}" data-t="${k}">${t}</button>`).join("");
    tabsEl.querySelectorAll("button").forEach((b) => b.onclick = () => { tab = b.dataset.t; renderTabs(); render(); });
  }
  function render() { ({ overview, screens, notes, questions, people }[tab])(); window.scrollTo(0, 0); }

  const barRow = (label, n, max, tone = "") => `<div class="hb"><span class="hb-l">${label}</span><span class="hb-t"><i class="${tone}" style="width:${max ? n / max * 100 : 0}%"></i></span><b>${n}</b></div>`;

  /* ---------- نظرة عامة ---------- */
  function overview() {
    const sub = RESP.filter((r) => r.status === "submitted").length;
    const all = items();
    const roleC = ROLES.map((r) => [r.t, RESP.filter((x) => x.roles.includes(r.k)).length]);
    const progC = PROGRAMS.map((p) => [p.t, RESP.filter((x) => (x.programs || []).includes(p.k) || x.menProgram === p.k).length]);
    const top = SECTIONS.map((s) => [s.t, RESP.reduce((a, r) => a + ((r.top3 || []).includes(s.k) ? 3 - r.top3.indexOf(s.k) : 0), 0), RESP.filter((r) => (r.top3 || [])[0] === s.k).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
    const stC = STATUSES.map(([k, t]) => [t, all.filter((x) => x.st === k).length, k]);
    const words = keywords(all.map((x) => x.text).join(" "));
    const mx = (a) => Math.max(1, ...a.map((x) => x[1]));
    app.innerHTML = `<section class="adm-sec">
      <div class="kpis"><div><b>${RESP.length}</b><span>مشاركًا</span></div><div><b>${sub}</b><span>أرسلوا ردودهم</span></div><div><b>${RESP.length - sub}</b><span>لم يرسلوا بعد</span></div><div><b>${all.length}</b><span>ملاحظة ومقترحًا</span></div></div>
      <div class="adm-grid">
        <div class="adm-card"><h2>المشاركون بحسب الدور</h2>${roleC.map(([t, n]) => barRow(t, n, mx(roleC))).join("")}</div>
        <div class="adm-card"><h2>بحسب البرنامج</h2>${progC.map(([t, n]) => barRow(t, n, mx(progC))).join("")}</div>
        <div class="adm-card"><h2>الأولويات</h2><p class="sub">الأول بثلاث نقاط، والثاني باثنتين، والثالث بواحدة</p>${top.length ? top.map(([t, n, f]) => barRow(`${t}${f ? ` <small>(أولًا عند ${f})</small>` : ""}`, n, mx(top), "gold")).join("") : `<p class="sub">لا أولويات بعد</p>`}</div>
        <div class="adm-card"><h2>حالة الملاحظات</h2>${stC.map(([t, n, k]) => `<button class="hb-btn" data-st="${k}">${barRow(t, n, mx(stC), "st-" + k)}</button>`).join("")}</div>
      </div>
      ${words.length ? `<div class="adm-card"><h2>كلمات تتكرر في الملاحظات</h2><p class="sub">اضغط على كلمة لعرض الملاحظات التي ذكرتها</p><div class="chips">${words.map(([w, n]) => `<button class="chip" data-w="${esc(w)}">${esc(w)} <small>${n}</small></button>`).join("")}</div></div>` : ""}
    </section>`;
    app.querySelectorAll("[data-st]").forEach((b) => b.onclick = () => go({ st: b.dataset.st }));
    app.querySelectorAll("[data-w]").forEach((b) => b.onclick = () => go({ q: b.dataset.w }));
  }
  const go = (f) => { F = { sid: "", grp: "", kind: "", st: "", q: "", rid: "", ...f }; tab = "notes"; renderTabs(); render(); };
  const STOP = new Set("في من على إلى الى عن أن ان هذا هذه ذلك التي الذي كل أو او ثم مع لا ما هل قد كان يكون نريد أريد اريد عند بعد قبل حتى لكن بين أي اي فقط أيضا ايضا جدا لكل له لها هو هي نحن هم يمكن أكثر اكثر".split(" "));
  function keywords(t) {
    const c = {};
    t.replace(/[^\u0600-\u06FF\s]/g, " ").split(/\s+/).map((w) => w.replace(/^(و|ف|ب|ل|ال)(?=..{2,})/, "").replace(/^ال(?=...)/, "")).filter((w) => w.length > 3 && !STOP.has(w)).forEach((w) => (c[w] = (c[w] || 0) + 1));
    return Object.entries(c).filter((x) => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 24);
  }

  /* ---------- الشاشات ---------- */
  function screens() {
    const all = items();
    const rows = Object.keys(SCREENS).map((sid) => {
      const seen = RESP.filter((r) => r.visited?.[sid]);
      const by = GROUPS.map(([g, t]) => { const rs = seen.filter((r) => groupsOf(r).includes(g)); const c = { ok: 0, mod: 0, no: 0 }; rs.forEach((r) => { const v = r.screens?.[sid]?.r; if (v) c[v]++; }); return [t, c, rs.length]; }).filter((x) => x[2]);
      const its = all.filter((x) => x.sid === sid);
      const hot = {}; its.filter((x) => x.el).forEach((x) => (hot[x.el] = (hot[x.el] || 0) + 1));
      return { sid, seen: seen.length, by, n: its.length, hot: Object.entries(hot).sort((a, b) => b[1] - a[1]).slice(0, 4) };
    }).filter((x) => x.seen);
    app.innerHTML = `<section class="adm-sec"><p class="sub">التقييم مقسّم بحسب فئة المشارك، لتظهر الفروق بين المربين والمشرفين والإدارة.</p>
      ${rows.length ? rows.map((r) => `<article class="adm-card scr-row"><div class="scr-h"><h2>${SCREENS[r.sid].t}</h2><span class="sub">مرّ عليها ${r.seen}</span>${r.n ? `<button class="btn sm" data-sid="${r.sid}">${r.n} ملاحظة</button>` : ""}</div>
        <div class="scr-by">${r.by.map(([t, c, n]) => `<div class="stack-row"><span>${t} <small>(${n})</small></span><span class="stack">${["ok", "mod", "no"].map((k) => c[k] ? `<i class="s-${k}" style="flex:${c[k]}" title="${RT[k]}">${c[k]}</i>` : "").join("") || `<em>لم يقيّموا</em>`}</span></div>`).join("")}</div>
        ${r.hot.length ? `<p class="hot">${svg("note", 14)} أكثر الأجزاء تعليقًا: ${r.hot.map(([e, n]) => `<b>${esc(e)}</b> (${n})`).join("، ")}</p>` : ""}</article>`).join("") : `<p class="sub">لا بيانات بعد.</p>`}
      <p class="legend"><i class="s-ok"></i>${RT.ok} <i class="s-mod"></i>${RT.mod} <i class="s-no"></i>${RT.no}</p></section>`;
    app.querySelectorAll("[data-sid]").forEach((b) => b.onclick = () => go({ sid: b.dataset.sid }));
  }

  /* ---------- الملاحظات ---------- */
  function notes() {
    const all = items().sort((a, b) => (b.at || 0) - (a.at || 0));
    const list = all.filter((x) => (!F.sid || x.sid === F.sid) && (!F.grp || x.groups.includes(F.grp)) && (!F.kind || x.kind === F.kind) && (!F.st || x.st === F.st) && (!F.rid || x.rid === F.rid) && (!F.q || x.text.includes(F.q) || (x.el || "").includes(F.q)));
    const sel = (id, opts, v, ph) => `<select id="${id}"><option value="">${ph}</option>${opts.map(([k, t]) => `<option value="${k}" ${v === k ? "selected" : ""}>${t}</option>`).join("")}</select>`;
    app.innerHTML = `<section class="adm-sec">
      <div class="filters">
        <input type="text" id="fq" placeholder="بحث في النص" value="${esc(F.q)}">
        ${sel("fsid", Object.entries(SCREENS).map(([k, s]) => [k, s.t]), F.sid, "كل الشاشات")}
        ${sel("fgrp", GROUPS, F.grp, "كل الفئات")}
        ${sel("fkind", Object.entries(KIND), F.kind, "كل الأنواع")}
        ${sel("fst", STATUSES, F.st, "كل الحالات")}
        ${F.rid ? `<button class="btn sm" id="frid">${esc(RESP.find((r) => r.id === F.rid)?.name)} ✕</button>` : ""}
        <button class="btn sm link" id="fclear">مسح الفلاتر</button><button class="btn sm" id="csv">CSV</button>
      </div>
      <p class="sub">${list.length} من ${all.length}</p>
      <div class="nlist">${list.map((x) => `<article class="nc st-${x.st}" data-cid="${esc(x.cid)}">
        <div class="nc-h"><b>${esc(x.who)}</b><span class="sub">${x.roles.map((r) => ROLE[r]?.t).join("، ")}</span><span class="nc-k k-${x.kind}">${KIND[x.kind]}</span></div>
        <p class="nc-where">${x.sid ? SCREENS[x.sid]?.t : x.q ? "سؤال: " + (QUESTIONS.find((q) => q.k === x.q)?.q || "") : "عام"}${x.el ? ` ← ${esc(x.el)}` : ""}${x.rating ? ` <span class="rt r-${x.rating}">${RT[x.rating]}</span>` : ""}</p>
        <p class="nc-t">${esc(x.text).replace(/\n/g, "<br>")}</p>
        <div class="nc-f"><select data-st>${STATUSES.map(([k, t]) => `<option value="${k}" ${x.st === k ? "selected" : ""}>${t}</option>`).join("")}</select><input type="text" data-cn placeholder="ملاحظة المنسّق" value="${esc(x.cnote)}"></div>
      </article>`).join("") || `<p class="sub">لا ملاحظات تطابق الفلاتر.</p>`}</div></section>`;
    const upd = (k, v) => { F[k] = v; notes(); };
    $("#fq").addEventListener("change", (e) => upd("q", e.target.value.trim()));
    [["fsid", "sid"], ["fgrp", "grp"], ["fkind", "kind"], ["fst", "st"]].forEach(([id, k]) => $("#" + id).onchange = (e) => upd(k, e.target.value));
    $("#fclear").onclick = () => go({});
    $("#frid")?.addEventListener("click", () => upd("rid", ""));
    $("#csv").onclick = () => csv("ملاحظات-المراجعة.csv", notesTable(list));
    app.querySelectorAll(".nc").forEach((el) => {
      const cid = el.dataset.cid;
      el.querySelector("[data-st]").onchange = (e) => { el.className = "nc st-" + e.target.value; saveTri(cid, e.target.value, el.querySelector("[data-cn]").value); };
      el.querySelector("[data-cn]").onchange = (e) => saveTri(cid, el.querySelector("[data-st]").value, e.target.value);
    });
  }
  async function saveTri(cid, status, note) {
    TRI[cid] = { status, note };
    if (api.enabled && KEY) { try { await api.triage(KEY, cid, status, note); toast("حُفظ"); } catch (e) { toast("تعذّر الحفظ على الخادم"); } }
    else { const t = localTri(); t[cid] = { status, note }; ls.set("rv:triage", t); toast("حُفظ على هذا الجهاز"); }
    renderTabs();
  }

  /* ---------- الأسئلة والأولويات ---------- */
  function questions() {
    app.innerHTML = `<section class="adm-sec">${QUESTIONS.map((q) => {
      const rs = RESP.filter((r) => r.roles.some((x) => q.r.includes(x)));
      const ans = rs.filter((r) => { const a = r.answers?.[q.k]; return a && (a.v || a.m?.length); });
      const cnt = (o, g) => ans.filter((r) => (!g || groupsOf(r).includes(g)) && (q.type === "one" ? r.answers[q.k].v === o : (r.answers[q.k].m || []).includes(o))).length;
      const max = Math.max(1, ...q.o.map((o) => cnt(o)));
      const gs = GROUPS.filter(([g]) => ans.some((r) => groupsOf(r).includes(g)));
      const cm = rs.filter((r) => r.answers?.[q.k]?.c);
      return `<article class="adm-card"><h2>${q.q}</h2><p class="sub">أجاب ${ans.length} من ${rs.length}${q.type === "many" ? "، والاختيار متعدد" : ""}</p>
        <table class="qt"><tr><th></th><th>الكل</th>${gs.map(([, t]) => `<th>${t}</th>`).join("")}</tr>
        ${q.o.map((o) => `<tr><td>${o}</td><td><span class="hb-t sm"><i style="width:${cnt(o) / max * 100}%"></i></span><b>${cnt(o)}</b></td>${gs.map(([g]) => `<td>${cnt(o, g) || "—"}</td>`).join("")}</tr>`).join("")}</table>
        ${cm.length ? `<div class="qc">${cm.map((r) => `<p><b>${esc(r.name)}:</b> ${esc(r.answers[q.k].c)}</p>`).join("")}</div>` : ""}</article>`;
    }).join("")}
    <article class="adm-card"><h2>مقترحات عامة</h2>${RESP.filter((r) => r.extra).map((r) => `<p class="qc-p"><b>${esc(r.name)}:</b> ${esc(r.extra).replace(/\n/g, "<br>")}</p>`).join("") || `<p class="sub">لا مقترحات بعد</p>`}</article></section>`;
  }

  /* ---------- المشاركون ---------- */
  function people() {
    const all = items();
    app.innerHTML = `<section class="adm-sec"><div class="adm-card tbl-wrap"><table class="pt"><tr><th>الاسم</th><th>الأدوار</th><th>البرنامج</th><th>الحالة</th><th>آخر تعديل</th><th>الشاشات المقيّمة</th><th>الملاحظات</th></tr>
      ${RESP.slice().sort((a, b) => b.updatedAt - a.updatedAt).map((r) => `<tr><td><b>${esc(r.name)}</b></td><td>${r.roles.map((x) => ROLE[x]?.t).join("، ")}</td><td>${progs(r)}</td><td>${r.status === "submitted" ? `<span class="rt r-ok">أرسل</span>` : `<span class="rt none">مسودة</span>`}</td><td>${fmtDate(r.updatedAt)}</td><td>${Object.values(r.screens || {}).filter((s) => s.r).length}</td><td>${all.filter((x) => x.rid === r.id).length ? `<button class="btn sm" data-rid="${r.id}">${all.filter((x) => x.rid === r.id).length}</button>` : "0"}</td></tr>`).join("")}</table></div>
      <div class="adm-acts2"><button class="btn" id="pcsv">تصدير المشاركين CSV</button><button class="btn" id="acsv">تصدير الإجابات CSV</button></div></section>`;
    app.querySelectorAll("[data-rid]").forEach((b) => b.onclick = () => go({ rid: b.dataset.rid }));
    $("#pcsv").onclick = () => csv("المشاركون.csv", peopleTable());
    $("#acsv").onclick = () => csv("الإجابات.csv", answersTable());
  }
  const progs = (r) => [...(r.programs || []), ...(r.menProgram ? [r.menProgram] : [])].filter((v, i, a) => a.indexOf(v) === i).map((p) => PROGRAMS.find((x) => x.k === p)?.t).join("، ") + (r.halaqa ? ` (${esc(r.halaqa)})` : "");

  /* ---------- الجداول والتصدير ---------- */
  const notesTable = (list = items()) => [["الاسم", "الأدوار", "الشاشة", "العنصر", "النوع", "تقييم الشاشة", "النص", "الحالة", "ملاحظة المنسّق", "التاريخ"],
    ...list.map((x) => [x.who, x.roles.map((r) => ROLE[r]?.t).join("، "), x.sid ? SCREENS[x.sid]?.t : x.q ? "سؤال: " + x.q : "عام", x.el || "", KIND[x.kind], x.rating ? RT[x.rating] : "", x.text, ST[x.st], x.cnote, x.at ? new Date(x.at).toLocaleString("ar") : ""])];
  const peopleTable = () => [["الاسم", "الأدوار", "البرنامج", "الحلقة", "الحالة", "آخر تعديل", "الأولوية 1", "الأولوية 2", "الأولوية 3", ...Object.values(SCREENS).map((s) => "تقييم: " + s.t)],
    ...RESP.map((r) => [r.name, r.roles.map((x) => ROLE[x]?.t).join("، "), progs(r).replace(/ \(.*\)$/, ""), r.halaqa || "", r.status === "submitted" ? "أرسل" : "مسودة", new Date(r.updatedAt).toLocaleString("ar"), ...[0, 1, 2].map((i) => SECTIONS.find((s) => s.k === (r.top3 || [])[i])?.t || ""), ...Object.keys(SCREENS).map((k) => RT[r.screens?.[k]?.r] || "")])];
  const answersTable = () => [["الاسم", "الأدوار", ...QUESTIONS.flatMap((q) => [q.q, "تعليق"]), "مقترحات عامة"],
    ...RESP.map((r) => [r.name, r.roles.map((x) => ROLE[x]?.t).join("، "), ...QUESTIONS.flatMap((q) => { const a = r.answers?.[q.k] || {}; return [a.v || (a.m || []).join("، "), a.c || ""]; }), r.extra || ""])];
  function csv(name, rows) {
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    dl(name, "\ufeff" + rows.map((r) => r.map(q).join(",")).join("\r\n"), "text/csv;charset=utf-8");
  }
  function dl(name, data, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  $("#xlsx").onclick = async () => {
    try {
      if (!window.XLSX) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
      const wb = XLSX.utils.book_new();
      [["الملاحظات", notesTable()], ["المشاركون", peopleTable()], ["الإجابات", answersTable()]].forEach(([n, rows]) => { const ws = XLSX.utils.aoa_to_sheet(rows); ws["!views"] = [{ RTL: true }]; XLSX.utils.book_append_sheet(wb, ws, n); });
      wb.Workbook = { Views: [{ RTL: true }] };
      XLSX.writeFile(wb, `مراجعة-المنظومة-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (e) { toast("تعذّر تحميل أداة Excel، استخدم CSV"); }
  };

  /* ---------- الاستيراد ---------- */
  $("#import").onchange = async (e) => {
    let n = 0;
    for (const f of e.target.files) { try { const d = JSON.parse(await f.text()); if (d?.id && d.roles) { RESP = RESP.filter((r) => r.id !== d.id); RESP.push(d); n++; } } catch (er) {} }
    e.target.value = "";
    if (!api.enabled) TRI = localTri();
    toast(`استُورد ${n} ${n === 1 ? "ملف" : "ملفات"}`);
    if (RESP.length) boot();
  };
  $("#refresh").onclick = load;

  let tt;
  function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 2200); }

  if (api.enabled && KEY) load(); else login();
})();
