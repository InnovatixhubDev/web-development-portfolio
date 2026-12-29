"use strict";
const fs = require("fs"), path = require("path"), http = require("http"), crypto = require("crypto");
const envFile = path.join(__dirname, ".env"); if (fs.existsSync(envFile)) for (const l of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2"); }
const E = process.env; E.TZ ||= "Asia/Karachi";
const DATA = path.resolve(E.DATA_DIR || path.join(__dirname, "data")), PUB = path.join(__dirname, "public"), PORT = +E.PORT || 3000, SECURE = (E.PUBLIC_URL || "").startsWith("https://"), PROXY = E.TRUST_PROXY == "1";
fs.mkdirSync(DATA, { recursive: true, mode: 0o700 });
const db = require("./lib/db"), eng = require("./lib/engine"), ai = require("./lib/ai"), webpush = require("web-push"); const { api } = eng, same = require("util").isDeepStrictEqual;

/* ---------- secrets and passwords ---------- */
const keyFile = path.join(DATA, "secret.key"); if (!E.APP_SECRET && !fs.existsSync(keyFile)) fs.writeFileSync(keyFile, crypto.randomBytes(32).toString("hex"), { mode: 0o600 });
const KEY = crypto.createHash("sha256").update(E.APP_SECRET || fs.readFileSync(keyFile, "utf8")).digest();
const secret = { seal(t) { const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", KEY, iv), b = Buffer.concat([c.update(t, "utf8"), c.final()]); return [iv, c.getAuthTag(), b].map(x => x.toString("base64")).join("."); }, open(s) { const [iv, tag, b] = s.split(".").map(x => Buffer.from(x, "base64")), d = crypto.createDecipheriv("aes-256-gcm", KEY, iv); d.setAuthTag(tag); return Buffer.concat([d.update(b), d.final()]).toString("utf8"); } };
const sha = s => crypto.createHash("sha256").update(s).digest("hex"), rid = (n = 24) => crypto.randomBytes(n).toString("base64url");
const scrypt = (p, s) => new Promise((ok, no) => crypto.scrypt(p, s, 64, { N: 32768, r: 8, p: 1, maxmem: 64e6 }, (e, k) => e ? no(e) : ok(k)));
const hash = async p => { const s = crypto.randomBytes(16); return s.toString("hex") + ":" + (await scrypt(p, s)).toString("hex"); };
const check = async (p, h) => { const [s, k] = h.split(":"); return crypto.timingSafeEqual(await scrypt(p, Buffer.from(s, "hex")), Buffer.from(k, "hex")); };
const DUMMY = "00".repeat(16) + ":" + "00".repeat(64);
class Bad extends Error { constructor(code, m) { super(m); this.status = code; } }

/* ---------- records ---------- */
const clients = new Set(); const shout = () => { for (const c of clients) c.write("data: change\n\n"); };
const nextSeq = async () => Number((await db.q("select nextval('recs_seq') as n"))[0].n);
async function write(doc, owner = "") { const k = api.key(doc.m, doc.id), n = await nextSeq(); await db.q("insert into recs(key,owner,m,id,d,seq) values($1,$2,$3,$4,$5::jsonb,$6) on conflict (key,owner) do update set d=excluded.d, seq=excluded.seq, updated=now()", [k, owner, doc.m, doc.id, JSON.stringify(doc.d ?? null), n]); return n; }
const clean = r => ({ key: r.key, m: r.m, id: r.id, d: r.d ?? null, seq: Number(r.seq) });
const shared = async () => (await db.q("select key,m,id,d,seq from recs where owner=''")).map(clean);
/* Runs a business rule over the shared records and stores whatever it changed. */
const apply = f => db.locked(async () => { const before = await shared(); api.load(structuredClone(before), "Super Admin", "Automatic"); const r = f(), was = new Map(before.map(x => [x.key, x.d])), out = JSON.parse(JSON.stringify(api.out())).filter(o => !same(was.get(api.key(o.m, o.id)) ?? null, o.d)); for (const o of out) await write(o); if (out.length) shout(); return r; });
const userDoc = u => ({ key: api.key("users", u.id), m: "users", id: u.id, seq: Number(u.seq), d: u.deleted ? null : { id: u.id, name: u.name, email: u.email, role: u.role, status: u.status } });
const cfgFor = (u, d) => ({ demo: true, cur: "$", ...(d || {}), id: "cfg", name: u.name, email: u.email, phone: u.phone, role: u.role });
async function listFor(u, since) {
  const o = []; for (const r of (await db.q("select key,m,id,d,seq,owner from recs where seq>$1 and (owner='' or owner=$2) order by seq", [since, u.id])).map(clean)) { if (r.key == "state__cfg") { r.d = cfgFor(u, r.d); o.push(r); continue; } const v = eng.view(u.role, r); if (v) o.push(v); }
  if (eng.canRead(u.role, "users")) o.push(...(await db.q("select * from users where seq>$1", [since])).map(userDoc)); return o;
}
async function putRec(u, k, b) {
  const { m, id } = b; let { d } = b; if (!eng.MODULES.has(m) || typeof id != "string" || !id || id.length > 200 || api.key(m, id) !== k || (d !== null && (typeof d != "object" || Array.isArray(d) || d.id !== id))) throw new Bad(400, "That record is not valid");
  if (m == "users") return putUser(u, id, d);
  let owner = "";
  if (m == "state") {
    if (id == "cfg") { await db.q("update users set name=$1, phone=$2 where id=$3", [String(d?.name || u.name).slice(0, 80), String(d?.phone || "").slice(0, 40), u.id]); if (eng.ADMIN.includes(u.role)) return write({ m, id, d: { id, demo: !!d.demo, cur: String(d.cur || "$").slice(0, 6) } }); const c = (await db.q("select d from recs where key='state__cfg' and owner=''"))[0]; return write({ m, id, d: c?.d || { id } }); }
    if (id == "reads") owner = u.id; else if (!/^agent-[a-z]+$/.test(id) || !eng.ADMIN.includes(u.role)) throw new Bad(403, "Your role cannot change this");
  } else if (m == "chats") owner = u.id; else if (!eng.canWrite(u.role, m)) throw new Bad(403, "Your role cannot change this");
  if (d && m == "log") d = { id, at: api.stamp(), text: String(d.text).slice(0, 300), by: u.name };
  const cur = (await db.q("select seq,m from recs where key=$1 and owner=$2", [k, owner]))[0];
  if (m == "log" && cur) throw new Bad(403, "The activity log cannot be changed");
  if (cur && Number(cur.seq) !== Number(b.base || 0) && !owner) throw new Bad(409, "Someone else changed this record first. The latest version is shown, please try again.");
  return write({ m, id, d }, owner);
}
async function putUser(u, id, d) {
  if (!eng.ADMIN.includes(u.role)) throw new Bad(403, "Only an owner can manage users");
  const cur = (await db.q("select * from users where id=$1", [id]))[0], other = async () => Number((await db.q("select count(*) as n from users where id<>$1 and not deleted and status='Active' and role in ('Super Admin','Business Owner')", [id]))[0].n) > 0;
  if (!d) { if (!cur) return 0; if (id == u.id) throw new Bad(400, "You cannot delete your own login"); const n = await nextSeq(); await db.q("delete from sessions where user_id=$1", [id]); await db.q("update users set deleted=true, status='Suspended', email=$1, seq=$2 where id=$3", ["deleted:" + id, n, id]); return n; }
  const name = String(d.name || "").trim().slice(0, 80), email = String(d.email || "").trim().toLowerCase(), role = d.role, status = d.status == "Suspended" ? "Suspended" : "Active", pw = d.pw ? String(d.pw) : "";
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || !api.ROLES[role]) throw new Bad(400, "Enter a name, an email and a role"); if ((!cur || pw) && pw.length < 10) throw new Bad(400, "Passwords need at least 10 characters");
  if (cur && (!eng.ADMIN.includes(role) || status != "Active") && eng.ADMIN.includes(cur.role) && !await other()) throw new Bad(400, "The app needs at least one active owner");
  if ((await db.q("select 1 from users where email=$1 and id<>$2", [email, id])).length) throw new Bad(400, "Another user already has this email");
  const n = await nextSeq(), h = pw ? await hash(pw) : cur.pass;
  if (cur) { await db.q("update users set name=$1,email=$2,role=$3,status=$4,pass=$5,seq=$6 where id=$7", [name, email, role, status, h, n, id]); if (pw || role != cur.role || status != "Active") await db.q("delete from sessions where user_id=$1", [id]); }
  else await db.q("insert into users(id,email,name,role,status,pass,seq) values($1,$2,$3,$4,$5,$6,$7)", [id, email, name, role, status, h, n]); return n;
}

/* ---------- push notifications ---------- */
let vapid; async function pushSetup() { vapid = await db.get("vapid"); if (!vapid) { vapid = webpush.generateVAPIDKeys(); vapid = { publicKey: vapid.publicKey, privateKey: secret.seal(vapid.privateKey) }; await db.set("vapid", vapid); } webpush.setVapidDetails(E.PUSH_CONTACT || "mailto:admin@example.com", vapid.publicKey, secret.open(vapid.privateKey)); }
async function pushNew() {
  const subs = await db.q("select s.endpoint, s.sub, u.id, u.role, u.name from push_subs s join users u on u.id=s.user_id where u.status='Active' and not u.deleted"); if (!subs.length) return; const recs = await shared();
  const byRole = {}, first = !await db.get("pushed"), sent = new Set(await db.get("pushed", [])), now = new Set();
  for (const r of new Set(subs.map(s => s.role))) await db.locked(async () => { api.load(recs.map(x => ({ ...x })), r, ""); if (api.demo()) return; byRole[r] = JSON.parse(JSON.stringify(api.notices())).filter(n => ["Critical", "High", "Medium"].includes(n.sev)); });
  for (const r in byRole) for (const n of byRole[r]) now.add(n.id);
  if (!first) for (const s of subs) { const fresh = (byRole[s.role] || []).filter(n => !sent.has(n.id)); if (!fresh.length) continue; const n = fresh[0], body = fresh.length == 1 ? { title: n.title, body: n.text, to: n.to } : { title: `${fresh.length} new alerts`, body: fresh.slice(0, 3).map(x => x.title).join("\n"), to: "notifications" }; await webpush.sendNotification(s.sub, JSON.stringify(body), { TTL: 3600, timeout: 15000 }).catch(e => [404, 410].includes(e.statusCode) ? db.q("delete from push_subs where endpoint=$1", [s.endpoint]) : console.error("[push]", e.statusCode || e.message)); }
  if (Object.keys(byRole).length) await db.set("pushed", [...now]);
}

/* ---------- http ---------- */
const TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".m3u8": "application/vnd.apple.mpegurl", ".ts": "video/mp2t" };
const HEAD = { "x-content-type-options": "nosniff", "x-frame-options": "DENY", "referrer-policy": "same-origin", "content-security-policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; worker-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'", ...(SECURE ? { "strict-transport-security": "max-age=31536000" } : {}) };
const send = (res, code, b, h = {}) => { const s = typeof b == "string" || Buffer.isBuffer(b) ? b : JSON.stringify(b); res.writeHead(code, { ...HEAD, "content-type": "application/json", "cache-control": "no-store", ...h }); res.end(s); };
const body = (req, max) => new Promise((ok, no) => { let n = 0; const c = []; req.on("data", d => { if ((n += d.length) > max) { no(new Bad(413, "That is too large")); req.destroy(); } else c.push(d); }); req.on("end", () => ok(Buffer.concat(c).toString("utf8"))); req.on("error", no); });
const jsonBody = async (req, max = 2e6) => { if (!/^application\/json/.test(req.headers["content-type"] || "")) throw new Bad(415, "Send JSON"); try { const j = JSON.parse(await body(req, max)); if (!j || typeof j != "object") throw 0; return j; } catch (e) { throw e instanceof Bad ? e : new Bad(400, "That is not valid JSON"); } };
const ipOf = req => (PROXY && (req.headers["x-forwarded-for"] || "").split(",").pop().trim()) || req.socket.remoteAddress;
const hits = new Map(); const limit = (k, max, ms) => { const t = Date.now(), a = (hits.get(k) || []).filter(x => t - x < ms); if (a.length >= max) throw new Bad(429, "Too many tries. Wait a few minutes."); a.push(t); hits.set(k, a); }; setInterval(() => { for (const [k, a] of hits) if (Date.now() - a.at(-1) > 9e5) hits.delete(k); }, 6e4).unref();
const COOKIE = SECURE ? "__Host-bcc" : "bcc", cookie = (v, age) => `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${SECURE ? "; Secure" : ""}`;
const tokenOf = req => (req.headers.cookie || "").split(/;\s*/).find(c => c.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
async function who(req) { const t = tokenOf(req); if (!t) return null; return (await db.q("select u.* from sessions s join users u on u.id=s.user_id where s.token=$1 and s.expires>now() and u.status='Active' and not u.deleted", [sha(t)]))[0] || null; }
const cams = require("./lib/cams")({ dir: path.join(DATA, "hls"), db, secret }), rt = require("./lib/rtpos")({ api, apply, secret, db });
const page = (res, f) => send(res, 200, fs.readFileSync(path.join(PUB, f)), { "content-type": TYPE[".html"], "cache-control": "no-cache" });

async function ingest(req, res, kind) {
  limit("in:" + ipOf(req), 120, 6e4); const t = (req.headers.authorization || "").replace(/^Bearer /, ""), h = await db.get("ingest"); if (!h || !t || !crypto.timingSafeEqual(Buffer.from(sha(t)), Buffer.from(h))) throw new Bad(401, "The key is missing or wrong");
  const text = await body(req, 20e6);
  if (kind == "events") { let j; try { j = JSON.parse(text); } catch { throw new Bad(400, "Send JSON"); } const L = Array.isArray(j) ? j : [j]; if (L.length > 200) throw new Bad(400, "Send at most 200 events at once"); const err = await apply(() => L.map(e => api.event(e || {}))); return send(res, err.every(Boolean) ? 400 : 200, { saved: err.filter(e => !e).length, errors: err.filter(Boolean) }); }
  if (!["sales", "products"].includes(kind)) throw new Bad(404, "Not found"); const c = await db.get("rtpos", {});
  try { const r = await rt.load(kind, rt.parse(text, kind), c?.[kind + "Map"], { order: c?.order, store: c?.store, each: c?.each }, "Push " + kind); return send(res, 200, { saved: r.n, skipped: r.bad }); } catch (e) { await rt.note("Push " + kind, false, e.message); throw new Bad(400, e.message); }
}
const RT = ["salesUrl", "productsUrl", "header", "salesPath", "productsPath", "store", "order"];
function rtClean(b, old) { const o = {}; for (const k of RT) o[k] = String(b[k] || "").trim().slice(0, 1000); for (const k of ["salesUrl", "productsUrl"]) if (o[k]) { let u; try { u = new URL(o[k].replace(/[{}]/g, "")); } catch { throw new Bad(400, "Enter the full address, starting with https://"); } if (!/^https?:$/.test(u.protocol)) throw new Bad(400, "Enter the full address, starting with https://"); } if (o.header && !/^[A-Za-z0-9-]+$/.test(o.header)) throw new Bad(400, "The header name is not valid"); o.order = o.order == "dmy" ? "dmy" : "mdy"; o.every = Math.min(1440, Math.max(5, +b.every || 15)); o.back = Math.min(90, Math.max(0, Number.isFinite(+b.back) ? +b.back : 2)); o.each = !!b.each; o.on = !!b.on; for (const m of ["sales", "products"]) { const M = b[m + "Map"]; o[m + "Map"] = {}; for (const f of api.IMP[m].f) if (M && typeof M[f[0]] == "string" && M[f[0]]) o[m + "Map"][f[0]] = M[f[0]].slice(0, 200); } o.secret = b.key ? secret.seal(String(b.key)) : sameHost(o, old) ? old?.secret || "" : ""; return o; }
/* A saved key is never sent to a different host than the one it was saved for. */
function sameHost(a, b) { if (!b) return true; const H = c => ["salesUrl", "productsUrl"].map(k => { try { return new URL(c[k].replace(/[{}]/g, "")).origin; } catch { return ""; } }).filter(Boolean), old = H(b); return H(a).every(h => old.includes(h)); }

async function handle(req, res) {
  const u = new URL(req.url, "http://x"), p = decodeURIComponent(u.pathname), M = req.method;
  if (p == "/health") { await db.q("select 1"); return send(res, 200, { ok: true }); }
  if (p.startsWith("/api/ingest/") && M == "POST") return ingest(req, res, p.slice(12));
  if (!["GET", "HEAD"].includes(M)) { const o = req.headers.origin; if (!o || new URL(o).host !== req.headers.host) throw new Bad(403, "This request came from another site"); }
  if (p == "/api/login" && M == "POST") {
    const b = await jsonBody(req, 5e3), em = String(b.email || "").trim().toLowerCase(), pw = String(b.password || ""), ip = ipOf(req); limit("ip:" + ip, 40, 9e5); limit("lg:" + em + ip, 8, 9e5);
    const x = (await db.q("select * from users where email=$1 and not deleted", [em]))[0], ok = await check(pw, x?.pass || DUMMY); if (!x || !ok || x.status != "Active") throw new Bad(401, "The email or password is wrong");
    const t = rid(32); await db.q("insert into sessions(token,user_id,expires) values($1,$2,now()+interval '30 days')", [sha(t), x.id]); await db.q("delete from sessions where expires<now()"); hits.delete("lg:" + em + ip); return send(res, 200, { ok: true }, { "set-cookie": cookie(t, 2592e3) });
  }
  const me = await who(req);
  if (p == "/login") return me ? send(res, 302, "", { location: "/" }) : page(res, "login.html");
  if (p == "/" || p == "/index.html") return me ? page(res, "index.html") : send(res, 302, "", { location: "/login" });
  if (p == "/boot.js") return send(res, 200, me ? `window.BOOT=${JSON.stringify({ name: me.name, email: me.email, phone: me.phone, role: me.role, demo: (await db.q("select d from recs where key='state__cfg' and owner=''"))[0]?.d?.demo ?? true }).replace(/</g, "\\u003c")};window.FEAT=${JSON.stringify({ ai: ai.on, push: vapid.publicKey })};` : "location.replace('/login');", { "content-type": TYPE[".js"] });
  if (p.startsWith("/api/") || p.startsWith("/stream/")) {
    if (!me) throw new Bad(401, "Please sign in"); const admin = eng.ADMIN.includes(me.role), need = x => { if (!x) throw new Bad(403, "Your role cannot do this"); }; let m;
    if (p == "/api/recs" && M == "GET") return send(res, 200, await listFor(me, +u.searchParams.get("since") || 0));
    if ((m = p.match(/^\/api\/recs\/([\w-]{3,300})$/)) && M == "PUT") { const b = await jsonBody(req), n = await db.locked(() => putRec(me, m[1], b)); shout(); return send(res, 200, { seq: n }); }
    if (p == "/api/events") { res.writeHead(200, { ...HEAD, "content-type": "text/event-stream", "cache-control": "no-store", "x-accel-buffering": "no" }); res.write("retry: 4000\n\n"); clients.add(res); const t = setInterval(() => res.write(": ok\n\n"), 25000); req.on("close", () => { clearInterval(t); clients.delete(res); }); return; }
    if (p == "/api/logout" && M == "POST") { await db.q("delete from sessions where token=$1", [sha(tokenOf(req))]); return send(res, 200, { ok: true }, { "set-cookie": cookie("", 0) }); }
    if (p == "/api/password" && M == "POST") { const b = await jsonBody(req, 5e3); limit("pw:" + me.id, 8, 9e5); if (!await check(String(b.old || ""), me.pass)) throw new Bad(400, "The current password is wrong"); if (String(b.new || "").length < 10) throw new Bad(400, "Use at least 10 characters"); await db.q("update users set pass=$1 where id=$2", [await hash(String(b.new)), me.id]); await db.q("delete from sessions where user_id=$1 and token<>$2", [me.id, sha(tokenOf(req))]); return send(res, 200, { ok: true }); }
    if (p == "/api/ai" && M == "POST") { need(eng.pages(me.role).includes("assistant")); if (!ai.on) throw new Bad(503, "AI is not set up"); limit("ai:" + me.id, 60, 6e5); const b = await jsonBody(req, 1e6); if (!Array.isArray(b.msgs) || !Array.isArray(b.tools) || b.msgs.length > 60 || b.tools.length > 10) throw new Bad(400, "Not valid"); return send(res, 200, await ai.turn(b.msgs, b.tools)); }
    if (p == "/api/push" && M == "POST") { const b = await jsonBody(req, 1e4); if (!/^https:\/\//.test(b.endpoint || "") || !b.keys?.p256dh || !b.keys?.auth) throw new Bad(400, "Not valid"); await db.q("insert into push_subs(endpoint,user_id,sub) values($1,$2,$3::jsonb) on conflict (endpoint) do update set user_id=excluded.user_id, sub=excluded.sub", [b.endpoint, me.id, JSON.stringify({ endpoint: b.endpoint, keys: b.keys })]); return send(res, 200, { ok: true }); }
    if (p == "/api/rtpos") { need(admin); const c = await db.get("rtpos");
      if (M == "GET") { const { secret: s, ...r } = c || {}; return send(res, 200, { ...r, hasKey: !!s, syncs: await db.get("syncs", []), hasIngest: !!await db.get("ingest") }); }
      if (M == "PUT") { await db.set("rtpos", rtClean(await jsonBody(req, 5e4), c)); return send(res, 200, { ok: true }); } }
    if (p == "/api/rtpos/test" && M == "POST") { need(admin); const b = await jsonBody(req, 5e4), mod = b.mod == "products" ? "products" : "sales", c = rtClean(b, await db.get("rtpos")); if (!c[mod + "Url"]) throw new Bad(400, "Enter the address first"); try { return send(res, 200, await rt.test(c, mod)); } catch (e) { throw new Bad(400, e.message); } }
    if (p == "/api/rtpos/run" && M == "POST") { need(admin); await rt.run(); return send(res, 200, { syncs: await db.get("syncs", []) }); }
    if (p == "/api/ingest-key" && M == "POST") { need(admin); const t = "bcc_" + rid(30); await db.set("ingest", sha(t)); return send(res, 200, { key: t }); }
    if (p == "/api/streams" && M == "GET") { const sees = ["live", "cameras", "surv"].some(x => eng.pages(me.role).includes(x)); return send(res, 200, sees ? (await db.q("select camera, transcode from streams")).map(s => ({ id: s.camera, transcode: s.transcode })) : []); }
    if ((m = p.match(/^\/api\/streams\/([\w-]{1,200})$/)) && M == "PUT") { need(eng.canWrite(me.role, "cameras")); const b = await jsonBody(req, 5e3); cams.stop(m[1]); if (b.remove) await db.q("delete from streams where camera=$1", [m[1]]); else { const url = String(b.url || "").trim(); if (!/^rtsps?:\/\/[^\s]+$/i.test(url) || url.length > 500) throw new Bad(400, "Enter an address that starts with rtsp://"); await db.q("insert into streams(camera,url,transcode) values($1,$2,$3) on conflict (camera) do update set url=excluded.url, transcode=excluded.transcode", [m[1], secret.seal(url), !!b.transcode]); setTimeout(() => camCheck().catch(() => { }), 500); } return send(res, 200, { ok: true }); }
    if (m = p.match(/^\/stream\/([\w-]{1,200})\/([\w.]+)$/)) { need(["live", "cameras", "surv"].some(x => eng.pages(me.role).includes(x))); let f; try { f = await cams.file(m[1], m[2]); } catch (e) { throw new Bad(503, e.message); } if (!f) throw new Bad(404, "This camera is not sending video"); return send(res, 200, await fs.promises.readFile(f), { "content-type": TYPE[path.extname(f)] }); }
    throw new Bad(404, "Not found");
  }
  if (!["GET", "HEAD"].includes(M)) throw new Bad(405, "Not allowed");
  const f = path.join(PUB, path.normalize(p)); if (!f.startsWith(PUB + path.sep) || !TYPE[path.extname(f)] || !fs.existsSync(f) || !fs.statSync(f).isFile()) throw new Bad(404, "Not found");
  const st = fs.statSync(f), tag = `"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}"`; if (req.headers["if-none-match"] == tag) { res.writeHead(304, { etag: tag }); return res.end(); }
  send(res, 200, fs.readFileSync(f), { "content-type": TYPE[path.extname(f)], etag: tag, "cache-control": p.startsWith("/vendor/") ? "public, max-age=604800" : "no-cache" });
}
const server = http.createServer((req, res) => handle(req, res).catch(e => { if (!(e instanceof Bad) && !(e instanceof URIError)) console.error(req.method, req.url.split("?")[0], e); if (res.headersSent) return res.end(); send(res, e.status || (e instanceof URIError ? 400 : 500), { error: e.status ? e.message : "Something went wrong on the server" }); }));

/* ---------- background work ---------- */
const every = (min, f, name) => { let on = false; setInterval(async () => { if (on) return; on = true; try { await f(); } catch (e) { console.error(`[${name}]`, e.message); } on = false; }, min * 6e4); };
async function camCheck() { const s = await cams.check(); if (Object.keys(s).length) await apply(() => { for (const c of api.all("cameras")) if (s[c.id] != null && c.status != "Maintenance") { const v = s[c.id] ? "Online" : "Offline"; if (c.status != v) api.putCam({ ...c, status: v, last: api.stamp() }); } }); }
(async () => {
  await db.open(DATA); await pushSetup();
  if (!(await db.q("select 1 from users limit 1")).length) { const em = (E.ADMIN_EMAIL || "admin@example.com").toLowerCase(), pw = E.ADMIN_PASSWORD || rid(12); if (pw.length < 10) { console.error("ADMIN_PASSWORD needs at least 10 characters."); process.exit(1); } await db.q("insert into users(id,email,name,role,pass,seq) values($1,$2,$3,'Business Owner',$4,$5)", ["owner", em, E.ADMIN_NAME || "Owner", await hash(pw), await nextSeq()]); console.log(`First login created: ${em}${E.ADMIN_PASSWORD ? "" : "  password: " + pw + "  (shown once, change it after signing in)"}`); }
  server.listen(PORT, E.HOST || "0.0.0.0", () => console.log(`AI Business Command Center is running on port ${PORT}. AI: ${ai.on ? ai.provider + ", " + ai.model : "not set up"}`));
  const box = path.resolve(E.INBOX_DIR || path.join(DATA, "inbox")); rt.dirs(box); let last = 0; every(.25, () => rt.inbox(box), "inbox");
  every(1, async () => { const c = await db.get("rtpos"); if (c?.on && Date.now() - last >= c.every * 6e4) { last = Date.now(); await rt.run(); } }, "rtpos");
  every(+E.AUTOMATION_MINUTES || 15, () => apply(() => { if (!api.demo()) api.automations(); }), "automations");
  every(5, async () => { const h = new Date().getHours(), d = api.ago(0); if (h >= (+E.AGENT_HOUR || 7) && await db.get("agentDay") != d) { await db.set("agentDay", d); await apply(() => { if (!api.demo()) api.agents(); }); } }, "agents");
  every(2, camCheck, "cameras"); every(+E.PUSH_MINUTES || 1, pushNew, "push");
})().catch(e => { console.error("Could not start:", e.message); process.exit(1); });
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, async () => { cams.stopAll(); server.close(); for (const c of clients) c.end(); await db.close().catch(() => { }); process.exit(0); });
