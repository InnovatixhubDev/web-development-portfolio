"use strict";
/* Runs the same business rules as the browser (data.js, core.js, pages.js, ai.js) on the server,
   so roles, imports, agents and automations have one definition. */
const vm = require("vm"), fs = require("fs"), path = require("path");
const PUB = path.join(__dirname, "..", "public");
const box = { console, setTimeout, clearTimeout, URL, ResizeObserver: class { observe() { } unobserve() { } }, navigator: {}, document: { querySelector: () => null, querySelectorAll: () => [] } };
box.window = box; const ctx = vm.createContext(box);
for (const f of ["data.js", "core.js", "pages.js", "ai.js"]) vm.runInContext(fs.readFileSync(path.join(PUB, f), "utf8"), ctx, { filename: f });
vm.runInContext(`
var sorted = v => v && typeof v == "object" ? Object.entries(v).sort() : v; var OUT = []; window.SELF = true;
toast = () => { }; save = (m, id, d) => { const doc = { m, id, d: d && JSON.parse(JSON.stringify(d)) }; over.set(key(m, id), doc); cache = {}; OUT.push(doc); };
var api = {
  ROLES, EVERY, key, IMP,
  load(recs, role, name) { OUT = []; over.clear(); cache = {}; for (const r of recs) over.set(r.key, { m: r.m, id: r.id, d: r.d }); window.BOOT = { role, name }; const c = over.get("state__cfg"); if (c?.d) c.d = { ...c.d, role, name }; cache = {}; },
  out: () => { const last = new Map(); for (const o of OUT) last.set(key(o.m, o.id), o); return [...last.values()]; },
  demo: () => cfg().demo, all: m => all(m),
  automations() { for (const a of all("autos")) if (a.status == "On" && !a._demo) { const n = OUT.length; runAuto(a); const r = OUT.at(-1); if (OUT.length > n && r.m == "runs" && !r.d.made) OUT.pop(); } },
  agents() { runAgent("mgr", 1); }, notices: () => notices(),
  guess: guessCols,
  parseCsv, ago, stamp, putCam: c => put("cameras", c),
  sync(mod, rows, M, o, label) {
    const { list, bad } = buildImport(mod, rows, M, o, branchFinder(false)); if (!list.length) return { n: 0, bad }; mergeEdits(mod, list);
    const by = {}; if (mod == "sales") for (const r of list) (by[r.date.slice(0, 7)] ||= []).push(r); else list.forEach((r, i) => (by[pad(Math.floor(i / 200))] ||= []).push(r));
    for (const k in by) { const id = "rtpos-" + mod + "-" + k, old = mod == "sales" ? get("imports", id)?.rows || [] : [], m = new Map(old.map(r => [r.id, r])); by[k].forEach(r => m.set(r.id, r)); const next = [...m.values()], was = get("imports", id); if (!was || was.rows.length != next.length || next.some(r => { const o = was.rows.find(y => y.id == r.id); return !o || Object.keys(r).some(q => JSON.stringify(sorted(o[q])) != JSON.stringify(sorted(r[q]))); })) put("imports", { id, batch: "rtpos-" + mod, mod, file: "RT POS automatic sync", at: stamp(), auto: true, rows: next }); }
    if (mod == "products") for (const i of importsOf()) if (i.batch == "rtpos-products" && !by[i.id.slice(15)]) save("imports", i.id, null);
    if (cfg().demo) { const c = over.get("state__cfg")?.d || { id: "cfg" }; save("state", "cfg", { ...c, demo: false }); }
    return { n: list.length, bad };
  },
  event(e) { const c = all("cameras").find(x => x.id == e.camera || x.name.toLowerCase() == String(e.camera).toLowerCase()); if (!c) return "Unknown camera"; const cat = ECAT.find(x => x.toLowerCase() == String(e.category).toLowerCase()); if (!cat) return "Unknown category. Use one of: " + ECAT.join(", "); const sev = SEV.find(x => x.toLowerCase() == String(e.severity || "Medium").toLowerCase()); if (!sev) return "Unknown severity"; const t = e.time ? new Date(e.time) : new Date; if (isNaN(t)) return "Time is not valid"; put("events", { id: e.id ? "x-" + slug(e.id) : uid(), cat, cam: c.id, at: stamp(t), sev, conf: Math.min(100, Math.max(0, Math.round(+e.confidence || 0))), status: "Unreviewed", verdict: "", notes: [] }); return ""; },
};`, ctx);
const api = vm.runInContext("api", ctx);
/* Which page lets a role read a module. */
const PAGE = { maint: ["maintenance"], moves: ["inventory"], returns: ["sales", "pos"], events: ["video", "alerts"], invoices: ["clients", "finance"], quotes: ["clients"], expenses: ["finance"], autos: ["automations"], branches: ["branches"], products: ["products"], suppliers: ["suppliers"], po: ["po"], transfers: ["transfers"], pos: ["pos"], sales: ["sales"], cameras: ["cameras", "live", "surv"], locations: ["locations", "live", "surv"], nvr: ["nvr", "surv"], incidents: ["incidents"], clients: ["clients"], installs: ["installs"], tickets: ["tickets"], techs: ["techs"], contracts: ["contracts"], employees: ["employees"], attendance: ["attendance"], users: ["users"] };
const NAMES = new Set(["branches", "products", "suppliers", "cameras", "locations", "nvr", "clients", "techs", "employees"]);
const FREE = new Set(["log", "notifs", "runs", "state", "chats"]), ADMIN = ["Super Admin", "Business Owner"];
const pages = role => api.ROLES[role]?.[0] || [];
const canRead = (role, m) => FREE.has(m) || (PAGE[m] || []).some(p => pages(role).includes(p));
function view(role, r) { // what this role may receive of a record, or undefined for nothing
  if (!r.d) return { ...r, d: null };
  if (r.m == "imports") { const m = r.d.mod; if (canRead(role, m)) return r; return NAMES.has(m) ? { ...r, d: { ...r.d, rows: r.d.rows.map(x => ({ id: x.id, name: x.name })) } } : undefined; }
  if (["log", "runs", "notifs"].includes(r.m) && !pages(role).includes("home")) return undefined;
  if (r.m == "runs" && !pages(role).some(p => ["agents", "automations"].includes(p))) return undefined;
  if (r.m == "notifs" && r.d.to && !pages(role).includes(r.d.to.split("-")[0])) return undefined;
  if (canRead(role, r.m)) return r;
  return NAMES.has(r.m) ? { ...r, d: { id: r.d.id, name: r.d.name, _demo: r.d._demo } } : undefined;
}
function canWrite(role, m) { const w = api.ROLES[role]?.[1]; if (m == "users" || m == "imports") return ADMIN.includes(role); if (w == "*") return true; if (m == "log" || m == "chats") return true; if (m == "notifs" || m == "runs") return pages(role).includes("agents") && w !== ""; return !!w && w.split(" ").includes(m); }
module.exports = { api, view, canRead, canWrite, pages, ADMIN, MODULES: new Set([...Object.keys(PAGE), ...FREE, "imports"]) };
