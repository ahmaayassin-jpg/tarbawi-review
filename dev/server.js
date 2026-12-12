// خادم محلي للتجربة: يقدّم الملفات ويحاكي واجهة Apps Script على /api.
// التشغيل: node dev/server.js  ثم افتح http://localhost:8787
const http = require("http"), fs = require("fs"), path = require("path"), url = require("url");
const ROOT = path.join(__dirname, ".."), DB = path.join(__dirname, "db.json"), PORT = +process.env.PORT || 8787;
const ADMIN_KEY = process.env.ADMIN_KEY || "dev";
const load = () => { try { return JSON.parse(fs.readFileSync(DB, "utf8")); } catch (e) { return { responses: {}, triage: {} }; } };
const store = (d) => fs.writeFileSync(DB, JSON.stringify(d, null, 1));
const norm = (s) => String(s || "").trim().replace(/\s+/g, " ").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/^(ا\.|أ\.|الاستاذ|الأستاذ|الشيخ|د\.)\s*/, "");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };

http.createServer((req, res) => {
  const u = url.parse(req.url, true);
  const json = (o) => { res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*" }); res.end(JSON.stringify(o)); };
  if (u.pathname === "/api") {
    const db = load();
    if (req.method === "GET") {
      const p = u.query;
      if (p.action === "load") return json({ ok: true, data: db.responses[p.id] || null });
      if (p.action === "find") return json({ ok: true, items: Object.values(db.responses).filter((d) => norm(d.name) === p.name).map((d) => ({ id: d.id, updatedAt: d.updatedAt, status: d.status })) });
      if (p.action === "all") return p.key === ADMIN_KEY ? json({ ok: true, responses: Object.values(db.responses), triage: db.triage }) : json({ ok: false, error: "unauthorized" });
      return json({ ok: true });
    }
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const b = JSON.parse(body);
        if (b.action === "save") { if (!/^[a-zA-Z0-9]{8,40}$/.test(b.data?.id || "")) return json({ ok: false, error: "bad id" }); db.responses[b.data.id] = b.data; store(db); return json({ ok: true }); }
        if (b.action === "triage") { if (b.key !== ADMIN_KEY) return json({ ok: false, error: "unauthorized" }); db.triage[b.cid] = { status: b.status, note: b.note }; store(db); return json({ ok: true }); }
        json({ ok: false, error: "unknown" });
      } catch (e) { json({ ok: false, error: String(e) }); }
    });
    return;
  }
  let f = path.normalize(path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname)));
  if (!f.startsWith(ROOT) || f.includes(`${path.sep}dev${path.sep}`)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(data);
  });
}).listen(PORT, () => console.log("http://localhost:" + PORT + "  (admin key: " + ADMIN_KEY + ")"));
