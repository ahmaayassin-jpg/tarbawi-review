/* تطبيق المشارك */
(() => {
  const { esc, svg, uid, ls, api, fmtDate } = RS;
  const { ROLES, ROLE, PROGRAMS, SCREENS, SECTIONS, QUESTIONS, RATINGS, pathFor } = RC;
  const $ = (s, r = document) => r.querySelector(s);
  const view = $("#view"), foot = $("#foot"), top = $("#top");

  const count = (n, one, two, few) => n === 0 ? "لا شيء" : n === 1 ? one + " واحدة" : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${one}`;
  const firstName = () => S.name.trim().replace(/^(أ\.|ا\.|الأستاذ|الاستاذ|الشيخ|د\.)\s*/, "").split(/\s+/)[0];

  /* ---------- الحالة ---------- */
  const blank = () => ({ v: 2, id: "", name: "", roles: [], programs: [], menProgram: "", halaqa: "", status: "draft", createdAt: 0, updatedAt: 0, submittedAt: 0, screens: {}, comments: [], answers: {}, top3: [], extra: "", visited: {}, last: "" });
  let S = blank();
  const key = (id) => "rv:" + id;

  let syncState = api.enabled ? "idle" : "local", syncTimer = null, syncing = false, pending = false;
  function persist(remote = true) {
    S.updatedAt = Date.now();
    if (S.id) { ls.set(key(S.id), S); ls.set("rv:current", S.id); }
    if (remote && api.enabled && S.id && S.name && S.roles.length) { clearTimeout(syncTimer); syncTimer = setTimeout(sync, 1500); setSync("pending"); }
  }
  async function sync() {
    if (syncing) { pending = true; return; }
    syncing = true; setSync("saving");
    try { await api.save(S); setSync("saved"); } catch (e) { setSync("offline"); }
    syncing = false;
    if (pending) { pending = false; sync(); }
  }
  addEventListener("online", () => { if (syncState === "offline") sync(); });
  function setSync(s) {
    syncState = s;
    const el = $("#sync"); if (!el) return;
    const M = { local: ["محفوظ على جهازك", ""], idle: ["", ""], pending: ["تُحفظ…", ""], saving: ["تُحفظ…", ""], saved: ["محفوظ", "ok"], offline: ["غير متصل، محفوظ على جهازك", "warn"] };
    el.textContent = M[s][0]; el.className = "sync " + M[s][1];
  }

  /* ---------- الخطوات ---------- */
  function steps() {
    const s = [{ k: "welcome" }, { k: "me" }];
    if (S.name && S.roles.length) {
      pathFor(S.roles).forEach((x) => s.push({ k: "scr-" + x.id, id: x.id, role: x.role }));
      s.push({ k: "questions" }, { k: "wrap" }, { k: "review" });
    }
    return s;
  }
  const myQuestions = () => QUESTIONS.filter((q) => q.r.some((r) => S.roles.includes(r)));
  const mySections = () => SECTIONS.filter((x) => x.r.some((r) => S.roles.includes(r)));
  const comments = (sid) => S.comments.filter((c) => c.sid === sid);
  const screenTouched = (id) => !!(S.screens[id]?.r || S.screens[id]?.note || comments(id).length);

  let cur = "welcome";
  function go(k, push = true) {
    if (push && location.hash !== "#" + k) history.pushState(null, "", location.pathname + location.search + "#" + k);
    show(k);
  }
  addEventListener("popstate", () => show(location.hash.slice(1) || "welcome"));

  function show(k) {
    closeSheet(); setAnnot(false);
    const all = steps();
    if (k === "done" && S.status === "submitted") { cur = k; return renderDone(); }
    let st = all.find((x) => x.k === k);
    if (!st) st = all[0];
    if (st.k !== "welcome" && st.k !== "me" && !(S.name && S.roles.length)) st = all[1];
    cur = st.k;
    if (S.id && cur !== "welcome") { S.last = cur; persist(false); }
    document.body.dataset.step = st.k.startsWith("scr-") ? "screen" : st.k;
    ({ welcome: renderWelcome, me: renderMe, questions: renderQuestions, wrap: renderWrap, review: renderReview }[st.k] || renderScreen)(st);
    renderTop(); renderFoot();
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
    view.classList.remove("enter"); void view.offsetWidth; view.classList.add("enter");
    clearTimeout(show.t); show.t = setTimeout(() => view.classList.remove("enter"), 450);
  }

  /* ---------- الشريط العلوي والسفلي ---------- */
  function renderTop() {
    const all = steps(), i = all.findIndex((x) => x.k === cur);
    const hide = cur === "welcome" || cur === "done";
    top.hidden = hide;
    if (hide) return;
    const screens = all.filter((x) => x.id);
    const seen = screens.filter((x) => S.visited[x.id]).length;
    top.innerHTML = `<div class="top-in">
      <button class="map-btn" id="mapBtn" ${screens.length ? "" : "disabled"}>${svg("map", 18)}<span>الخريطة</span>${screens.length ? `<small>${seen}/${screens.length}</small>` : ""}</button>
      <span class="sync" id="sync"></span>
      <span class="brand-mini">المتابعة التربوية</span>
    </div><div class="prog"><i style="width:${Math.round(i / (all.length - 1) * 100)}%"></i></div>`;
    setSync(syncState);
    $("#mapBtn").onclick = openMap;
  }
  function renderFoot() {
    const all = steps(), i = all.findIndex((x) => x.k === cur), st = all[i];
    if (cur === "welcome" || cur === "done") { foot.hidden = true; return; }
    foot.hidden = false;
    let next = "التالي", nextCls = "", dis = "";
    if (cur === "me") { next = "ابدأ الجولة"; nextCls = "pri"; dis = valid() ? "" : "disabled"; }
    else if (st.id) next = screenTouched(st.id) ? "التالي" : "تخطَّ";
    else if (cur === "review") { next = S.status === "submitted" ? "إرسال التحديث" : "إرسال ملاحظاتي"; nextCls = "gold"; }
    foot.innerHTML = `<div class="foot-in"><button class="nav-btn" id="prevBtn" ${i <= 1 ? "disabled" : ""}>${svg("back", 18)}<span>السابق</span></button><span class="foot-mid">${i - 1 > 0 ? `${i - 1} من ${all.length - 2}` : ""}</span><button class="nav-btn ${nextCls}" id="nextBtn" ${dis}><span>${next}</span><span class="flip">${svg("back", 18)}</span></button></div>`;
    $("#prevBtn").onclick = () => go(all[i - 1].k);
    $("#nextBtn").onclick = () => (cur === "me" ? confirmMe() : cur === "review" ? submit() : go(all[i + 1].k));
  }

  /* ---------- الترحيب ---------- */
  function renderWelcome() {
    const resume = S.id && S.name && S.roles.length;
    view.innerHTML = `<section class="welcome">
      <div class="w-art" aria-hidden="true">
        <div class="w-phone"><div class="w-bar"></div><div class="w-l l1"></div><div class="w-l l2"></div><div class="w-card"><i></i><i></i></div><div class="w-l l3"></div><div class="w-card"><i></i><i></i></div>
          <span class="w-pin p1">1</span><span class="w-pin p2">2</span><span class="w-pin p3">3</span></div>
      </div>
      <div class="w-text">
        <h1>منظومة المتابعة التربوية</h1>
        <p class="lead">نبنيها معكم قبل أن نبنيها لكم. تجوّل في شاشاتها كما ستراها في عملك، وضع ملاحظتك على الموضع الذي تقصده.</p>
        <ul class="w-facts"><li>${svg("clock", 18)}<span>قرابة عشر دقائق</span></li><li>${svg("shield", 18)}<span>تُحفظ ملاحظاتك أولًا بأول</span></li><li>${svg("refresh", 18)}<span>يمكنك العودة وإكمالها لاحقًا</span></li></ul>
        ${resume ? `<div class="w-resume"><p>أهلًا ${esc(S.name)}، ${S.status === "submitted" ? "وصلتنا ملاحظاتك، ويمكنك تعديلها متى شئت." : "توقفت في منتصف المراجعة."}</p><button class="btn pri lg" id="resumeBtn">${S.status === "submitted" ? "مراجعة ملاحظاتي" : "تابع من حيث توقفت"}</button><button class="btn link" id="freshBtn">لست ${esc(S.name)}؟ ابدأ مشاركة جديدة</button></div>`
        : `<button class="btn pri lg" id="startBtn">ابدأ المراجعة</button>`}
      </div></section>`;
    $("#startBtn")?.addEventListener("click", () => go("me"));
    $("#resumeBtn")?.addEventListener("click", () => go(S.status === "submitted" ? "review" : (S.last && S.last !== "welcome" ? S.last : "me")));
    $("#freshBtn")?.addEventListener("click", () => { ls.del("rv:current"); S = blank(); history.replaceState(null, "", location.pathname); go("me"); });
  }

  /* ---------- بيانات المشارك ---------- */
  const valid = () => S.name.trim().length >= 3 && S.roles.length > 0;
  function renderMe() {
    const n = pathFor(S.roles).length;
    view.innerHTML = `<section class="page narrow">
      <h1>عرّفنا بك</h1>
      <p class="lead">ملاحظاتك تُنسب إليك، ليسهل علينا الرجوع إليك إن احتجنا إلى توضيح.</p>
      <label class="fld"><span>الاسم</span><input id="nm" type="text" autocomplete="name" value="${esc(S.name)}" placeholder="الاسم كما يعرفك الإخوة"></label>
      <fieldset class="fld"><legend>دورك في المؤسسة <small>يمكنك اختيار أكثر من دور</small></legend>
        <div class="roles">${ROLES.map((r) => `<button type="button" class="role ${S.roles.includes(r.k) ? "on" : ""}" data-r="${r.k}" aria-pressed="${S.roles.includes(r.k)}"><span class="role-ic">${svg(r.i, 22)}</span><span><b>${r.t}</b><small>${r.d}</small></span><span class="tick">${svg("check", 16, 2.4)}</span></button>`).join("")}</div>
      </fieldset>
      ${S.roles.includes("sup") ? `<fieldset class="fld"><legend>البرنامج الذي تشرف عليه</legend><div class="chips">${PROGRAMS.map((p) => `<button type="button" class="chip ${S.programs.includes(p.k) ? "on" : ""}" data-p="${p.k}">${p.t}</button>`).join("")}</div></fieldset>` : ""}
      ${S.roles.includes("men") ? `<fieldset class="fld"><legend>حلقتك</legend><div class="chips">${PROGRAMS.map((p) => `<button type="button" class="chip ${S.menProgram === p.k ? "on" : ""}" data-mp="${p.k}">${p.t}</button>`).join("")}</div><input id="hq" type="text" value="${esc(S.halaqa)}" placeholder="رقم الحلقة أو اسمها (اختياري)"></fieldset>` : ""}
      ${n ? `<p class="hint">${svg("map", 16)} ستتجوّل في ${n} ${n > 10 ? "شاشة" : "شاشات"} تخص ${S.roles.length > 1 ? "أدوارك" : "دورك"}، ويمكنك تخطّي ما لا يعنيك.</p>` : ""}
    </section>`;
    const nm = $("#nm");
    nm.addEventListener("input", () => { S.name = nm.value; S.checkedName = false; persist(false); renderFoot(); });
    view.querySelectorAll("[data-r]").forEach((b) => b.onclick = () => { const r = b.dataset.r; S.roles = S.roles.includes(r) ? S.roles.filter((x) => x !== r) : [...S.roles, r]; persist(false); renderMe(); renderFoot(); });
    view.querySelectorAll("[data-p]").forEach((b) => b.onclick = () => { const p = b.dataset.p; S.programs = S.programs.includes(p) ? S.programs.filter((x) => x !== p) : [...S.programs, p]; persist(false); renderMe(); });
    view.querySelectorAll("[data-mp]").forEach((b) => b.onclick = () => { S.menProgram = S.menProgram === b.dataset.mp ? "" : b.dataset.mp; persist(false); renderMe(); });
    $("#hq")?.addEventListener("input", (e) => { S.halaqa = e.target.value; persist(false); });
  }
  async function confirmMe() {
    if (!valid()) { toast(S.name.trim().length < 3 ? "اكتب اسمك أولًا" : "اختر دورك"); return; }
    S.name = S.name.trim();
    if (!S.id) { S.id = uid(); S.createdAt = Date.now(); }
    if (api.enabled && !S.checkedName) {
      const btn = $("#nextBtn"); btn.disabled = true;
      try {
        if (!S.savedOnce && await api.exists(S.name)) { btn.disabled = false; return nameTaken(); }
      } catch (e) { /* بلا اتصال: نتابع ونحفظ محليًا */ }
      btn.disabled = false;
    }
    S.checkedName = true; S.savedOnce = true;
    history.replaceState(null, "", location.pathname + "?r=" + S.id + location.hash);
    persist(); sync();
    go(steps()[2].k);
    if (!S.linkShown) { S.linkShown = true; persist(false); openSheet(`<h2>رابطك الخاص</h2><p>تُحفظ ملاحظاتك أولًا بأول. إن أغلقت الصفحة وأردت العودة إليها، افتحها من هذا الرابط، فهو خاص بك ولا يفتح ملاحظاتك غيره.</p>${linkBox()}<div class="sheet-acts"><button class="btn pri" data-close>متابعة الجولة</button></div>`); bindLinkBox(); }
  }
  const myLink = () => location.origin + location.pathname + "?r=" + S.id;
  const linkBox = () => `<div class="linkbox"><code dir="ltr">${esc(myLink())}</code><div class="linkbox-acts"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent("رابطي الخاص لمراجعة منظومة المتابعة التربوية:\n" + myLink())}">أرسله لنفسي على واتساب</a><button class="btn" type="button" data-copy>نسخ الرابط</button></div></div>`;
  function bindLinkBox(root = document) {
    root.querySelectorAll("[data-copy]").forEach((b) => b.onclick = async () => { try { await navigator.clipboard.writeText(myLink()); toast("نُسخ الرابط"); } catch (e) { prompt("انسخ الرابط:", myLink()); } });
  }
  function nameTaken() {
    openSheet(`<h2>هذا الاسم مسجّل من قبل</h2><p>إن كنت بدأت المراجعة سابقًا، فافتحها من <b>رابطك الخاص</b> الذي ظهر لك أول مرة، حفاظًا على خصوصية الملاحظات.</p><p>وإن كان شخصًا آخر يحمل الاسم نفسه، فأضف اسم العائلة ليتميّز اسمك.</p>
      <div class="sheet-acts"><button class="btn pri" id="fixName">تعديل الاسم</button><button class="btn" id="goNew">متابعة بالاسم نفسه</button></div>`);
    $("#fixName").onclick = () => { closeSheet(); $("#nm")?.focus(); };
    $("#goNew").onclick = () => { S.checkedName = true; closeSheet(); confirmMe(); };
  }
  /* ---------- شاشة من الجولة ---------- */
  let annot = false;
  function renderScreen(st) {
    const sc = SCREENS[st.id], f = S.screens[st.id] || {};
    S.visited[st.id] = 1; persist(false);
    const multi = S.roles.length > 1 && st.id !== "work";
    view.innerHTML = `<section class="scr">
      <header class="scr-intro">${multi ? `<span class="scr-role">${ROLE[st.role].t}</span>` : ""}<h1>${sc.t}</h1><p>${sc.why}</p></header>
      <div class="scr-grid">
        <div class="device-wrap"><div class="device"><div class="mock" id="mock" lang="ar"></div></div></div>
        <aside class="fb" aria-label="رأيك في الشاشة">
          <h2>ما رأيك في هذه الشاشة؟</h2>
          <div class="rate" role="radiogroup">${RATINGS.map((r) => `<button type="button" role="radio" aria-checked="${f.r === r.k}" class="r-${r.k} ${f.r === r.k ? "on" : ""}" data-rt="${r.k}">${r.t}</button>`).join("")}</div>
          <label class="fb-note ${f.r || f.note ? "" : "collapsed"}" id="noteWrap"><span>${f.r === "ok" ? "كلمة تضيفها؟ (اختياري)" : f.r === "no" ? "لماذا لا تحتاجها؟ (اختياري)" : "ما الذي تعدّله؟"}</span><textarea id="note" rows="3" placeholder="${f.r === "mod" ? "مثال: أريد أن أرى رقم ولي الأمر في أعلى البطاقة" : ""}">${esc(f.note)}</textarea></label>
          <div class="fb-acts">
            <button type="button" class="btn ink" id="annotBtn">${svg("note", 18)}<span>علّق على جزء منها</span></button>
            <button type="button" class="btn" id="addBtn">${svg("plus", 18)}<span>اقترح إضافة</span></button>
          </div>
          <ul class="notes" id="notes"></ul>
        </aside>
      </div></section>`;
    renderMock(st);
    renderNotes(st);
    view.querySelectorAll("[data-rt]").forEach((b) => b.onclick = () => {
      const s = (S.screens[st.id] = S.screens[st.id] || {});
      s.r = s.r === b.dataset.rt ? "" : b.dataset.rt; persist();
      view.querySelectorAll("[data-rt]").forEach((x) => { x.classList.toggle("on", x.dataset.rt === s.r); x.setAttribute("aria-checked", x.dataset.rt === s.r); });
      const w = $("#noteWrap"); w.classList.toggle("collapsed", !s.r && !s.note);
      w.querySelector("span").textContent = s.r === "ok" ? "كلمة تضيفها؟ (اختياري)" : s.r === "no" ? "لماذا لا تحتاجها؟ (اختياري)" : "ما الذي تعدّله؟";
      if (s.r === "mod") $("#note").focus({ preventScroll: true });
      renderFoot();
    });
    $("#note").addEventListener("input", (e) => { (S.screens[st.id] = S.screens[st.id] || {}).note = e.target.value; persist(); renderFoot(); });
    $("#annotBtn").onclick = () => setAnnot(!annot);
    $("#addBtn").onclick = () => editComment({ sid: st.id, kind: "add" });
  }
  function renderMock(st) {
    const m = $("#mock"); if (!m) return;
    m.innerHTML = RM.render(st.id, { role: st.role });
    comments(st.id).forEach((c) => { if (!c.el) return; const t = m.querySelector(`[data-c="${CSS.escape(c.el)}"]`); if (t) t.dataset.pin = (+t.dataset.pin || 0) + 1; });
    m.onclick = (e) => {
      if (annot) {
        e.preventDefault(); e.stopPropagation();
        const t = e.target.closest("[data-c]");
        if (t) { setAnnot(false); editComment({ sid: st.id, kind: "note", el: t.dataset.c, label: t.dataset.l }); }
        return;
      }
      const b = e.target.closest("[data-act]");
      if (b && RM.act(st.id, b.dataset.act, b.dataset.v)) {
        renderMock(st);
        if (/^(open|close|compose)/.test(b.dataset.act) && m.getBoundingClientRect().top < 60) m.scrollIntoView({ block: "start" });
      }
    };
  }
  function setAnnot(on) {
    annot = on;
    document.body.classList.toggle("annotating", on);
    const m = $("#mock"), b = $("#annotBtn");
    if (b) b.classList.toggle("on", on), b.querySelector("span").textContent = on ? "إلغاء التعليق" : "علّق على جزء منها";
    let hint = $("#annotHint");
    if (on) {
      if (!hint) { hint = document.createElement("div"); hint.id = "annotHint"; hint.className = "annot-hint"; document.body.appendChild(hint); }
      hint.innerHTML = `${svg("note", 18)}<span>اضغط على الجزء الذي تريد التعليق عليه</span><button type="button">إلغاء</button>`;
      hint.querySelector("button").onclick = () => setAnnot(false);
      if (m && m.getBoundingClientRect().top < 0 || (m && m.getBoundingClientRect().top > innerHeight * 0.6)) m.scrollIntoView({ block: "start" });
    } else hint?.remove();
  }
  function renderNotes(st) {
    const ul = $("#notes"); if (!ul) return;
    const list = comments(st.id);
    ul.innerHTML = list.map((c) => noteItem(c)).join("");
    bindNoteItems(ul, () => { renderNotes(st); renderMock(st); renderFoot(); });
  }
  const noteItem = (c, withScreen = false) => `<li class="note-item ${c.kind}" data-id="${c.id}">
      <div class="ni-h">${c.kind === "add" ? `<span class="tag add">${svg("plus", 13)} اقتراح إضافة</span>` : `<span class="tag">${svg("note", 13)} ${esc(c.label || "تعليق")}</span>`}${withScreen ? `<span class="ni-scr">${SCREENS[c.sid]?.t || ""}</span>` : ""}</div>
      <p>${esc(c.text).replace(/\n/g, "<br>")}</p>
      <div class="ni-acts"><button type="button" data-edit>تعديل</button><button type="button" data-del>حذف</button></div></li>`;
  function bindNoteItems(root, after) {
    root.querySelectorAll(".note-item").forEach((li) => {
      const c = S.comments.find((x) => x.id === li.dataset.id);
      li.querySelector("[data-edit]").onclick = () => editComment(c, after);
      li.querySelector("[data-del]").onclick = () => { if (!confirm("حذف هذه الملاحظة؟")) return; S.comments = S.comments.filter((x) => x.id !== c.id); persist(); after(); };
    });
  }
  function editComment(c, after) {
    const isNew = !c.id;
    const add = c.kind === "add";
    openSheet(`<h2>${add ? "ما الذي تقترح إضافته هنا؟" : "ملاحظتك على هذا الجزء"}</h2>
      ${add ? "" : `<p class="sheet-ctx">${svg("note", 15)} ${esc(c.label)}</p>`}
      <textarea id="cTxt" rows="4" placeholder="${add ? "مثال: زر لإرسال رسالة لولي الأمر مباشرة من البطاقة" : "مثال: أفضّل أن يظهر هذا في الأعلى"}">${esc(c.text || "")}</textarea>
      <div class="sheet-acts"><button class="btn pri" id="cSave">${isNew ? "إضافة الملاحظة" : "حفظ التعديل"}</button>${isNew ? "" : `<button class="btn danger" id="cDel">حذف</button>`}<button class="btn link" id="cCancel">إلغاء</button></div>`);
    const ta = $("#cTxt"); setTimeout(() => ta.focus(), 60);
    const done = after || (() => { const st = steps().find((x) => x.k === cur); renderNotes(st); renderMock(st); renderFoot(); });
    $("#cSave").onclick = () => {
      const text = ta.value.trim(); if (!text) { ta.focus(); return; }
      if (isNew) S.comments.push({ id: uid().slice(0, 12), sid: c.sid, kind: c.kind, el: c.el || "", label: c.label || "", text, at: Date.now() });
      else Object.assign(S.comments.find((x) => x.id === c.id), { text, at: Date.now() });
      persist(); closeSheet(); done(); toast(isNew ? "أُضيفت ملاحظتك" : "حُفظ التعديل");
    };
    $("#cDel")?.addEventListener("click", () => { S.comments = S.comments.filter((x) => x.id !== c.id); persist(); closeSheet(); done(); });
    $("#cCancel").onclick = closeSheet;
  }

  /* ---------- الأسئلة ---------- */
  function renderQuestions() {
    const Q = myQuestions();
    view.innerHTML = `<section class="page">
      <h1>أسئلة من واقع عملك</h1>
      <p class="lead">لا توجد إجابة صحيحة. اختر الأقرب لما تعيشه، وأضف ما تراه.</p>
      <div class="qs">${Q.map((q) => qCard(q)).join("")}</div></section>`;
    view.querySelectorAll(".q").forEach((el) => bindQ(el));
  }
  function qCard(q) {
    const a = S.answers[q.k] || {};
    const sel = q.type === "one" ? [a.v].filter(Boolean) : a.m || [];
    return `<article class="q" data-q="${q.k}"><h2>${q.q}</h2>${q.max ? `<p class="q-hint">اختر حتى ${q.max === 3 ? "ثلاثة" : q.max}</p>` : q.type === "many" ? `<p class="q-hint">اختر كل ما ينطبق</p>` : ""}
      <div class="opts ${q.type}">${q.o.map((o) => `<button type="button" class="opt ${sel.includes(o) ? "on" : ""}" data-o="${esc(o)}" aria-pressed="${sel.includes(o)}"><span class="box">${svg("check", 14, 2.6)}</span><span>${o}</span></button>`).join("")}</div>
      <details class="q-more" ${a.c ? "open" : ""}><summary>أضف تعليقًا</summary><textarea rows="2" placeholder="ما تريد إضافته أو توضيحه">${esc(a.c)}</textarea></details></article>`;
  }
  function bindQ(el) {
    const q = QUESTIONS.find((x) => x.k === el.dataset.q);
    el.querySelectorAll(".opt").forEach((b) => b.onclick = () => {
      const a = (S.answers[q.k] = S.answers[q.k] || {}), o = b.dataset.o;
      if (q.type === "one") a.v = a.v === o ? "" : o;
      else {
        const m = new Set(a.m || []);
        if (m.has(o)) m.delete(o); else { if (q.max && m.size >= q.max) { toast(`اختر ${q.max === 3 ? "ثلاثة" : q.max} فقط، أزل واحدًا أولًا`); return; } m.add(o); }
        a.m = [...m];
      }
      persist();
      const sel = q.type === "one" ? [a.v] : a.m;
      el.querySelectorAll(".opt").forEach((x) => { const on = sel.includes(x.dataset.o); x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
    });
    el.querySelector("textarea").addEventListener("input", (e) => { (S.answers[q.k] = S.answers[q.k] || {}).c = e.target.value; persist(); });
  }

  /* ---------- الأولويات والمقترحات ---------- */
  function renderWrap() {
    const secs = mySections();
    view.innerHTML = `<section class="page">
      <h1>ما الأهم لعملك؟</h1>
      <p class="lead">اختر ثلاثة أقسام بالترتيب: الأول أهمها. نبدأ بها عند البناء.</p>
      <div class="top3" id="top3">${secs.map((s) => { const i = S.top3.indexOf(s.k); return `<button type="button" class="t3 ${i > -1 ? "on" : ""}" data-s="${s.k}"><span class="t3-n">${i > -1 ? i + 1 : ""}</span><span>${s.t}</span></button>`; }).join("")}</div>
      <h2 class="h2">هل هناك ما لم تجده؟</h2>
      <p class="sub">قسم، أو فكرة، أو مشكلة في عملك تتمنى أن تحلّها المنظومة.</p>
      <textarea id="extra" rows="5" placeholder="اكتب ما يخطر لك، ولو سطرًا واحدًا">${esc(S.extra)}</textarea>
    </section>`;
    view.querySelectorAll(".t3").forEach((b) => b.onclick = () => {
      const k = b.dataset.s;
      if (S.top3.includes(k)) S.top3 = S.top3.filter((x) => x !== k);
      else { if (S.top3.length >= 3) { toast("اخترت ثلاثة. أزل واحدًا لتبدّله"); return; } S.top3.push(k); }
      persist();
      view.querySelectorAll(".t3").forEach((x) => { const i = S.top3.indexOf(x.dataset.s); x.classList.toggle("on", i > -1); x.querySelector(".t3-n").textContent = i > -1 ? i + 1 : ""; });
    });
    $("#extra").addEventListener("input", (e) => { S.extra = e.target.value; persist(); });
  }

  /* ---------- المراجعة والإرسال ---------- */
  function renderReview() {
    const path = steps().filter((x) => x.id);
    const rated = path.filter((x) => S.screens[x.id]?.r).length;
    const Q = myQuestions(), answered = Q.filter((q) => S.answers[q.k]?.v || S.answers[q.k]?.m?.length || S.answers[q.k]?.c).length;
    const mine = S.comments.filter((c) => path.some((p) => p.id === c.sid));
    const rLabel = Object.fromEntries(RATINGS.map((r) => [r.k, r.t]));
    view.innerHTML = `<section class="page">
      <h1>راجع قبل الإرسال</h1>
      ${S.status === "submitted" ? `<p class="banner ok">${svg("check", 18)} أرسلت ملاحظاتك ${fmtDate(S.submittedAt)}. أي تعديل الآن يحدّث ردّك نفسه، ولن يتكرر.</p>` : `<p class="lead">هذه خلاصة ما وضعته. يمكنك تعديل أي شيء قبل الإرسال.</p>`}
      <div class="rv">
        <section class="rv-b"><div class="rv-h"><h2>بياناتك</h2><button class="btn link" data-go="me">تعديل</button></div>
          <p><b>${esc(S.name)}</b>، ${S.roles.map((r) => ROLE[r].t).join(" و")}${S.programs.length ? "، " + S.programs.map((p) => PROGRAMS.find((x) => x.k === p).t).join(" و") : ""}${S.menProgram ? "، حلقة في " + PROGRAMS.find((x) => x.k === S.menProgram).t + (S.halaqa ? " (" + esc(S.halaqa) + ")" : "") : ""}</p></section>
        <section class="rv-b"><div class="rv-h"><h2>الشاشات</h2><span class="sub">قيّمت ${rated} من ${path.length}</span></div>
          <ul class="rv-scr">${path.map((x) => { const f = S.screens[x.id] || {}, n = comments(x.id).length; return `<li><button data-go="scr-${x.id}"><span class="grow">${SCREENS[x.id].t}</span>${n ? `<span class="cnt">${count(n, "ملاحظة", "ملاحظتان", "ملاحظات")}</span>` : ""}${f.r ? `<span class="rt r-${f.r}">${rLabel[f.r]}</span>` : `<span class="rt none">لم تُقيَّم</span>`}</button></li>`; }).join("")}</ul></section>
        <section class="rv-b"><div class="rv-h"><h2>ملاحظاتك على الشاشات</h2><span class="sub">${mine.length}</span></div>
          ${mine.length ? `<ul class="notes" id="allNotes">${mine.map((c) => noteItem(c, true)).join("")}</ul>` : `<p class="sub">لم تضع ملاحظات على أجزاء محددة. لا بأس، ويمكنك العودة لأي شاشة.</p>`}</section>
        <section class="rv-b"><div class="rv-h"><h2>الأسئلة</h2><button class="btn link" data-go="questions">${answered ? "تعديل" : "أجب الآن"}</button></div><p class="sub">أجبت عن ${answered} من ${Q.length}</p></section>
        <section class="rv-b"><div class="rv-h"><h2>أولوياتك ومقترحاتك</h2><button class="btn link" data-go="wrap">تعديل</button></div>
          ${S.top3.length ? `<ol class="rv-top">${S.top3.map((k) => `<li>${SECTIONS.find((s) => s.k === k)?.t}</li>`).join("")}</ol>` : `<p class="sub">لم تحدد أولويات بعد.</p>`}
          ${S.extra ? `<blockquote>${esc(S.extra).replace(/\n/g, "<br>")}</blockquote>` : ""}</section>
      </div>
      <section class="rv-b"><div class="rv-h"><h2>رابطك الخاص للعودة</h2></div>${linkBox()}</section>
      <div class="send-box"><button class="btn gold lg" id="sendBtn">${S.status === "submitted" ? "إرسال التحديث" : "إرسال ملاحظاتي"}</button>
        ${api.enabled ? "" : `<p class="sub">الإرسال غير مفعّل في هذه النسخة التجريبية، وسيُحفظ ردّك كملف.</p>`}</div>
    </section>`;
    view.querySelectorAll("[data-go]").forEach((b) => b.onclick = () => go(b.dataset.go));
    const an = $("#allNotes"); if (an) bindNoteItems(an, renderReview);
    $("#sendBtn").onclick = submit;
    bindLinkBox(view);
  }

  let sending = false;
  async function submit() {
    if (sending) return;
    sending = true;
    const btns = [$("#sendBtn"), $("#nextBtn")].filter(Boolean);
    btns.forEach((b) => { b.disabled = true; b.dataset.t = b.textContent; b.textContent = "يُرسَل…"; });
    const prev = { status: S.status, submittedAt: S.submittedAt };
    S.status = "submitted"; S.submittedAt = S.submittedAt || Date.now(); S.lastSentAt = Date.now();
    persist(false);
    try {
      if (!api.enabled) throw new Error("no-endpoint");
      clearTimeout(syncTimer);
      await api.save(S); setSync("saved");
      sending = false; go("done");
    } catch (e) {
      sending = false;
      if (e.message === "no-endpoint") { go("done"); downloadMine(); return; }
      Object.assign(S, prev); persist(false);
      btns.forEach((b) => { b.disabled = false; b.textContent = b.dataset.t; });
      openSheet(`<h2>لم يكتمل الإرسال</h2><p>يبدو أن الاتصال ضعيف. ملاحظاتك محفوظة على جهازك ولن تضيع.</p><div class="sheet-acts"><button class="btn pri" id="retry">حاول مرة أخرى</button><button class="btn" id="dl">تنزيل ردّي كملف</button></div>`);
      $("#retry").onclick = () => { closeSheet(); submit(); };
      $("#dl").onclick = downloadMine;
    }
  }
  function renderDone() {
    document.body.dataset.step = "done";
    top.hidden = true; foot.hidden = true;
    const n = S.comments.length, offline = !api.enabled;
    view.innerHTML = `<section class="done">
      <div class="seal" aria-hidden="true">${svg("check", 44, 2)}</div>
      <h1>جزاك الله خيرًا يا ${esc(firstName())}</h1>
      <p class="lead">${offline ? "حُفظ ردّك. أرسل الملف المنزَّل إلى منسّق المراجعة." : "وصلت ملاحظاتك. سنقرؤها كلها، ونعود إليك إن احتجنا إلى توضيح."}</p>
      <p class="sub">${n ? `وضعت ${count(n, "ملاحظة", "ملاحظتين", "ملاحظات")} على الشاشات، و` : ""}قيّمت ${count(Object.values(S.screens).filter((x) => x.r).length, "شاشة", "شاشتين", "شاشات")}.</p>
      ${offline ? `<button class="btn gold lg" id="dl2">${svg("download", 18)} تنزيل ردّي</button>` : ""}
      <div class="done-acts"><button class="btn" id="edit">تعديل ملاحظاتي</button></div>
      <p class="sub small">لتعديلها لاحقًا افتح رابطك الخاص:</p>${linkBox()}
    </section>`;
    bindLinkBox(view);
    $("#edit").onclick = () => go("review");
    $("#dl2")?.addEventListener("click", downloadMine);
    window.scrollTo(0, 0);
  }
  function downloadMine() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: "application/json" }));
    a.download = `مراجعة-${S.name.replace(/\s+/g, "-")}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------- الخريطة ---------- */
  function openMap() {
    const all = steps();
    const groups = [];
    all.slice(1).forEach((s) => {
      const g = s.k === "me" ? "عنك" : s.id ? (s.id === "work" ? "مشترك" : ROLE[s.role].t) : "الختام";
      let G = groups.find((x) => x.g === g); if (!G) groups.push((G = { g, items: [] }));
      G.items.push(s);
    });
    const name = (s) => s.id ? SCREENS[s.id].t : { me: "بياناتك", questions: "أسئلة من واقع عملك", wrap: "الأولويات والمقترحات", review: "المراجعة والإرسال" }[s.k];
    openSheet(`<h2>خريطة المراجعة</h2><p class="sub">انتقل إلى أي شاشة. لا يلزمك المرور على كل شيء.</p>
      ${groups.map((G) => `<div class="map-g"><h3>${G.g === "مشترك" ? "التواصل والتكليفات" : G.g}</h3><ul>${G.items.map((s) => { const f = s.id && S.screens[s.id], n = s.id ? comments(s.id).length : 0, seen = s.id && S.visited[s.id]; return `<li><button data-k="${s.k}" class="${s.k === cur ? "cur" : ""}"><span class="mk ${f?.r ? "r-" + f.r : seen ? "seen" : ""}">${f?.r ? svg("check", 12, 3) : ""}</span><span class="grow">${name(s)}</span>${n ? `<span class="cnt">${svg("note", 12)} ${n}</span>` : ""}</button></li>`; }).join("")}</ul></div>`).join("")}${S.id && S.savedOnce ? `<div class="map-g"><h3>رابطك الخاص للعودة</h3>${linkBox()}</div>` : ""}`, null, "map");
    bindLinkBox(sheet);
    document.querySelectorAll("#sheet [data-k]").forEach((b) => b.onclick = () => go(b.dataset.k));
  }

  /* ---------- اللوحة المنبثقة والتنبيه ---------- */
  const sheet = $("#sheet");
  function openSheet(html, _, cls = "") {
    sheet.innerHTML = `<div class="sheet-bg" data-close></div><div class="sheet-card ${cls}" role="dialog" aria-modal="true"><button class="sheet-x" data-close aria-label="إغلاق">${svg("x", 18)}</button>${html}</div>`;
    sheet.hidden = false; document.documentElement.classList.add("locked");
    sheet.querySelectorAll("[data-close]").forEach((x) => x.onclick = closeSheet);
  }
  function closeSheet() { if (sheet.hidden) return; sheet.hidden = true; sheet.innerHTML = ""; document.documentElement.classList.remove("locked"); }
  addEventListener("keydown", (e) => { if (e.key === "Escape") { closeSheet(); setAnnot(false); } });
  let tt;
  function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 2400); }

  /* ---------- الإقلاع ---------- */
  async function boot() {
    const r = new URLSearchParams(location.search).get("r");
    const id = r || ls.get("rv:current");
    if (id) {
      const local = ls.get(key(id));
      if (local) S = { ...blank(), ...local };
      if (r && api.enabled) {
        try { const remote = await api.load(r); if (remote && (!local || remote.updatedAt > local.updatedAt)) S = { ...blank(), ...remote }; } catch (e) {}
      }
      if (S.id) ls.set("rv:current", S.id);
    }
    const h = location.hash.slice(1);
    show(h || "welcome");
  }
  boot();
})();
