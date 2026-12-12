/* محاكاة شاشات المنظومة ببيانات تجريبية. كل عنصر قابل للتعليق يحمل data-c (مفتاح) وdata-l (اسم يظهر للمشارك). */
window.RM = (() => {
  const { svg, esc } = RS;
  const C = (k, l, inner, cls = "", tag = "div") => `<${tag} class="t ${cls}" data-c="${k}" data-l="${esc(l)}">${inner}</${tag}>`;
  const A = (act, v = "") => `data-act="${act}" data-v="${esc(v)}"`;
  const pill = (t, tone = "") => `<span class="m-pill ${tone}">${t}</span>`;
  const av = (n, tone = "") => `<span class="m-av ${tone}">${esc(n.replace(/^أ\.\s*/, "").trim()[0] || "؟")}</span>`;
  const head = (title, sub = "", back = "") => `<header class="m-bar">${back ? `<button class="m-ib" ${A(back)} aria-label="رجوع">${svg("back", 18)}</button>` : ""}<div><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</div></header>`;
  const tabs = (list, cur, act = "tab") => `<nav class="m-tabs">${list.map(([k, t, n]) => `<button class="${k === cur ? "on" : ""}" ${A(act, k)}>${t}${n ? `<i>${n}</i>` : ""}</button>`).join("")}</nav>`;
  const bar = (p, tone = "") => `<span class="m-meter ${tone}"><i style="width:${Math.max(2, Math.min(100, p))}%"></i></span>`;

  /* ---------- بيانات تجريبية ---------- */
  const STU = [
    { n: "أحمد سامي", a: [1, 1, 1, 1, 1, 1, 2, 1, 1, 1], g: [8, 9, 9, 8, 9], age: 15, sch: "الصف العاشر", gu: "سامي أحمد، الأب", hifz: "جزء عمّ، وتبارك", pts: 14 },
    { n: "عمر خالد", a: [1, 1, 1, 0, 1, 1, 1, 1, 1, 1], g: [9, 9, 10, 9, 9], age: 14, sch: "الصف التاسع", gu: "خالد عمر، الأب", hifz: "ثلاثة أجزاء", pts: 18 },
    { n: "يوسف ماهر", a: [1, 1, 1, 1, 1, 1, 1, 1, 0, 0], g: [7, 6, 7, 0, 0], age: 15, sch: "الصف العاشر", gu: "ماهر يوسف، الأب", hifz: "جزء عمّ", pts: 4, flag: "غاب آخر لقاءين دون عذر" },
    { n: "أنس جمال", a: [1, 1, 1, 1, 2, 1, 1, 1, 1, 1], g: [8, 8, 7, 8, 8], age: 14, sch: "الصف التاسع", gu: "جمال أنس، الأب", hifz: "جزءان", pts: 9 },
    { n: "حمزة رامي", a: [1, 1, 1, 1, 1, 1, 0, 1, 0, 0], g: [7, 7, 0, 6, 0], age: 16, sch: "الصف الحادي عشر", gu: "رامي حمزة، الأب", hifz: "جزء عمّ", pts: 2, flag: "حضر لقاءين من آخر أربعة" },
    { n: "بلال حسن", a: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], g: [10, 9, 10, 10, 9], age: 15, sch: "الصف العاشر", gu: "حسن بلال، الأب", hifz: "خمسة أجزاء", pts: 22 },
    { n: "زيد نبيل", a: [1, 1, 2, 1, 1, 1, 1, 1, 1, 1], g: [8, 8, 9, 8, 8], age: 14, sch: "الصف التاسع", gu: "نبيل زيد، الأب", hifz: "جزءان", pts: 11 },
    { n: "مصعب فادي", a: [1, 1, 1, 1, 1, 0, 1, 1, 1, 1], g: [9, 8, 8, 9, 8], age: 15, sch: "الصف العاشر", gu: "فادي مصعب، الأب", hifz: "ثلاثة أجزاء", pts: 12 },
  ];
  const rate = (s) => { const c = s.a.filter((x) => x !== 2); return Math.round(c.filter((x) => x === 1).length / c.length * 100); };
  const avg = (s) => { const g = s.g.filter(Boolean); return (g.reduce((a, b) => a + b, 0) / (g.length || 1)).toFixed(1); };
  const dots = (a) => `<span class="m-dots">${a.slice(-5).map((x) => `<i class="d${x}"></i>`).join("")}</span>`;

  /* ---------- حالة المحاكاة لكل شاشة ---------- */
  let ms = {};
  const st = (id, d) => (ms[id] = ms[id] || d);

  /* ---------- بطاقة الطالب (مشتركة) ---------- */
  function studentCard(s, S, backAct) {
    const t = S.tab || "over";
    const body = {
      over: C("info", "البيانات الأساسية", `<dl class="m-dl"><dt>العمر</dt><dd>${s.age} سنة</dd><dt>الدراسة</dt><dd>${s.sch}</dd><dt>الانضمام</dt><dd>تشرين الأول 2025</dd><dt>الحفظ</dt><dd>${s.hifz}</dd></dl>`, "m-card") +
        C("guardian", "ولي الأمر والتواصل معه", `<div class="m-row"><span>${av(s.gu)}</span><div class="grow"><b>${s.gu}</b><small>آخر تواصل قبل 12 يومًا</small></div><button class="m-btn sm">${svg("phone", 15)} تواصل</button></div>`, "m-card"),
      att: C("att", "سجل الحضور", `<div class="m-attgrid">${s.a.map((x, i) => `<span class="d${x}"><b>${i + 1}</b></span>`).join("")}</div><p class="m-legend"><i class="d1"></i>حاضر <i class="d2"></i>غياب بعذر <i class="d0"></i>غياب</p><p class="m-big">${rate(s)}%<small> نسبة الحضور بعد استبعاد الأعذار</small></p>`, "m-card"),
      grades: C("grades", "الدرجات في آخر اللقاءات", `${["الواجب", "التسميع", "التفاعل"].map((b, j) => `<div class="m-gr"><span>${b}</span><span class="m-spark">${s.g.map((v) => `<i style="height:${Math.max(6, (v - j * 0.6) * 10)}%"></i>`).join("")}</span><b>${Math.max(0, (avg(s) - j * 0.3)).toFixed(1)}</b></div>`).join("")}`, "m-card"),
      rew: C("rewards", "سجل التميّز والمتابعة السلوكية", `<ul class="m-log"><li class="up"><b>+3</b><div>ساعد زميله في التسميع<small>أ. سامر، الأحد الماضي</small></div></li><li class="up"><b>+2</b><div>حضور كامل هذا الشهر<small>تلقائي</small></div></li><li class="dn"><b>−1</b><div>تأخّر متكرر عن بداية اللقاء<small>بانتظار اعتماد المشرف</small></div></li></ul><button class="m-btn ghost">${svg("plus", 15)} تسجيل جديد</button>`, "m-card"),
      notes: C("notes", "الملاحظات التربوية", `<p class="m-lock">${svg("lock", 14)} يراها المربي والمشرف والمدير فقط</p><div class="m-note"><p>يتحسّن حين يُكلَّف بمسؤولية في الحلقة. اقترحتُ أن يقود فقرة الأذكار.</p><small>أ. سامر، 3 كانون الأول</small></div><div class="m-note"><p>تحدّثت مع والده بخصوص الغياب، وعد بالمتابعة.</p><small>أ. يوسف، 28 تشرين الثاني</small></div>`, "m-card"),
    }[t];
    return `${head(s.n, "حلقة 3، التأسيس التربوي", backAct)}
      <div class="m-body">
        ${C("profile", "رأس البطاقة", `<div class="m-prof">${av(s.n, "lg")}<div><b>${s.n}</b><small>${s.age} سنة، ${s.sch}</small>${s.flag ? pill(s.flag, "warn") : pill("منتظم", "ok")}</div></div>`)}
        ${C("stats", "الأرقام السريعة", `<div class="m-stats"><div><b>${rate(s)}%</b><small>الحضور</small></div><div><b>${avg(s)}</b><small>متوسط الدرجات</small></div><div><b>+${s.pts}</b><small>نقاط التميّز</small></div></div>`)}
        ${C("tabs", "تبويبات البطاقة", tabs([["over", "نظرة عامة"], ["att", "الحضور"], ["grades", "الدرجات"], ["rew", "التميّز"], ["notes", "ملاحظات"]], t))}
        ${body}
        ${C("print", "طباعة البطاقة وتصديرها", `<button class="m-btn ghost wide">${svg("download", 15)} تصدير البطاقة PDF</button>`)}
      </div>`;
  }

  /* ---------- مركز التواصل والتكليفات (مشترك) ---------- */
  const WORK = {
    men: {
      tasks: [
        { t: "تجهيز مسابقة الحفظ في حلقتك", from: "أ. يوسف", to: "أنت", due: "الخميس 17 كانون الأول", pr: "عالية", st: "قيد التنفيذ", p: 60 },
        { t: "جمع أسماء المشاركين في المخيم الشتوي", from: "أ. يوسف", to: "مربّو البرنامج", lead: "أ. سامر", due: "20 كانون الأول", pr: "متوسطة", st: "جديد", p: 0 },
        { t: "رفع صور نشاط الأسبوع الماضي", from: "أ. حسان", to: "أنت", due: "انتهى", pr: "عادية", st: "سُلّم", p: 100 },
      ],
      chats: [["مجموعة برنامج التأسيس", "أ. يوسف: تذكير برفع الكشوف قبل الخميس", 3, 1], ["أ. يوسف", "أرسلت لك قالب التحضير الجديد", 1, 0], ["فريق المخيم الشتوي", "أ. حسان: تم حجز المكان", 0, 1]],
      can: false,
    },
    sup: {
      tasks: [
        { t: "تقرير منتصف الفصل لبرنامج التأسيس", from: "أ. عبد الله", to: "أنت", due: "الأحد 20 كانون الأول", pr: "عالية", st: "قيد التنفيذ", p: 40 },
        { t: "تجهيز مسابقة الحفظ في الحلقات", from: "أنت", to: "مربّو البرنامج (6)", lead: "أ. سامر", due: "17 كانون الأول", pr: "عالية", st: "قيد التنفيذ", p: 66, team: "4 من 6 أنجزوا" },
        { t: "مراجعة خطة الوحدة الثامنة", from: "أنت", to: "أ. ياسر", due: "15 كانون الأول", pr: "متوسطة", st: "بانتظار مراجعتك", p: 90 },
      ],
      chats: [["مجموعة برنامج التأسيس", "أ. سامر: تم رفع كشف حلقة 3", 2, 1], ["مشرفو البرامج", "أ. عبد الله: اجتماع الأحد بعد العصر", 1, 1], ["أ. سامر", "شكرًا على الملاحظة، عدّلت التحضير", 0, 0]],
      can: true,
    },
    dir: {
      tasks: [
        { t: "تقرير منتصف الفصل", from: "أنت", to: "مشرفو البرامج (3)", lead: "أ. يوسف", due: "20 كانون الأول", pr: "عالية", st: "قيد التنفيذ", p: 66, team: "2 من 3 سلّموا" },
        { t: "خطة المخيم الشتوي", from: "أنت", to: "فريق النشاطات", lead: "أ. حسان", due: "25 كانون الأول", pr: "عالية", st: "قيد التنفيذ", p: 45 },
        { t: "مراجعة مصروفات الفصل الأول", from: "أنت", to: "أ. ماجد", due: "31 كانون الأول", pr: "متوسطة", st: "جديد", p: 0 },
      ],
      chats: [["مشرفو البرامج", "أ. يوسف: أرسلت تقرير التأسيس", 2, 1], ["الإدارة", "أ. ماجد: مسودة ميزانية الفصل الثاني", 1, 1], ["أ. حسان", "المكان محجوز، أرسلت العقد", 0, 0]],
      can: true,
    },
    crs: {
      tasks: [
        { t: "حجز مكان المخيم الشتوي", from: "أنت", to: "أ. حمزة", due: "15 كانون الأول", pr: "عالية", st: "سُلّم", p: 100 },
        { t: "تجهيز فقرات المسابقات", from: "أنت", to: "فريق المخيم (4)", lead: "أ. بلال", due: "22 كانون الأول", pr: "متوسطة", st: "قيد التنفيذ", p: 50, team: "2 من 4 أنجزوا" },
        { t: "جمع أسماء المشاركين", from: "أنت", to: "مشرفو البرامج (3)", lead: "أ. يوسف", due: "20 كانون الأول", pr: "عالية", st: "قيد التنفيذ", p: 33 },
      ],
      chats: [["فريق المخيم الشتوي", "أ. بلال: أنهيت فقرة المسابقة الأولى", 4, 1], ["مشرفو البرامج", "أ. يوسف: أسماء التأسيس جاهزة", 1, 1], ["أ. حمزة", "أرسلت لك صور المكان", 0, 0]],
      can: true,
    },
  };
  const stTone = (s) => (s === "سُلّم" || s === "معتمد" ? "ok" : s === "جديد" ? "info" : s.startsWith("بانتظار") ? "gold" : "warn");

  function work(role) {
    const W = WORK[role] || WORK.men, S = st("work", { tab: "tasks" });
    const t = S.tab;
    if (S.open != null) {
      const k = W.tasks[S.open];
      const steps = ["أُسند", "قيد التنفيذ", "سُلّم", "رُوجع واعتُمد"];
      const cur = k.p >= 100 ? 2 : k.p > 0 ? 1 : 0;
      return `${head("تفاصيل التكليف", "", "closeTask")}<div class="m-body">
        ${C("task-head", "عنوان التكليف وأطرافه", `<div class="m-card"><h4>${k.t}</h4><dl class="m-dl"><dt>من</dt><dd>${k.from}</dd><dt>إلى</dt><dd>${k.to}</dd>${k.lead ? `<dt>المسؤول الرئيسي</dt><dd>${k.lead}</dd>` : ""}<dt>الموعد</dt><dd>${k.due}</dd><dt>الأولوية</dt><dd>${pill(k.pr, k.pr === "عالية" ? "bad" : "")}</dd></dl></div>`)}
        ${C("task-steps", "مراحل الإنجاز", `<ol class="m-steps">${steps.map((s, i) => `<li class="${i < cur ? "done" : i === cur ? "cur" : ""}">${s}</li>`).join("")}</ol>${k.team ? `<p class="m-sub">${k.team}</p>` : ""}`, "m-card")}
        ${C("task-files", "مرفقات التكليف", `<div class="m-chips"><span class="m-file">${svg("file", 14)} نموذج-المسابقة.pdf</span><span class="m-file">${svg("file", 14)} قائمة-الأسئلة.docx</span></div>`, "m-card")}
        ${C("task-comments", "التعليقات على التكليف", `<div class="m-msg them"><b>أ. يوسف</b>أرجو أن تكون الأسئلة من الوحدات 5 إلى 7</div><div class="m-msg me">تمام، أرسلها لك الثلاثاء</div><div class="m-input">اكتب تعليقًا… ${svg("send", 16)}</div>`, "m-card")}
        ${C("task-actions", "تحديث الحالة والتسليم", `<div class="m-row2"><button class="m-btn ghost">تحديث نسبة الإنجاز</button><button class="m-btn">تسليم للمراجعة</button></div>`)}
      </div>`;
    }
    if (S.compose) {
      const team = S.team;
      return `${head("تكليف جديد", "", "closeCompose")}<div class="m-body">
        ${C("new-what", "المطلوب والوصف", `<label class="m-lbl">المطلوب</label><div class="m-field">إعداد تقرير الحضور لشهر كانون الأول</div><label class="m-lbl">التفاصيل</label><div class="m-field tall">يشمل الحضور وأسماء الغائبين المتكررين وما تم معهم.</div>`, "m-card")}
        ${C("new-who", "إسناد لشخص أو فريق", `<label class="m-lbl">يُسند إلى</label><div class="m-seg"><button class="${team ? "" : "on"}" ${A("team", "0")}>شخص واحد</button><button class="${team ? "on" : ""}" ${A("team", "1")}>فريق</button></div>${team ? `<div class="m-chips">${["أ. سامر", "أ. ياسر", "أ. معاذ", "أ. حمزة"].map((n, i) => `<span class="m-chip ${i < 3 ? "on" : ""}">${n}</span>`).join("")}</div><label class="m-lbl">المسؤول الرئيسي</label><div class="m-field">أ. سامر</div>` : `<div class="m-field">أ. سامر، حلقة 3</div>`}`, "m-card")}
        ${C("new-when", "الموعد والأولوية", `<div class="m-row2"><div><label class="m-lbl">الموعد</label><div class="m-field">${svg("cal", 14)} 20 كانون الأول</div></div><div><label class="m-lbl">الأولوية</label><div class="m-field">متوسطة</div></div></div>`, "m-card")}
        ${C("new-attach", "إرفاق ملفات بالتكليف", `<button class="m-btn ghost wide">${svg("clip", 15)} إرفاق ملف</button>`)}
        ${C("new-send", "إرسال التكليف", `<button class="m-btn wide">إسناد التكليف</button><p class="m-sub">يصل تنبيه للمكلَّف داخل المنظومة وعلى واتساب</p>`)}
      </div>`;
    }
    if (S.chat != null) {
      const c = W.chats[S.chat];
      return `${head(c[0], c[3] ? "مجموعة" : "محادثة فردية", "closeChat")}<div class="m-body chat">
        ${C("chat-pinned", "رسالة مثبتة", `<div class="m-pinned">${svg("megaphone", 14)} مثبّتة: مواعيد رفع الكشوف قبل الخميس من كل أسبوع</div>`)}
        ${C("chat-thread", "الرسائل", `<div class="m-msg them"><b>أ. يوسف</b>السلام عليكم، أرسلت لكم عرض الوحدة السابعة</div><div class="m-msg them file">${svg("file", 16)} عرض-الوحدة-7.pdf<small>2.4 م.ب</small></div><div class="m-msg me">وعليكم السلام، وصل. جزاك الله خيرًا</div><div class="m-msg them"><b>أ. معاذ</b>هل نؤجل المسابقة أسبوعًا؟</div>`)}
        ${C("chat-input", "كتابة رسالة وإرفاق ملف", `<div class="m-input">${svg("clip", 16)} اكتب رسالة… ${svg("send", 16)}</div>`)}
      </div>`;
    }
    const body = {
      tasks: C("task-list", "قائمة التكليفات", W.tasks.map((k, i) => `<button class="m-task" ${A("openTask", i)}><div class="m-row"><b class="grow">${k.t}</b>${pill(k.st, stTone(k.st))}</div><small>${k.from === "أنت" ? "إلى " + k.to : "من " + k.from}${k.lead ? "، والمسؤول الرئيسي " + k.lead : ""}</small><div class="m-row"><small class="grow">${svg("clock", 13)} ${k.due}</small>${bar(k.p, k.p >= 100 ? "ok" : "")}</div></button>`).join("")) + (W.can ? C("task-new", "إنشاء تكليف جديد", `<button class="m-btn wide" ${A("compose")}>${svg("plus", 15)} تكليف جديد</button>`) : ""),
      chats: C("chat-list", "قائمة المحادثات والمجموعات", W.chats.map((c, i) => `<button class="m-li" ${A("openChat", i)}>${av(c[0], c[3] ? "grp" : "")}<div class="grow"><b>${c[0]}</b><small>${c[1]}</small></div>${c[2] ? `<span class="m-badge">${c[2]}</span>` : ""}</button>`).join("")),
      ann: C("ann-list", "التعاميم والإعلانات", `<div class="m-card"><div class="m-row">${svg("megaphone", 18)}<b class="grow">مواعيد اختبارات نهاية الفصل</b>${pill("جديد", "info")}</div><p class="m-sub">من الإدارة، أمس</p><p>تبدأ اختبارات نهاية الفصل يوم الأحد 27 كانون الأول، وتُسلَّم النتائج خلال أسبوع.</p>${role === "men" ? `<button class="m-btn sm">${svg("check", 14)} اطّلعت</button>` : `<div class="m-row"><span class="grow m-sub">${svg("eye", 13)} اطّلع 11 من 14</span><button class="m-btn sm ghost">تذكير من لم يطّلع</button></div>`}</div><div class="m-card"><div class="m-row">${svg("megaphone", 18)}<b class="grow">تحديث قالب التحضير</b>${pill("اطّلعت", "ok")}</div><p class="m-sub">من مشرف البرنامج، الأسبوع الماضي</p></div>`),
    }[t];
    return `${head("التواصل والتكليفات", "تصوّر أولي")}<div class="m-body">
      ${C("work-tabs", "أقسام مركز التواصل", tabs([["tasks", "التكليفات", W.tasks.length], ["chats", "المحادثات", 3], ["ann", "التعاميم", 1]], t))}
      ${body}
      ${C("notify", "طريقة وصول التنبيهات", `<div class="m-notify">${svg("bell", 16)}<span class="grow">التنبيهات تصلك</span><span class="m-chip on">في المنظومة</span><span class="m-chip on">واتساب</span><span class="m-chip">البريد</span></div>`)}
    </div>`;
  }

  /* ---------- الشاشات ---------- */
  const R = {};

  R["men-students"] = () => {
    const S = st("men-students", {});
    if (S.stu != null) return studentCard(STU[S.stu], S, "closeStu");
    return `${head("حلقتي", "حلقة 3، التأسيس التربوي")}<div class="m-body">
      ${C("search", "البحث في الطلاب", `<div class="m-search">${svg("search", 16)} ابحث باسم الطالب</div>`)}
      ${C("summary", "ملخص الحلقة", `<div class="m-stats"><div><b>${STU.length}</b><small>طالبًا</small></div><div><b>86%</b><small>الحضور هذا الشهر</small></div><div class="warn"><b>2</b><small>بحاجة متابعة</small></div></div>`)}
      ${C("list", "قائمة الطلاب", STU.map((s, i) => `<button class="m-li" ${A("openStu", i)}>${av(s.n)}<div class="grow"><b>${s.n}</b><small>${s.flag ? `<span class="tw">${s.flag}</span>` : `الحضور ${rate(s)}%`}</small></div>${dots(s.a)}</button>`).join(""))}
      ${C("add", "إضافة طالب", `<button class="m-btn ghost wide">${svg("plus", 15)} إضافة طالب للحلقة</button>`)}
    </div>`;
  };

  R["men-card"] = () => studentCard(STU[0], st("men-card", {}), "");

  R["men-sheet"] = () => {
    const S = st("men-sheet", { att: { 0: 1, 1: 1, 2: 0, 3: 2 }, sc: { 0: [9, 8, 9], 1: [10, 9, 9], 3: [8, 0, 7] }, ak: { 0: "ممتاز", 1: "ممتاز", 3: "جيد" } });
    const done = Object.keys(S.att).length;
    const card = (s, i) => {
      const a = S.att[i];
      const sc = S.sc[i] || [0, 0, 0];
      return `<div class="m-card m-sc"><div class="m-row">${av(s.n)}<b class="grow">${s.n}</b>${a == null ? pill("لم يُرصد") : ""}</div>
        ${i === 0 ? C("att-toggle", "خيارات الحضور", seg(i, a)) : seg(i, a)}
        ${a === 1 ? (i === 0 ? C("scores", "بنود الدرجات", steppers(i, sc)) : steppers(i, sc)) + (i === 0 ? C("akhlaq", "تقييم الأخلاق", akh(i)) : akh(i)) + (i === 0 ? C("quick-reward", "تسجيل تميّز سريع", `<button class="m-link">${svg("gift", 14)} تسجيل تميّز أو ملاحظة</button>`) : "") : a === 0 ? `<p class="m-sub tw">غياب دون عذر. سيصل تنبيه للمشرف إن تكرر</p>` : a === 2 ? `<div class="m-field">العذر: سفر مع العائلة</div>` : ""}
      </div>`;
    };
    const seg = (i, a) => `<div class="m-seg att">${[[1, "حاضر"], [2, "بعذر"], [0, "غائب"]].map(([v, t]) => `<button class="${a === v ? "on a" + v : ""}" ${A("att", i + ":" + v)}>${t}</button>`).join("")}</div>`;
    const steppers = (i, sc) => `<div class="m-steppers">${["الواجب", "التسميع", "التفاعل"].map((b, j) => `<div><small>${b}</small><div class="m-step"><button ${A("sc", i + ":" + j + ":-1")} aria-label="إنقاص">${svg("minus", 14)}</button><b>${sc[j]}</b><button ${A("sc", i + ":" + j + ":1")} aria-label="زيادة">${svg("plus", 14)}</button></div></div>`).join("")}</div>`;
    const akh = (i) => `<div class="m-chips">${["ممتاز", "جيد", "يحتاج متابعة"].map((x) => `<button class="m-chip ${S.ak[i] === x ? "on" : ""}" ${A("ak", i + ":" + x)}>${x}</button>`).join("")}</div>`;
    return `${head("كشف اللقاء", "الأحد 13 كانون الأول")}<div class="m-body">
      ${C("session", "معلومات اللقاء ووحدة المنهج", `<div class="m-card soft"><div class="m-row">${svg("route", 16)}<div class="grow"><b>الوحدة السابعة: آداب طالب العلم</b><small>من خطة البرنامج، الأسبوع 7 من 12</small></div></div></div>`)}
      ${C("progress", "تقدّم الرصد", `<div class="m-row"><small class="grow">رصدت ${done} من ${STU.length}</small>${bar(done / STU.length * 100)}</div>`)}
      ${STU.slice(0, 5).map(card).join("")}
      ${C("submit", "حفظ الكشف ورفعه", `<div class="m-row2"><button class="m-btn ghost">حفظ مسودة</button><button class="m-btn">رفع للمشرف</button></div><p class="m-sub">يمكنك التعديل خلال 48 ساعة من الرفع</p>`)}
    </div>`;
  };

  R["men-prep"] = () => {
    const S = st("men-prep", { tab: "now" });
    if (S.tab === "old") return `${head("تحضير الدرس", "حلقة 3")}<div class="m-body">${tabs([["now", "لقاء الأحد"], ["old", "تحاضيري السابقة"]], "old")}
      ${C("history", "سجل التحاضير السابقة", [["الوحدة السادسة: بر الوالدين", "معتمد", "ok"], ["الوحدة الخامسة: الصحبة الصالحة", "معتمد", "ok"], ["الوحدة الرابعة: الصلاة", "أُعيد بملاحظة", "warn"]].map(([n, s, tone]) => `<div class="m-li">${svg("file", 18)}<div class="grow"><b>${n}</b></div>${pill(s, tone)}</div>`).join(""))}</div>`;
    return `${head("تحضير الدرس", "حلقة 3")}<div class="m-body">${tabs([["now", "لقاء الأحد"], ["old", "تحاضيري السابقة"]], "now")}
      ${C("status", "حالة التحضير", `<div class="m-banner gold">${svg("clock", 16)} بانتظار اعتماد أ. يوسف. أرسلته أمس</div>`)}
      ${C("template", "قالب التحضير الجاهز", `<button class="m-link">${svg("file", 14)} استخدام قالب المشرف للوحدة السابعة</button>`)}
      ${C("unit", "وحدة المنهج", `<label class="m-lbl">الوحدة من خطة البرنامج</label><div class="m-field">${svg("route", 14)} السابعة: آداب طالب العلم</div>`, "m-card")}
      ${C("goal", "هدف اللقاء", `<label class="m-lbl">الهدف</label><div class="m-field">أن يعرف الطالب ثلاثة من آداب طلب العلم ويطبّق واحدًا منها في الحلقة</div>`, "m-card")}
      ${C("axes", "محاور اللقاء وتوقيتها", `<label class="m-lbl">المحاور</label><ol class="m-ol"><li>قصة الإمام مالك مع شيخه <small>10 د</small></li><li>آداب المجلس والسؤال <small>15 د</small></li><li>نشاط: موقف وحلّ <small>15 د</small></li></ol>`, "m-card")}
      ${C("homework", "الواجب", `<label class="m-lbl">الواجب</label><div class="m-field">كتابة موقف طبّق فيه أدبًا من آداب طلب العلم</div>`, "m-card")}
      ${C("attach", "المرفقات", `<label class="m-lbl">المرفقات</label><div class="m-chips"><span class="m-file">${svg("file", 14)} عرض-الوحدة-7.pdf</span><span class="m-file">${svg("camera", 14)} بطاقات-النشاط.jpg</span><span class="m-file add">${svg("plus", 14)} إرفاق</span></div>`, "m-card")}
      ${C("sup-comment", "تعليق المشرف", `<div class="m-msg them"><b>أ. يوسف</b>تحضير جميل. اجعل النشاط قبل المحور الثاني ليكون مدخلًا له</div>`)}
    </div>`;
  };

  R["men-files"] = () => {
    const S = st("men-files", { tab: "center", seen: {} });
    const items = [
      { k: 0, t: "تعميم: خطة الفصل الثاني", from: "الإدارة", d: "أمس", ic: "megaphone" },
      { k: 1, t: "دليل المربي للوحدات 7 إلى 9", from: "مشرف البرنامج", d: "قبل 3 أيام", ic: "book", unit: "مرتبط بالوحدة السابعة" },
      { k: 2, t: "كتاب: مفاتيح التربية للمربين", from: "الإدارة", d: "الشهر الماضي", ic: "book", seen: 1 },
    ];
    const center = C("center-list", "الملفات الواصلة من الإدارة والمشرف", items.map((x) => { const seen = x.seen || S.seen[x.k]; return `<div class="m-card"><div class="m-row">${svg(x.ic, 18)}<div class="grow"><b>${x.t}</b><small>من ${x.from}، ${x.d}${x.unit ? "، " + x.unit : ""}</small></div>${seen ? pill("اطّلعت", "ok") : pill("جديد", "info")}</div>${seen ? "" : `<div class="m-row2"><button class="m-btn ghost sm">${svg("download", 14)} فتح</button>${x.k === 0 ? C("confirm", "تأكيد الاطّلاع", `<button class="m-btn sm" ${A("seen", x.k)}>${svg("check", 14)} اطّلعت</button>`) : `<button class="m-btn sm" ${A("seen", x.k)}>${svg("check", 14)} اطّلعت</button>`}</div>`}</div>`; }).join(""));
    const lib = C("cats", "تصنيفات المكتبة", `<div class="m-chips">${["الكل", "كتب", "صوتيات", "عروض", "أنشطة"].map((c, i) => `<span class="m-chip ${i === 0 ? "on" : ""}">${c}</span>`).join("")}</div>`) +
      C("lib-list", "مواد المكتبة", [["book", "رياض الصالحين، تحقيق مختصر", "كتاب"], ["chat", "سلسلة: كيف تدير حلقتك؟", "صوتي، 6 حلقات"], ["grid", "بنك الأنشطة الجماعية", "عروض وأنشطة"]].map(([i, t, d]) => `<div class="m-li">${svg(i, 18)}<div class="grow"><b>${t}</b><small>${d}</small></div>${svg("download", 16)}</div>`).join(""));
    return `${head("الملفات والمكتبة")}<div class="m-body">${C("files-tabs", "تبويبا الملفات والمكتبة", tabs([["center", "من الإدارة", items.filter((x) => !x.seen && !S.seen[x.k]).length || ""], ["lib", "المكتبة"]], S.tab))}${S.tab === "center" ? center : lib}</div>`;
  };

  R["sup-dash"] = () => {
    const H = [["حلقة 1", "أ. معاذ", "مرفوع", 91, 7, 1], ["حلقة 2", "أ. ياسر", "بانتظار مراجعتك", 84, 7, 1], ["حلقة 3", "أ. سامر", "مرفوع", 86, 7, 1], ["حلقة 4", "أ. يوسف", "متأخر يومين", 72, 5, 0], ["حلقة 5", "أ. حمزة", "مرفوع", 88, 8, 1]];
    return `${head("برنامج التأسيس التربوي", "أ. يوسف، مشرف البرنامج")}<div class="m-body">
      ${C("kpis", "مؤشرات البرنامج", `<div class="m-stats four"><div><b>84%</b><small>الحضور</small></div><div class="warn"><b>1</b><small>كشف متأخر</small></div><div class="gold"><b>3</b><small>تحاضير بانتظارك</small></div><div class="warn"><b>5</b><small>بحاجة متابعة</small></div></div>`)}
      ${C("pending", "بانتظار مراجعتك", `<div class="m-banner gold">${svg("clipboard", 16)} كشف حلقة 2 وثلاثة تحاضير تنتظر مراجعتك</div>`)}
      ${C("halaqat", "بطاقات الحلقات", H.map(([n, m, s, a, u, p]) => `<div class="m-card"><div class="m-row"><b class="grow">${n}، ${m}</b>${pill(s, s === "مرفوع" ? "ok" : s.startsWith("بانتظار") ? "gold" : "bad")}</div><div class="m-kv"><span>الحضور <b>${a}%</b></span><span>المنهج <b>الوحدة ${u}</b> ${u < 7 ? `<i class="tw">متأخرة</i>` : ""}</span><span>التحضير ${p ? svg("check", 14) : `<i class="tw">لم يحضّر</i>`}</span></div></div>`).join(""))}
    </div>`;
  };

  R["sup-prep"] = () => {
    const S = st("sup-prep", {});
    const M = [["أ. معاذ", "aaap"], ["أ. ياسر", "aara"], ["أ. سامر", "aaap"], ["أ. يوسف", "axxp"], ["أ. حمزة", "aaaa"]];
    const cell = { a: ["✓", "ok", "معتمد"], p: ["●", "gold", "بانتظار"], r: ["↺", "warn", "أُعيد"], x: ["✕", "bad", "لم يحضّر"] };
    return `${head("متابعة التحضير", "برنامج التأسيس التربوي")}<div class="m-body">
      ${C("rate", "نسبة الالتزام", `<div class="m-card soft m-row"><div class="m-ring" style="--p:78"><b>78%</b></div><div class="grow"><b>التزام المربين بالتحضير هذا الشهر</b><small>16 تحضيرًا من 20، و3 بانتظار مراجعتك</small></div></div>`)}
      ${C("matrix", "جدول التحضير لكل مربٍّ وأسبوع", `<table class="m-tbl"><tr><th></th><th>أ4</th><th>أ5</th><th>أ6</th><th>أ7</th></tr>${M.map(([n, s]) => `<tr><td>${n}</td>${[...s].map((c) => `<td><span class="m-cell ${cell[c][1]}" title="${cell[c][2]}">${cell[c][0]}</span></td>`).join("")}</tr>`).join("")}</table><p class="m-legend">✓ معتمد ● بانتظار ↺ أُعيد ✕ لم يحضّر</p>`, "m-card")}
      ${C("review", "مراجعة تحضير واعتماده", S.done ? `<div class="m-banner ok">${svg("check", 16)} ${S.done === "a" ? "اعتُمد تحضير أ. معاذ، ووصله تنبيه" : "أُعيد التحضير إلى أ. معاذ مع ملاحظتك"}</div>` : `<div class="m-card"><div class="m-row"><b class="grow">أ. معاذ، الوحدة السابعة</b>${pill("بانتظارك", "gold")}</div><p class="m-sub">الهدف: أن يعرف الطالب ثلاثة من آداب طلب العلم…</p><div class="m-chips"><span class="m-file">${svg("file", 14)} تحضير-حلقة1.pdf</span></div><div class="m-row2"><button class="m-btn ghost" ${A("rev", "r")}>إعادة بملاحظة</button><button class="m-btn" ${A("rev", "a")}>اعتماد</button></div></div>`)}
    </div>`;
  };

  R["sup-curr"] = () => {
    const H = [["حلقة 1", 7], ["حلقة 2", 7], ["حلقة 3", 7], ["حلقة 4", 5], ["حلقة 5", 8]];
    const U = ["الإخلاص", "الصلاة", "بر الوالدين", "الصحبة الصالحة", "الصدق", "حفظ اللسان", "آداب طالب العلم", "الشكر", "الصبر", "الأمانة", "التعاون", "مراجعة وتقييم"];
    return `${head("سير المنهج", "التأسيس التربوي، الفصل الأول")}<div class="m-body">
      ${C("plan", "خطة البرنامج", `<div class="m-card soft"><b>12 وحدة على 12 أسبوعًا</b><small class="m-sub"> نحن في الأسبوع السابع</small></div>`)}
      ${C("progress", "موقع كل حلقة من الخطة", `<div class="m-card">${H.map(([n, u]) => `<div class="m-track"><span>${n}</span><span class="m-rail"><i style="width:${u / 12 * 100}%" class="${u < 7 ? "late" : u > 7 ? "ahead" : ""}"></i><em style="right:${7 / 12 * 100}%"></em></span><small class="${u < 7 ? "tw" : ""}">${u < 7 ? "متأخرة " + (7 - u) : u > 7 ? "متقدمة" : "في الموعد"}</small></div>`).join("")}<p class="m-legend">الخط الذهبي: موقع الخطة هذا الأسبوع</p></div>`)}
      ${C("alert", "تنبيه التأخر", `<div class="m-banner warn">${svg("bell", 16)} حلقة 4 متأخرة وحدتين عن الخطة <button class="m-link">راسل المربي</button></div>`)}
      ${C("units", "وحدات الخطة", `<ol class="m-units">${U.map((u, i) => `<li class="${i < 6 ? "done" : i === 6 ? "cur" : ""}"><span>${i + 1}</span>${u}${i === 6 ? pill("هذا الأسبوع", "gold") : ""}</li>`).join("")}</ol>`, "m-card")}
    </div>`;
  };

  R["sup-eval"] = () => {
    const S = st("sup-eval", { m: 0, v: { 0: "متميّز", 1: "جيد", 2: "متميّز" } });
    const crit = ["الانضباط في المواعيد ورفع الكشف", "إدارة الحلقة وأجواؤها", "المتابعة الفردية للطلاب والغائبين", "التواصل مع المشرف", "القدوة والسمت"];
    return `${head("تقييم المربين", "كانون الأول")}<div class="m-body">
      ${C("mentors", "اختيار المربي", `<div class="m-chips">${["أ. سامر", "أ. معاذ", "أ. ياسر", "أ. حمزة"].map((n, i) => `<button class="m-chip ${S.m === i ? "on" : ""}" ${A("men", i)}>${n}${i === 3 ? " ✓" : ""}</button>`).join("")}</div>`)}
      ${C("helpers", "أرقام مساعدة من المنظومة", `<div class="m-card soft"><small class="m-sub">أرقام تُعين على الحكم، والتقييم قرارك</small><div class="m-kv"><span>رفع الكشف في موعده <b>9 من 10</b></span><span>التحضير <b>8 من 10</b></span><span>حضور حلقته <b>86%</b></span><span>سير المنهج <b>في الموعد</b></span></div></div>`)}
      ${C("criteria", "معايير التقييم", crit.map((c, i) => `<div class="m-crit"><span>${c}</span><div class="m-seg sm">${["متميّز", "جيد", "يحتاج دعمًا"].map((x) => `<button class="${S.v[i] === x ? "on" : ""}" ${A("crit", i + ":" + x)}>${x}</button>`).join("")}</div></div>`).join(""), "m-card")}
      ${C("note", "ملاحظة المشرف", `<div class="m-field tall">متابعته للغائبين ممتازة. نحتاج أن نعمل معًا على تنويع الأنشطة.</div>`)}
      ${C("approve", "اعتماد التقييم واطّلاع المربي", `<button class="m-btn wide">اعتماد التقييم</button><p class="m-sub">${svg("eye", 13)} يطّلع عليه المربي بعد اعتماده</p>`)}
    </div>`;
  };

  R["sup-students"] = () => {
    const S = st("sup-students", { f: "flag" });
    if (S.stu != null) return studentCard(STU[S.stu], S, "closeStu");
    const list = S.f === "flag" ? [2, 4] : S.f === "top" ? [5, 1] : [0, 1, 2, 3, 4, 5];
    return `${head("متابعة الطلاب", "التأسيس التربوي، 52 طالبًا")}<div class="m-body">
      ${C("filters", "تصفية الطلاب", `<div class="m-chips">${[["flag", "بحاجة متابعة (5)"], ["top", "متميزون"], ["all", "الكل"]].map(([k, t]) => `<button class="m-chip ${S.f === k ? "on" : ""}" ${A("f", k)}>${t}</button>`).join("")}</div>`)}
      ${C("flag-list", "قائمة الطلاب مع السبب", list.map((i) => { const s = STU[i]; return `<button class="m-li" ${A("openStu", i)}>${av(s.n)}<div class="grow"><b>${s.n}</b><small>حلقة ${(i % 5) + 1}، ${s.flag ? `<span class="tw">${s.flag}</span>` : `الحضور ${rate(s)}%`}</small></div>${svg("back", 16)}</button>`; }).join(""))}
      ${S.f === "flag" ? C("action", "متابعة ما تم مع الطالب", `<div class="m-card"><b>يوسف ماهر</b><p class="m-sub">هل تواصل المربي مع ولي الأمر؟</p><div class="m-row2"><button class="m-btn ghost sm">لم يتم بعد</button><button class="m-btn sm">تم التواصل</button></div></div>`) : ""}
    </div>`;
  };

  R["dir-dash"] = () => `${head("لوحة المؤسسة", "الأسبوع السابع من الفصل الأول")}<div class="m-body">
      ${C("kpis", "مؤشرات المؤسسة", `<div class="m-stats four"><div><b>164</b><small>طالبًا</small></div><div><b>15</b><small>حلقة</small></div><div><b>83%</b><small>الحضور</small></div><div><b>13/15</b><small>كشوف الأسبوع</small></div></div>`)}
      ${C("programs", "مقارنة البرامج", `<div class="m-card"><table class="m-tbl wide"><tr><th>البرنامج</th><th>الحضور</th><th>المنهج</th><th>التحضير</th></tr>${[["البناء التربوي", 81, "في الموعد", 85], ["التأسيس التربوي", 84, "حلقة متأخرة", 78], ["حامل القرآن", 86, "في الموعد", 92]].map(([n, a, c, p]) => `<tr><td><b>${n}</b></td><td>${a}%</td><td class="${c.includes("متأخرة") ? "tw" : ""}">${c}</td><td>${p}%</td></tr>`).join("")}</table></div>`)}
      ${C("attention", "ما يحتاج انتباهك", `<ul class="m-attn"><li class="warn">5 طلاب بحاجة متابعة في التأسيس</li><li class="gold">تقييمات المربين لهذا الشهر: 9 من 14</li><li class="info">تقرير منتصف الفصل: سلّمه مشرفان من ثلاثة</li></ul>`, "m-card")}
      ${C("upcoming", "الأنشطة القادمة", `<div class="m-li">${svg("cal", 18)}<div class="grow"><b>المخيم الشتوي</b><small>2 إلى 4 كانون الثاني، 96 مسجّلًا</small></div></div>`)}
    </div>`;

  R["dir-reports"] = () => {
    const S = st("dir-reports", { r: "att" });
    const REP = { att: ["الحضور والدرجات", [78, 82, 80, 85, 83]], prep: ["تحضير الدروس", [70, 74, 81, 78, 85]], curr: ["سير المنهج", [100, 100, 92, 87, 93]] };
    const [name, vals] = REP[S.r];
    return `${head("التقارير")}<div class="m-body">
      ${C("catalog", "قائمة التقارير", `<div class="m-chips">${[["att", "الحضور والدرجات"], ["prep", "تحضير الدروس"], ["curr", "سير المنهج"]].map(([k, t]) => `<button class="m-chip ${S.r === k ? "on" : ""}" ${A("r", k)}>${t}</button>`).join("")}<span class="m-chip">تقييم المربين</span><span class="m-chip">الطلاب بحاجة متابعة</span><span class="m-chip">التميّز والسلوك</span></div>`)}
      ${C("filters", "نطاق التقرير", `<div class="m-row2"><div class="m-field">${svg("layers", 14)} كل البرامج</div><div class="m-field">${svg("cal", 14)} آخر 5 أسابيع</div></div>`)}
      ${C("chart", "الرسم البياني", `<div class="m-card"><b>${name}</b><div class="m-chart">${vals.map((v, i) => `<div><i style="height:${v}%"></i><small>أ${i + 3}</small><b>${v}%</b></div>`).join("")}</div></div>`)}
      ${C("export", "التصدير والطباعة", `<div class="m-row2"><button class="m-btn ghost">${svg("download", 14)} Excel</button><button class="m-btn">${svg("download", 14)} PDF بنموذج المؤسسة</button></div>`)}
    </div>`;
  };

  R["dir-users"] = () => `${head("المستخدمون والصلاحيات", "28 مستخدمًا")}<div class="m-body">
      ${C("invite", "إضافة مستخدم", `<button class="m-btn wide">${svg("plus", 15)} دعوة مستخدم بحساب المؤسسة</button>`)}
      ${C("users", "قائمة المستخدمين وأدوارهم", [["أ. يوسف", ["مشرف التأسيس", "مربي حلقة 4"], "اليوم"], ["أ. سامر", ["مربي حلقة 3"], "أمس"], ["أ. ماجد", ["المدير المالي"], "قبل 3 أيام"], ["أ. حسان", ["مسؤول النشاطات"], "اليوم"]].map(([n, r, l]) => `<div class="m-li">${av(n)}<div class="grow"><b>${n}</b><span class="m-chips tight">${r.map((x) => pill(x)).join("")}</span></div><small>${l}</small></div>`).join(""))}
      ${C("matrix", "ماذا يرى كل دور", `<div class="m-card"><table class="m-tbl wide"><tr><th></th><th>المربي</th><th>المشرف</th><th>المالي</th></tr>${[["طلاب حلقته", 1, 1, 0], ["طلاب البرنامج", 0, 1, 0], ["الملاحظات الحساسة", 1, 1, 0], ["المصروفات", 0, 0, 1], ["تقييم المربين", "ذاته", 1, 0]].map(([n, ...v]) => `<tr><td>${n}</td>${v.map((x) => `<td>${x === 1 ? svg("check", 15) : x === 0 ? `<span class="m-sub">—</span>` : `<small>${x}</small>`}</td>`).join("")}</tr>`).join("")}</table></div>`)}
      ${C("exceptions", "استثناءات فردية", `<div class="m-card soft"><b>استثناء:</b> أ. حسان يرى مصروفات النشاطات فقط</div>`)}
    </div>`;

  R["dir-decisions"] = () => {
    const S = st("dir-decisions", { tab: "q", ok: {} });
    const Q = [["نقل طالب من حلقة 2 إلى حلقة 5", "طلب أ. يوسف", "users"], ["خطة منهج الفصل الثاني لحامل القرآن", "رفعها أ. إبراهيم", "route"], ["مصروف فوق السقف: 1,800 لتجهيز المخيم", "رفعه أ. ماجد", "wallet"]];
    const body = S.tab === "q"
      ? C("queue", "ما ينتظر اعتمادك", Q.map(([t, d, i], k) => `<div class="m-card"><div class="m-row">${svg(i, 18)}<div class="grow"><b>${t}</b><small>${d}</small></div>${S.ok[k] ? pill("اعتُمد", "ok") : ""}</div>${S.ok[k] ? "" : `<div class="m-row2"><button class="m-btn ghost sm">استيضاح</button><button class="m-btn sm" ${A("ok", k)}>اعتماد</button></div>`}</div>`).join(""))
      : C("rules", "قواعد الحساب والمتابعة", `<div class="m-card">${[["الغياب بعذر", "لا يُحسب في نسبة الحضور"], ["بحاجة متابعة", "غياب لقاءين متتاليين، أو حضور أقل من النصف في آخر 4"], ["تعديل الكشف", "خلال 48 ساعة من رفعه"], ["تقييم المربين", "شهري، ويطّلع المربي بعد الاعتماد"], ["الملاحظات الحساسة", "للكاتب والمشرف والمدير فقط"]].map(([k, v]) => `<div class="m-rule"><b>${k}</b><span>${v}</span>${svg("pen", 14)}</div>`).join("")}</div>`) + C("audit", "سجل التعديلات", `<div class="m-card soft"><small>آخر تعديل: أ. عبد الله غيّر مهلة تعديل الكشف من 24 إلى 48 ساعة، 2 كانون الأول</small></div>`);
    return `${head("القرارات والقواعد")}<div class="m-body">${tabs([["q", "بانتظار قرارك", Q.length - Object.keys(S.ok).length || ""], ["rules", "القواعد العامة"]], S.tab)}${body}</div>`;
  };

  R["dir-finance"] = () => `${head("نظرة مالية", "كانون الأول")}<div class="m-body">
      ${C("total", "إجمالي الشهر", `<div class="m-card soft m-row"><div class="grow"><small class="m-sub">مصروفات الشهر</small><p class="m-big">6,420</p></div><div>${pill("72% من المخطط", "gold")}</div></div>`)}
      ${C("by-program", "المصروف بحسب البرنامج", `<div class="m-card">${[["البناء التربوي", 1650, 26], ["التأسيس التربوي", 1920, 30], ["حامل القرآن", 1240, 19], ["الأنشطة المركزية", 1610, 25]].map(([n, v, p]) => `<div class="m-track"><span>${n}</span><span class="m-rail"><i style="width:${p * 3}%"></i></span><small>${v.toLocaleString("en")}</small></div>`).join("")}</div>`)}
      ${C("pending", "بانتظار الاعتماد", `<div class="m-banner gold">${svg("clock", 16)} 4 مصروفات بانتظار الاعتماد، واحد منها فوق السقف</div>`)}
      ${C("recent", "آخر المصروفات", [["جوائز مسابقة الحفظ", "التأسيس", 420], ["طباعة دليل المربي", "الإدارة", 310], ["مواصلات رحلة", "البناء", 600]].map(([t, p, v]) => `<div class="m-li">${svg("file", 18)}<div class="grow"><b>${t}</b><small>${p}</small></div><b>${v}</b></div>`).join(""))}
    </div>`;

  R["fin-expense"] = () => {
    const S = st("fin-expense", { cat: "جوائز" });
    return `${head("تسجيل مصروف")}<div class="m-body">
      ${C("amount", "المبلغ", `<div class="m-amount"><small>المبلغ</small><b>420</b></div>`)}
      ${C("category", "البند", `<label class="m-lbl">البند</label><div class="m-chips">${["ضيافة", "مطبوعات", "مواصلات", "جوائز", "أدوات", "أخرى"].map((c) => `<button class="m-chip ${S.cat === c ? "on" : ""}" ${A("cat", c)}>${c}</button>`).join("")}</div>`, "m-card")}
      ${C("link", "البرنامج أو النشاط", `<label class="m-lbl">يُحمَّل على</label><div class="m-field">${svg("layers", 14)} التأسيس التربوي، مسابقة الحفظ</div>`, "m-card")}
      ${C("desc", "الوصف والتاريخ", `<div class="m-row2"><div><label class="m-lbl">التاريخ</label><div class="m-field">12 كانون الأول</div></div><div><label class="m-lbl">الدافع</label><div class="m-field">أ. يوسف</div></div></div><label class="m-lbl">الوصف</label><div class="m-field">جوائز الفائزين الخمسة في مسابقة الحفظ</div>`, "m-card")}
      ${C("receipt", "صورة الفاتورة", `<div class="m-receipt">${svg("camera", 22)}<div><b>فاتورة-المكتبة.jpg</b><small>صُوّرت من الجوال</small></div>${pill("مرفقة", "ok")}</div>`)}
      ${C("send", "إرسال للاعتماد", `<button class="m-btn wide">إرسال للاعتماد</button>`)}
    </div>`;
  };

  R["fin-approvals"] = () => {
    const S = st("fin-approvals", { d: {} });
    const L = [["جوائز مسابقة الحفظ", "أ. يوسف، التأسيس", 420], ["حجز قاعة المخيم", "أ. حسان، النشاطات", 1800, 1], ["طباعة دليل المربي", "أ. عبد الله، الإدارة", 310]];
    return `${head("الاعتمادات", "3 بانتظارك")}<div class="m-body">
      ${C("list", "المصروفات بانتظار الاعتماد", L.map(([t, w, v, over], k) => `<div class="m-card"><div class="m-row"><div class="grow"><b>${t}</b><small>${w}</small></div><b class="m-num">${v.toLocaleString("en")}</b></div>${over ? `<p class="m-sub tw">فوق السقف، ويحتاج اعتماد المدير العام بعدك</p>` : ""}<div class="m-row"><span class="m-file">${svg("camera", 14)} الفاتورة</span><span class="grow"></span>${S.d[k] ? pill(S.d[k], S.d[k] === "معتمد" ? "ok" : "bad") : `<button class="m-btn ghost sm" ${A("d", k + ":مرفوض")}>رفض</button><button class="m-btn sm" ${A("d", k + ":معتمد")}>اعتماد</button>`}</div></div>`).join(""))}
      ${C("ask", "طلب استيضاح", `<button class="m-link">${svg("chat", 14)} طلب استيضاح من الدافع</button>`)}
    </div>`;
  };

  R["fin-reports"] = () => `${head("التقارير المالية")}<div class="m-body">
      ${C("period", "الفترة", `<div class="m-seg"><button class="on">هذا الشهر</button><button>الفصل</button><button>السنة</button></div>`)}
      ${C("donut", "التوزيع بحسب البند", `<div class="m-card m-row"><div class="m-donut"></div><ul class="m-leg2"><li><i style="background:#1d5c55"></i>جوائز 32%</li><li><i style="background:#b08a3e"></i>مواصلات 24%</li><li><i style="background:#4f9a8f"></i>ضيافة 18%</li><li><i style="background:#e2c78f"></i>مطبوعات 14%</li><li><i style="background:#bfd9d2"></i>أخرى 12%</li></ul></div>`)}
      ${C("table", "جدول البرامج", `<div class="m-card"><table class="m-tbl wide"><tr><th>البرنامج</th><th>المصروف</th><th>المخطط</th></tr><tr><td>البناء</td><td>1,650</td><td>2,200</td></tr><tr><td>التأسيس</td><td>1,920</td><td>2,400</td></tr><tr><td>حامل القرآن</td><td>1,240</td><td>1,800</td></tr><tr><td>النشاطات</td><td>1,610</td><td>2,500</td></tr></table></div>`)}
      ${C("export", "التصدير", `<div class="m-row2"><button class="m-btn ghost">${svg("download", 14)} Excel</button><button class="m-btn">${svg("download", 14)} PDF</button></div>`)}
    </div>`;

  R["fin-future"] = () => `${head("المالية: الآن ولاحقًا")}<div class="m-body">
      ${C("now", "ما نبدأ به", `<div class="m-card"><b>نبدأ بـ</b><ul class="m-ul ok">${["تسجيل المصروفات", "صور الفواتير والمرفقات", "الاعتمادات", "التقارير الأساسية"].map((x) => `<li>${svg("check", 14)} ${x}</li>`).join("")}</ul></div>`)}
      ${["الميزانيات لكل برنامج ونشاط", "الإيرادات والتبرعات", "العُهد والسُّلف", "التسويات البنكية", "الربط مع برنامج محاسبي"].map((x, i) => C("later-" + i, x, `<div class="m-li">${svg("clock", 18)}<div class="grow"><b>${x}</b><small>لاحقًا</small></div></div>`)).join("")}
    </div>`;

  R["crs-activities"] = () => `${head("الأنشطة المركزية", "الفصل الأول")}<div class="m-body">
      ${C("strip", "شريط الأشهر", `<div class="m-seg"><button>تشرين الثاني</button><button class="on">كانون الأول</button><button>كانون الثاني</button></div>`)}
      ${C("list", "قائمة الأنشطة", [["المخيم الشتوي", "2 إلى 4 كانون الثاني", "كل البرامج", "96 مسجّلًا", "قيد التحضير", "gold"], ["مسابقة القرآن السنوية", "18 كانون الأول", "التأسيس، وحامل القرآن", "41 متسابقًا", "مفتوح للتسجيل", "info"], ["لقاء المربين الشهري", "10 كانون الأول", "المربون", "13 من 15 حضروا", "انتهى", "ok"]].map(([t, d, p, n, s, tone]) => `<div class="m-card"><div class="m-row"><b class="grow">${t}</b>${pill(s, tone)}</div><small class="m-sub">${svg("cal", 13)} ${d}، ${p}</small><small class="m-sub">${svg("users", 13)} ${n}</small></div>`).join(""))}
      ${C("new", "إضافة نشاط", `<button class="m-btn wide">${svg("plus", 15)} نشاط جديد</button>`)}
    </div>`;

  R["crs-detail"] = () => {
    const S = st("crs-detail", { tab: "plan" });
    const body = {
      plan: C("plan", "مراحل الخطة ومسؤولوها", `<ol class="m-plan">${[["حجز المكان", "أ. حمزة", 1], ["تسجيل المشاركين من البرامج", "مشرفو البرامج", 0], ["تجهيز الفقرات والمسابقات", "أ. بلال وفريقه", 0], ["المواصلات والإعاشة", "أ. حسان", 0], ["التوثيق والتقرير الختامي", "أ. أنس", 0]].map(([t, w, d]) => `<li class="${d ? "done" : ""}"><b>${t}</b><small>${w}</small></li>`).join("")}</ol>`, "m-card"),
      ppl: C("participants", "المشاركون", `<div class="m-card">${[["البناء التربوي", 30], ["التأسيس التربوي", 38], ["حامل القرآن", 28]].map(([p, n]) => `<div class="m-track"><span>${p}</span><span class="m-rail"><i style="width:${n * 2.4}%"></i></span><small>${n}</small></div>`).join("")}</div>`),
      bud: C("budget", "ميزانية النشاط", `<div class="m-card"><p class="m-big">2,900 <small>من 4,500</small></p>${bar(64)}<p class="m-sub">المصروفات تُسجَّل وتُعتمد من المدير المالي</p></div>`),
    }[S.tab];
    return `${head("المخيم الشتوي", "2 إلى 4 كانون الثاني")}<div class="m-body">
      ${C("summary", "ملخص النشاط", `<div class="m-stats"><div><b>96</b><small>مسجّلًا</small></div><div><b>3</b><small>أيام</small></div><div><b>1/5</b><small>مراحل أُنجزت</small></div></div>`)}
      ${tabs([["plan", "الخطة"], ["ppl", "المشاركون"], ["bud", "الميزانية"]], S.tab)}${body}
    </div>`;
  };

  R["crs-files"] = () => {
    const S = st("crs-files", { sent: 0 });
    return `${head("توزيع الملفات")}<div class="m-body">
      ${C("file", "الملف المرسل", `<div class="m-receipt">${svg("file", 22)}<div><b>دليل-المخيم-الشتوي.pdf</b><small>1.2 م.ب</small></div></div>`)}
      ${C("to", "اختيار المستلمين", `<div class="m-card"><label class="m-lbl">البرامج</label><div class="m-chips"><span class="m-chip on">البناء</span><span class="m-chip on">التأسيس</span><span class="m-chip on">حامل القرآن</span></div><label class="m-lbl">الأدوار</label><div class="m-chips"><span class="m-chip on">المشرفون</span><span class="m-chip on">المربون</span></div></div>`)}
      ${C("confirm", "طلب تأكيد الاطّلاع", `<div class="m-notify">${svg("eye", 16)}<span class="grow">اطلب تأكيد الاطّلاع</span><span class="m-switch on"></span></div>`)}
      ${S.sent ? C("stats", "من اطّلع ومن لم يطّلع", `<div class="m-card"><div class="m-row"><b class="grow">اطّلع 11 من 18</b>${bar(61)}</div><p class="m-sub">لم يطّلع: أ. معاذ، أ. ياسر، و5 آخرون</p><button class="m-btn ghost sm">${svg("bell", 14)} تذكير من لم يطّلع</button></div>`) : C("send", "إرسال الملف", `<button class="m-btn wide" ${A("send")}>إرسال إلى 18 شخصًا</button>`)}
    </div>`;
  };

  R["crs-track"] = () => `${head("متابعة التنفيذ", "المخيم الشتوي")}<div class="m-body">
      ${C("overall", "نسبة التنفيذ العامة", `<div class="m-card soft m-row"><div class="m-ring" style="--p:62"><b>62%</b></div><div class="grow"><b>تسجيل المشاركين</b><small>10 حلقات من 15 أرسلت أسماءها</small></div></div>`)}
      ${C("by-halaqa", "التنفيذ لكل برنامج وحلقة", `<div class="m-card">${[["البناء التربوي", "3 من 5"], ["التأسيس التربوي", "5 من 5"], ["حامل القرآن", "2 من 5"]].map(([p, v]) => `<div class="m-track"><span>${p}</span><span class="m-rail"><i style="width:${(+v[0]) / 5 * 100}%" class="${v[0] === "5" ? "ahead" : ""}"></i></span><small>${v}</small></div>`).join("")}</div>`)}
      ${C("missing", "من لم ينفّذ بعد", `<div class="m-li">${svg("clock", 18)}<div class="grow"><b>حامل القرآن: 3 حلقات</b><small>أ. إبراهيم مسؤول المتابعة</small></div><button class="m-btn ghost sm">تذكير</button></div>`)}
      ${C("docs", "التوثيق بعد النشاط", `<div class="m-card soft"><small>بعد النشاط: الصور، والتقرير الختامي، وتقييم المشاركين</small></div>`)}
    </div>`;

  R.work = (ctx) => work(ctx.role);

  /* ---------- التفاعل ---------- */
  function act(id, a, v) {
    const S = st(id, {});
    const [x, y, z] = String(v).split(":");
    switch (a) {
      case "tab": S.tab = v; break;
      case "openStu": S.stu = +v; S.tab = "over"; break;
      case "closeStu": S.stu = null; break;
      case "att": S.att[x] = +y; if (+y === 1 && !S.sc[x]) S.sc[x] = [8, 8, 8]; break;
      case "sc": { const r = S.sc[x] || [0, 0, 0]; r[y] = Math.max(0, Math.min(10, r[y] + +z)); S.sc[x] = r; break; }
      case "ak": S.ak[x] = y; break;
      case "seen": S.seen[v] = 1; break;
      case "rev": S.done = v; break;
      case "men": S.m = +v; break;
      case "crit": S.v[x] = y; break;
      case "f": S.f = v; break;
      case "r": S.r = v; break;
      case "ok": S.ok[v] = 1; break;
      case "cat": S.cat = v; break;
      case "d": S.d[x] = y; break;
      case "send": S.sent = 1; break;
      case "openTask": S.open = +v; break;
      case "closeTask": S.open = null; break;
      case "compose": S.compose = 1; break;
      case "closeCompose": S.compose = 0; break;
      case "team": S.team = v === "1"; break;
      case "openChat": S.chat = +v; break;
      case "closeChat": S.chat = null; break;
      default: return false;
    }
    return true;
  }

  // يجمع العناصر القابلة للتعليق في الشاشة (حتى المخفية في تبويبات أخرى لا تُعدّ)
  return {
    render: (id, ctx) => (R[id] ? R[id](ctx || {}) : `<div class="m-body"><p>—</p></div>`),
    act,
    reset: () => { ms = {}; },
  };
})();
