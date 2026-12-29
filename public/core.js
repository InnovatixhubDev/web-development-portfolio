"use strict";
/* Store, permissions, formatting, tables, forms, dialogs and charts. */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sum = (a, f) => a.reduce((t, x) => t + (+(f ? f(x) : x) || 0), 0);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "x";
const by = (k, d = 1) => (a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * d;

/* ---------- icons ---------- */
const IC = { grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", spark: "M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z", bell: "M6 9a6 6 0 0 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9M10 20h4", store: "M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0M10 20v-5h4v5", chart: "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6", till: "M5 11h14v9H5zM8 11V5h8v6M9 15h.01M12 15h.01M15 15h.01M9 8h6", box: "M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8", layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5", cart: "M3 4h2l2.5 11h10L20 7H6M9 20h.01M17 20h.01", truck: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4", swap: "M4 8h15l-4-4M20 16H5l4 4", clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2", shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.500-1-8-4-8-9V6z", cam: "M3 7l13-3 2 6-13 4zM8 13v4H4v3M18 8l3-1", eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6", pin: "M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4", disk: "M4 5h16v6H4zM4 13h16v6H4zM8 8h.01M8 16h.01", scan: "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 12h8", alert: "M12 4l9 16H3zM12 10v4M12 17h.01", file: "M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6", users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 0 1 0 7M22 21c0-3-1.500-5-4-6", wrench: "M14 7a4 4 0 0 1 6-3l-3 3 1 2 2 1 3-3c0 4-3 6-7 5l-8 8-3-3 8-8z", ticket: "M3 7h18v4a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v11", cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", money: "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6", bot: "M5 8h14v11H5zM12 8V4M9 13h.01M15 13h.01M10 16h4M2 12v3M22 12v3", flow: "M4 4h6v5H4zM14 15h6v5h-6zM7 9v8h7", plug: "M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4", lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4", gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2", menu: "M4 6h16M4 12h16M4 18h16", search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4", x: "M5 5l14 14M19 5L5 19", dots: "M5 12h.01M12 12h.01M19 12h.01", plus: "M12 5v14M5 12h14", down: "M12 4v11M7 11l5 5 5-5M4 20h16", up: "M12 20V9M7 13l5-5 5 5M4 4h16", check: "M5 13l4 4L19 7", full: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5", mic: "M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3M6 11a6 6 0 0 0 12 0M12 17v4", clip: "M20 11l-8 8a5 5 0 0 1-7-7l8-8a3.500 3.500 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7-7", send: "M4 12l16-8-6 16-3-6z", sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1", left: "M14 6l-6 6 6 6", right: "M10 6l6 6-6 6", play: "M7 4l13 8-13 8z", edit: "M4 20h4L20 8l-4-4L4 16z", trash: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14" };
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n] || IC.grid}"/></svg>`;

/* ---------- device-only preferences ---------- */
const pref = { get(k, d) { try { return JSON.parse(localStorage.getItem("bcc-" + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("bcc-" + k, JSON.stringify(v)); } catch { } } };

/* ---------- store: demo rows + imported rows + saved changes ----------
   Each saved change is one document {m: module, id, d: record | null}; null hides a demo or imported row.
   To move to your own backend, replace save() and connect() with calls to your REST API. */
const over = new Map(), pend = new Map(), chain = new Map();
let cache = {}, db = null, sync = "connecting";
const key = (m, id) => (m + "__" + id).replace(/[^A-Za-z0-9_-]/g, "-");
const cfg = () => ({ demo: true, cur: "$", name: "Owner", email: "", phone: "", role: "Business Owner", ...(window.BOOT || {}), ...(over.get("state__cfg")?.d || {}) });
function importsOf() { return cache._imp ||= [...over.values()].filter(o => o.m == "imports" && o.d).map(o => o.d).sort(by("at")); }
function all(m) {
  if (cache[m]) return cache[m];
  const map = new Map(), demo = cfg().demo;
  if (demo) for (const r of DEMO[m] || []) map.set(r.id, r);
  if (m != "imports") for (const b of importsOf()) if (b.mod == m) for (const r of b.rows) map.set(r.id, m == "products" && map.has(r.id) ? { ...map.get(r.id), ...r, st: { ...map.get(r.id).st, ...r.st } } : r);
  for (const o of over.values()) if (o.m == m) { if (!o.d) map.delete(o.id); else if (demo || !o.d._demo) map.set(o.id, o.d); }
  return cache[m] = [...map.values()];
}
const idx = m => cache["#" + m] ||= new Map(all(m).map(r => [r.id, r]));
const get = (m, id) => idx(m).get(id);
const nm = (m, id) => { const r = get(m, id); return r ? r.name || r.title || r.no : id ? "Removed" : ""; };
function save(m, id, d) {
  const k = key(m, id), doc = { m, id, d: d && JSON.parse(JSON.stringify(d)) };
  over.set(k, doc); cache = {};
  if (!db) return localKeep();
  pend.set(k, doc);
  const run = async () => { if (pend.get(k) !== doc) return; try { await db.doc("recs/" + k).set(doc); } catch (e) { toast(window.SELF && e?.message ? e.message : "That change could not be saved. Check your connection and edit access."); } if (pend.get(k) === doc) pend.delete(k); };
  chain.set(k, (chain.get(k) || Promise.resolve()).then(run));
}
const put = (m, r) => (save(m, r.id, r), r);
const del = (m, id) => save(m, id, null);
function localKeep() { pref.set("recs", [...over.entries()]); }
async function connect() {
  for (const [k, v] of pref.get("recs", [])) over.set(k, v);
  try { db = await window.claude?.use?.("db") || null; } catch { db = null; }
  if (!db) { sync = "device"; cache = {}; return refresh(); }
  let first = true;
  const mine = [...over.entries()];
  db.collection("recs").onSnapshot(s => {
    if (first && s.metadata?.fromCache && !s.docs.length) return;
    over.clear(); s.docs.forEach(d => { const v = d.data(); over.set(d.id, v); });
    if (first) { first = false; mine.forEach(([k, v]) => { if (!over.has(k)) { over.set(k, v); save(v.m, v.id, v.d); } }); try { localStorage.removeItem("bcc-recs"); } catch { } }
    pend.forEach((v, k) => over.set(k, v));
    cache = {}; sync = "synced"; refresh();
  }, () => { sync = "error"; refresh(); });
}
const log = text => put("log", { id: uid(), at: stamp(), text, by: cfg().name });

/* ---------- formatting ---------- */
const nf = new Intl.NumberFormat("en-US"), n0 = v => nf.format(Math.round(v || 0));
const mon = v => (v < 0 ? "-" : "") + cfg().cur + nf.format(Math.abs(v) >= 1000 ? Math.round(Math.abs(v)) : +Math.abs(v || 0).toFixed(2)).replace(/\.(\d)$/, ".$10");
const short = v => { const a = Math.abs(v); return (v < 0 ? "-" : "") + (a >= 1e6 ? (a / 1e6).toFixed(2) + "M" : a >= 1e4 ? +(a / 1e3).toFixed(a >= 1e5 ? 0 : 1) + "K" : n0(a)); };
const ms = v => cfg().cur + short(v);
const toD = s => new Date(s.length > 10 ? s : s + "T12:00");
const fd = s => s ? toD(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: s.slice(0, 4) == iso(new Date).slice(0, 4) ? undefined : "numeric" }) : "";
const ft = s => s ? fd(s) + ", " + toD(s).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "";
const rel = s => { const m = Math.round((Date.now() - toD(s)) / 6e4); return m < 1 ? "Just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : m < 2880 ? "Yesterday" : fd(s); };
const days = s => Math.round((toD(s.slice(0, 10)) - toD(ago(0))) / DAY);
const PC = { g: "Active,Online,Received,Refunded,Resolved,Completed,Paid,Accepted,Present,Available,On,Recording,Reviewed,In stock,Approved,Confirmed", w: "Medium,Pending,Pending approval,Late,Investigating,In progress,Maintenance,Low stock,Onboarding,On job,In transit,Sent,Expiring soon,Due soon,Renewal due", o: "High,Overdue,Unpaid", c: "Critical,Offline,Out of stock,Rejected,Absent,Expired,Stopped", b: "Open,Scheduled,Unreviewed,Low" };
const PM = {}; for (const k in PC) PC[k].split(",").forEach(s => PM[s] = k);
const pill = s => s ? `<span class="pill ${PM[s] || "n"}">${esc(s)}</span>` : "";
const delta = (a, b) => { if (!b) return `<small>No earlier period to compare</small>`; const p = (a - b) / b * 100; return `<small><span class="${p >= 0 ? "up" : "down"}">${p >= 0 ? "Up" : "Down"} ${Math.abs(p).toFixed(1)}%</span> on previous period</small>`; };

/* ---------- date range ---------- */
const RG = { today: "Today", d7: "Last 7 days", d30: "Last 30 days", month: "This month", custom: "Custom" };
let range = pref.get("range", { k: "d30" });
function span() {
  const t = ago(0); let a = t, b = t;
  if (range.k == "d7") a = ago(6); if (range.k == "d30") a = ago(29); if (range.k == "month") a = t.slice(0, 8) + "01";
  if (range.k == "custom" && range.a && range.b) [a, b] = [range.a, range.b].sort();
  const n = Math.round((toD(b) - toD(a)) / DAY) + 1, sh = (s, k) => { const d = toD(s); d.setDate(d.getDate() + k); return iso(d); };
  return { a, b, n, pa: sh(a, -n), pb: sh(a, -1), text: a == b ? fd(a) : fd(a) + " to " + fd(b) };
}
const within = (a, b, f = "date") => r => r[f] && r[f].slice(0, 10) >= a && r[f].slice(0, 10) <= b;
const rangeBar = () => `<div class="seg" role="group" aria-label="Date range">${Object.entries(RG).map(([k, l]) => `<button data-a="range|${k}" class="${range.k == k ? "on" : ""}" aria-pressed="${range.k == k}">${k == "custom" && range.k == k ? esc(span().text) : l}</button>`).join("")}</div>`;

/* ---------- roles ---------- */
const CCTV = "surv live cameras locations nvr video alerts event incidents".split(" "), SHOP = "branches sales pos products inventory po suppliers transfers expiry".split(" "), SERV = "clients client installs maintenance tickets techs contracts".split(" "), BIZ = "employees attendance finance reports analytics".split(" "), SYS = "agents automations integrations users app-settings".split(" "), OV = "home assistant notifications".split(" ");
const EVERY = [...OV, ...SHOP, ...CCTV, ...SERV, ...BIZ, ...SYS];
const own = "notifs state chats log runs";
const ROLES = {
  "Super Admin": [EVERY, "*"], "Business Owner": [EVERY, "*"],
  "Branch Manager": [[...OV, ...SHOP, "surv", "live", "alerts", "event", "incidents", "employees", "attendance", "reports", "analytics", "app-settings"], "sales products inventory moves po transfers returns pos incidents events attendance employees"],
  "Store Manager": [[...OV, ...SHOP, "live", "alerts", "event", "attendance", "app-settings"], "products moves transfers returns pos attendance events"],
  "Cashier": [["notifications", "pos", "products", "sales", "app-settings"], "returns"],
  "Inventory Manager": [[...OV, "products", "inventory", "po", "suppliers", "transfers", "expiry", "reports", "app-settings"], "products moves po suppliers transfers"],
  "CCTV Operator": [["notifications", ...CCTV, "app-settings"], "events incidents"],
  "Surveillance Supervisor": [["notifications", "assistant", ...CCTV, "maintenance", "tickets", "reports", "app-settings"], "events incidents cameras locations nvr tickets maint"],
  "Technician": [["notifications", "cameras", "locations", "nvr", "installs", "maintenance", "tickets", "app-settings"], "cameras nvr installs maint tickets"],
  "Accountant": [[...OV, "sales", "po", "suppliers", "contracts", "clients", "client", "finance", "reports", "analytics", "app-settings"], "expenses invoices quotes po contracts"],
  "Read-Only Auditor": [EVERY.filter(k => k != "users" && k != "integrations"), ""],
};
const role = () => ROLES[cfg().role] ? cfg().role : "Business Owner";
const can = p => ROLES[role()][0].includes(p);
const canW = m => { const w = ROLES[role()][1]; return w == "*" || (own + " " + w).split(" ").includes(m); };

/* ---------- toast, dialogs, menus ---------- */
function toast(t) { const d = document.createElement("div"); d.textContent = t; const b = $("#toast"); while (b.children.length > 1) b.firstChild.remove(); b.append(d); try { b.hidePopover(); b.showPopover(); } catch { } setTimeout(() => { d.remove(); if (!b.children.length) try { b.hidePopover(); } catch { } }, 4200); }
const dlg = () => $("#dlg");
function modal(title, html, wide) { dlg().style.width = wide ? "min(860px,calc(100vw - 24px))" : ""; dlg().innerHTML = `<header><h2>${esc(title)}</h2><button class="ib" data-a="close" aria-label="Close">${ico("x")}</button></header><div class="bd">${html}</div>`; if (!dlg().open) dlg().showModal(); dlg().scrollTop = 0; paint(dlg()); }
const shut = () => dlg().open && dlg().close();
let askCb; function ask(title, text, yes, cb) { askCb = cb; modal(title, `<p>${esc(text)}</p><footer><button class="btn" data-a="close">Cancel</button><button class="btn p" data-a="yes">${esc(yes)}</button></footer>`); }
function menu(el, html) { closeMenu(); const m = document.createElement("div"); m.className = "menu"; m.innerHTML = html; document.body.append(m); const r = el.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight; m.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + "px"; m.style.top = (r.bottom + h + 8 > innerHeight ? Math.max(8, r.top - h - 4) : r.bottom + 4) + "px"; m.querySelector("button,a")?.focus({ preventScroll: true }); }
const closeMenu = () => $(".menu")?.remove();

/* ---------- charts ---------- */
let charts = [], seen = [];
const seeSize = new ResizeObserver(es => es.forEach(e => drawChart(e.target)));
const chart = o => `<svg class="ch" data-c="${charts.push(o) - 1}" role="img" aria-label="${esc(o.label)}"></svg>`;
function drawChart(el) {
  const o = charts[el.dataset.c]; if (!o || !el.clientWidth) return;
  const W = el.clientWidth, H = el.clientHeight, L = 48, R = 12, T = 10, B = 26, n = o.x.length, mx = Math.max(1, ...o.s.flatMap(s => s.v)) * 1.08;
  const step = [1, 2, 2.5, 5, 10].map(k => k * 10 ** Math.floor(Math.log10(mx / 4))).find(k => mx / k <= 5) || mx / 4;
  const X = i => n < 2 ? (L + W - R) / 2 : L + i * (W - L - R) / (n - 1), Y = v => H - B - v / mx * (H - T - B), f = o.f || short;
  let g = ""; for (let v = 0; v <= mx; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${step < 1 ? +v.toFixed(1) : short(v)}</text>`;
  const every = Math.ceil(n / Math.max(2, Math.floor((W - L) / 74))); for (let i = 0; i < n; i += every) g += `<text x="${X(i)}" y="${H - 7}" text-anchor="${i == 0 && n > 1 ? "start" : X(i) > W - 40 ? "end" : "middle"}">${esc(o.x[i])}</text>`;
  if (o.bar) { const bw = Math.min(34, (W - L - R) / n * .6), X2 = i => L + (i + .5) * (W - L - R) / n; g = ""; for (let v = 0; v <= mx; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${step < 1 ? +v.toFixed(1) : short(v)}</text>`; o.s[0].v.forEach((v, i) => { const h = Math.max(0, H - B - Y(v)), r = Math.min(4, h); g += `<path d="M${X2(i) - bw / 2} ${H - B}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z" fill="${o.s[0].c}"/>` + (n > 12 && i % every ? "" : `<text x="${X2(i)}" y="${H - 7}" text-anchor="middle">${esc(o.x[i])}</text>`); }); }
  else o.s.forEach((s, k) => { if (!s.v.length) return; const p = s.v.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(""); if (!k && n > 1) g += `<path d="${p}L${X(n - 1)} ${H - B}L${X(0)} ${H - B}z" fill="${s.c}" opacity=".1"/>`; g += n > 1 ? `<path d="${p}" fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round" ${k ? 'stroke-dasharray="4 4"' : ""}/>` : `<circle cx="${X(0)}" cy="${Y(s.v[0])}" r="5" fill="${s.c}"/>`; });
  el.innerHTML = g + `<line class="cr" y1="${T}" y2="${H - B}" stroke="var(--mut)" style="display:none"/>`;
  el.onpointermove = e => { const x = e.clientX - el.getBoundingClientRect().left, i = Math.max(0, Math.min(n - 1, o.bar ? Math.floor((x - L) / (W - L - R) * n) : Math.round((x - L) / (W - L - R) * (n - 1)))); const c = $(".cr", el); if (!o.bar) { c.setAttribute("x1", X(i)); c.setAttribute("x2", X(i)); c.style.display = ""; } tip(e, `<b>${esc(o.xt?.[i] || o.x[i])}</b>` + o.s.map(s => `<div><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${s.c}"></i> ${esc(s.n)}: <b>${esc(f(s.v[i]))}</b></div>`).join("")); };
  el.onpointerleave = () => { $(".cr", el).style.display = "none"; tip(); };
}
function tip(e, h) { const t = $("#tip"); if (!h) return t.style.display = "none"; t.innerHTML = h; t.style.display = "block"; t.style.left = Math.min(e.clientX + 14, innerWidth - t.offsetWidth - 8) + "px"; t.style.top = Math.max(8, e.clientY - t.offsetHeight - 12) + "px"; }
function paint(root) { root.querySelectorAll("svg.ch").forEach(s => { seeSize.observe(s); seen.push(s); }); }
const legend = s => `<span class="leg">${s.map(x => `<span><i style="background:${x.c}"></i>${esc(x.n)}</span>`).join("")}</span>`;
const bars = (rows, f = mon, go) => { const m = Math.max(1, ...rows.map(r => r[1])); return rows.length ? `<div class="bars">${rows.map(([l, v]) => `<div title="${esc(l)}: ${esc(f(v))}"><span>${esc(l)}</span><span class="t"><i style="width:${Math.max(0, v) / m * 100}%"></i></span><b class="num">${esc(f(v))}</b></div>`).join("")}</div>` : none("Nothing to show for this period"); };
const stackbar = rows => { const t = sum(rows, r => r[1]) || 1; return `<div class="stackb">${rows.filter(r => r[1]).map(r => `<i style="background:${r[2]};flex:${r[1] / t}" title="${esc(r[0])}: ${n0(r[1])}"></i>`).join("")}</div><div class="key">${rows.map(r => `<div><i style="background:${r[2]}"></i>${esc(r[0])}<b>${n0(r[1])}</b></div>`).join("")}</div>`; };
const none = (t, s = "", b = "") => `<div class="empty"><b>${esc(t)}</b>${esc(s)}${b ? "<br>" + b : ""}</div>`;
const card = (t, body, right = "", sub = "") => `<section class="card"><header><h2>${esc(t)}${sub ? `<br><small>${esc(sub)}</small>` : ""}</h2>${right}</header>${body}</section>`;
const kpi = (i, l, v, sub = "", href = "") => { const ok = href && can(href.split("|")[0]); return `<${ok ? `a href="#${href}"` : "div"} class="card kpi"><div>${ico(i)}${esc(l)}</div><strong>${esc(v)}</strong>${sub.startsWith("<") ? sub : `<small>${esc(sub)}</small>`}</${ok ? "a" : "div"}>`; };
const btn = (t, a, c = "", i = "") => `<button type="button" class="btn ${c}" data-a="${esc(a)}">${i ? ico(i) : ""}${esc(t)}</button>`;
const head = (t, s = "", acts = "") => `<div class="head"><div><h1>${esc(t)}</h1>${s ? `<p>${esc(s)}</p>` : ""}</div>${acts}</div>`;

/* ---------- module definitions ----------
   field: k key, l label, t type, o options, m referenced module, r required, c 1 = table column, f 1 = filter, n note */
const F = (l, k, t = "text", x = {}) => ({ l, k, t, ...x }), C = { c: 1 }, R = { r: 1, c: 1 }, Fl = { r: 1, c: 1, f: 1 };
const sel = (l, k, o, x = Fl) => F(l, k, "sel", { o: o.split(","), ...x }), ref = (l, k, m, x = Fl) => F(l, k, "ref", { m, ...x });
const CATS = "Produce,Dairy,Bakery,Dry goods,Frozen,Household,Drinks,Meat,Snacks,Other", SV = "Critical,High,Medium,Low";
const MODS = {
  branches: { t: "Branches", s: "branch", f: [F("Branch name", "name", "text", R), F("Manager", "mgr", "text", C), F("Phone", "phone", "tel", C), F("Address", "addr"), F("Opened", "opened", "date"), sel("Status", "status", "Active,Temporarily closed,Closed")] },
  products: { t: "Products", s: "product", f: [F("Product name", "name", "text", R), F("SKU", "sku", "text", { r: 1, c: 1, u: 1 }), F("Barcode", "barcode"), sel("Category", "cat", CATS), F("Purchase price", "cost", "money", R), F("Selling price", "price", "money", R), ref("Supplier", "sup", "suppliers", { c: 0, f: 1 }), F("Reorder level per branch", "reorder", "num"), F("Expiry date", "expiry", "date"), F("Product image", "img", "img")] },
  suppliers: { t: "Suppliers", s: "supplier", f: [F("Supplier", "name", "text", R), F("Supplies", "supplies", "text", C), F("Contact", "contact", "text", C), F("Phone", "phone", "tel", C), F("Payment terms", "terms", "text", C), F("Lead time in days", "lead", "num", C), sel("Status", "status", "Active,On hold")] },
  po: { t: "Purchase orders", s: "purchase order", no: "PO-", f: [F("Order", "no", "no", C), ref("Supplier", "sup", "suppliers"), ref("Product", "product", "products", R), ref("Branch", "branch", "branches"), F("Quantity", "qty", "num", R), F("Unit cost", "cost", "money", R), F("Date", "date", "date", R), sel("Status", "status", "Draft,Pending approval,Approved,Received,Rejected"), sel("Payment", "paid", "Unpaid,Paid")] },
  transfers: { t: "Stock transfers", s: "transfer", no: "TR-", f: [F("Transfer", "no", "no", C), ref("Product", "product", "products", R), ref("From", "from", "branches"), ref("To", "to", "branches"), F("Quantity", "qty", "num", R), F("Date", "date", "date", R), sel("Status", "status", "Pending approval,In transit,Received,Rejected")] },
  returns: { t: "Returns and refunds", s: "return", f: [F("Date", "date", "date", R), ref("Product", "product", "products", R), ref("Branch", "branch", "branches"), F("Quantity", "qty", "num", R), F("Refund amount", "amount", "money", R), F("Reason", "reason", "text", C), sel("Status", "status", "Pending,Refunded,Rejected")] },
  pos: { t: "POS terminals", s: "terminal", f: [F("Terminal", "name", "text", R), ref("Branch", "branch", "branches"), sel("Type", "type", "Staffed,Self checkout"), ref("Cashier", "cashier", "employees", C), F("Last daily close", "close", "date", C), sel("Status", "status", "Online,Offline")] },
  sales: { t: "Daily sales records", s: "daily sales record", nolog: 1, f: [F("Date", "date", "date", R), ref("Branch", "branch", "branches"), F("Revenue", "rev", "money", R), F("Transactions", "tx", "num", C), F("Cost of goods", "cogs", "money", C), F("Refunds", "ref", "money", C)] },
  cameras: { t: "Cameras", s: "camera", f: [F("Camera", "name", "text", R), ref("Location", "loc", "locations"), F("IP address", "ip", "ip", R), F("Brand", "brand", "text", C), F("Model", "model"), ref("NVR or DVR", "nvr", "nvr", { c: 1 }), sel("Stream", "status", "Online,Offline,Maintenance"), sel("Recording", "rec", "Recording,Stopped", C), F("Last online", "last", "dt", C), F("Installed", "installed", "date"), sel("View type", "scene", "door,till,aisle,stock,lot", {})] },
  locations: { t: "Locations", s: "location", f: [F("Location", "name", "text", R), sel("Type", "type", "Supermarket,Client site"), ref("Branch", "branch", "branches", {}), ref("CCTV client", "client", "clients", { c: 1 }), F("Address", "addr", "text", C), F("Building details", "building", "text", C), F("Site contact", "contact")] },
  nvr: { t: "NVR and DVR", s: "recorder", f: [F("Recorder", "name", "text", R), ref("Location", "loc", "locations"), F("IP address", "ip", "ip", R), F("Brand", "brand", "text", C), F("Model", "model"), F("Channels", "ch", "num", C), F("Disk used %", "disk", "num", C), F("Days kept", "days", "num", C), sel("Status", "status", "Online,Offline,Maintenance")] },
  events: { t: "AI events", s: "event", f: [ref("Camera", "cam", "cameras", R), sel("Category", "cat", ECAT.join()), F("Time", "at", "dt", R), sel("Severity", "sev", SV), sel("Review", "status", "Unreviewed,Reviewed")] },
  incidents: { t: "Incident reports", s: "incident", no: "INC-", f: [F("Report", "no", "no", C), F("Title", "title", "text", R), ref("Location", "loc", "locations"), sel("Severity", "sev", SV), F("Date", "date", "date", R), F("Owner", "owner", "text", C), sel("Status", "status", "Open,Investigating,Resolved"), F("What happened", "desc", "area")] },
  clients: { t: "CCTV clients", s: "client", f: [F("Client", "name", "text", R), F("Contact", "contact", "text", R), F("Phone", "phone", "tel", C), F("Email", "email", "email"), F("Client since", "since", "date", C), sel("Plan", "plan", "Monitoring + maintenance,Monitoring,Maintenance,One-time install"), sel("Status", "status", "Active,Onboarding,Inactive")] },
  installs: { t: "Installations", s: "installation", no: "IN-", f: [F("Job", "no", "no", C), ref("Client", "client", "clients"), ref("Location", "loc", "locations", C), F("Cameras", "cams", "num", R), ref("Technician", "tech", "techs"), F("Date", "date", "date", R), F("Value", "value", "money", C), F("Warranty until", "warranty", "date", C), sel("Status", "status", "Scheduled,In progress,Completed,Cancelled")] },
  quotes: { t: "Quotations", s: "quotation", no: "QT-", f: [F("Quote", "no", "no", C), ref("Client", "client", "clients"), F("For", "title", "text", R), F("Amount", "amount", "money", R), F("Date", "date", "date", R), sel("Status", "status", "Draft,Pending approval,Sent,Accepted,Rejected")] },
  maint: { t: "Maintenance", s: "maintenance visit", f: [F("Work", "title", "text", R), ref("Location", "loc", "locations"), ref("Client", "client", "clients", {}), ref("Camera", "cam", "cameras", {}), F("Due", "due", "date", R), ref("Technician", "tech", "techs"), sel("Status", "status", "Scheduled,In progress,Completed")] },
  tickets: { t: "Service tickets", s: "ticket", no: "TK-", f: [F("Ticket", "no", "no", C), F("Issue", "title", "text", R), ref("Client", "client", "clients", { c: 1, f: 1 }), ref("Location", "loc", "locations", {}), ref("Camera", "cam", "cameras", {}), sel("Priority", "sev", SV), ref("Technician", "tech", "techs", { c: 1, f: 1 }), F("Opened", "date", "date", R), sel("Status", "status", "Open,In progress,Resolved")] },
  techs: { t: "Technicians", s: "technician", f: [F("Technician", "name", "text", R), F("Skills", "skills", "text", C), F("Area", "area", "text", C), F("Phone", "phone", "tel", C), F("Rating out of 5", "rating", "num", C), sel("Status", "status", "Available,On job,Off duty")] },
  contracts: { t: "Contracts", s: "contract", no: "CT-", f: [F("Contract", "no", "no", C), ref("Client", "client", "clients"), sel("Type", "type", "Monitoring + maintenance,Monitoring subscription,Maintenance"), F("Monthly fee", "monthly", "money", R), F("Start", "start", "date", R), F("End", "end", "date", R), sel("Status", "status", "Active,Ended")] },
  invoices: { t: "Service invoices", s: "invoice", no: "SI-", f: [F("Invoice", "no", "no", C), ref("Client", "client", "clients"), F("For", "desc", "text", R), F("Amount", "amount", "money", R), F("Date", "date", "date", R), F("Due", "due", "date", R), sel("Status", "status", "Draft,Sent,Paid,Overdue")] },
  employees: { t: "Employees", s: "employee", f: [F("Employee", "name", "text", R), sel("Job", "job", "Cashier,Inventory,CCTV operator,Manager,Accountant,Other"), ref("Branch", "branch", "branches"), F("Phone", "phone", "tel", C), F("Joined", "joined", "date", C), sel("Status", "status", "Active,On leave,Left")] },
  attendance: { t: "Attendance", s: "attendance entry", f: [F("Date", "date", "date", R), ref("Employee", "emp", "employees"), F("In", "tin", "time", C), F("Out", "tout", "time", C), sel("Status", "status", "Present,Late,Absent,On leave")] },
  expenses: { t: "Expenses", s: "expense", f: [F("Date", "date", "date", R), sel("Category", "cat", "Rent,Payroll,Utilities,Marketing,Repairs,Fuel and transport,Other"), F("Note", "desc", "text", C), F("Amount", "amount", "money", R), sel("Business", "biz", "Supermarket,CCTV services"), sel("Status", "status", "Paid,Unpaid")] },
  autos: { t: "Automations", s: "automation", f: [F("Name", "name", "text", R), sel("Trigger", "trig", "Low stock,Product expiring,Camera offline,Contract ending,Invoice overdue,Critical event unreviewed"), F("Condition value", "val", "num", { n: "Units for low stock, days for expiry and contracts. Leave 0 for the others." }), sel("Action", "act", "Send notification,Create draft purchase order,Create service ticket"), sel("Approval needed", "appr", "Yes,No"), sel("Status", "status", "On,Off")] },
  users: { t: "Users", s: "user", f: [F("Name", "name", "text", R), F("Email", "email", "email", R), sel("Role", "role", Object.keys(ROLES).join()), F("Access to", "scope", "text", C), sel("Status", "status", "Active,Suspended")] },
  moves: { t: "Stock movements", s: "movement", f: [F("Time", "at", "dt", C), ref("Product", "product", "products"), ref("Branch", "branch", "branches"), F("Change", "qty", "num", C), F("Reason", "reason", "text", { c: 1 }), F("By", "by", "text", C)] },
};
const show = (f, r) => { const v = r[f.k]; if (v === "" || v == null) return ""; return f.t == "money" ? mon(+v) : f.t == "num" ? n0(+v) : f.t == "date" ? fd(v) : f.t == "dt" ? ft(v) : f.t == "ref" ? nm(f.m, v) : String(v); };
const cell = (f, r) => f.t == "sel" && (PM[r[f.k]]) && !["job", "cat"].includes(f.k) ? pill(r[f.k]) : esc(show(f, r));

/* ---------- tables ---------- */
const TS = {}, TB = {};
const cols = m => MODS[m].f.filter(f => f.c).map(f => ({ l: f.l, r: f.t == "money" || f.t == "num", h: r => cell(f, r), s: r => f.t == "ref" ? nm(f.m, r[f.k]) : f.t == "money" || f.t == "num" ? +r[f.k] || 0 : r[f.k] ?? "" }));
function table(id, o) { // o: m module, rows(), cols, acts(r), add, sort, open, filters
  TB[id] = o; const m = MODS[o.m], s = TS[id] ||= { q: "", f: {}, p: 0, k: o.sort?.[0] ?? 0, d: o.sort?.[1] ?? 1 };
  const fl = o.filters || (m ? m.f.filter(f => f.f).map(f => ({ k: f.k, l: f.l, o: f.t == "ref" ? all(f.m).map(r => [r.id, r.name || r.title]) : f.o.map(x => [x, x]) })) : []);
  return `<div class="tb"><input id="q-${id}" type="search" placeholder="Search" aria-label="Search this table" data-q="${id}" value="${esc(s.q)}">${fl.slice(0, 3).map(f => `<select data-f="${id}|${f.k}" aria-label="${esc(f.l)}"><option value="">${esc(f.l)}: all</option>${f.o.map(([v, l]) => `<option value="${esc(v)}" ${s.f[f.k] == v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`).join("")}<span class="sp"></span>${btn("Export CSV", "csv|" + id, "", "down")}${o.add !== 0 && m && canW(o.m) ? btn("Add " + m.s, o.add || `form|${o.m}`, "p", "plus") : ""}</div><div id="t-${id}">${body(id)}</div>`;
}
function rowsOf(id) {
  const o = TB[id], s = TS[id], q = s.q.toLowerCase(), c = o.cols || (o.cols = cols(o.m));
  let a = o.rows ? o.rows() : all(o.m).slice();
  a = a.filter(r => Object.entries(s.f).every(([k, v]) => !v || String(r[k]) == v) && (!q || c.some(x => String(x.s(r)).toLowerCase().includes(q)) || [r.barcode, r.sku, r.email, r.addr].some(x => x && String(x).toLowerCase().includes(q))));
  const f = c[s.k]?.s; if (f) a = [...a].sort((x, y) => { const p = f(x), n = f(y); return (typeof p == "number" && typeof n == "number" ? p - n : String(p).localeCompare(String(n), "en", { numeric: true })) * s.d; });
  return a;
}
function body(id) {
  const o = TB[id], s = TS[id], a = rowsOf(id), c = o.cols, N = o.size || 10, pages = Math.max(1, Math.ceil(a.length / N)); s.p = Math.min(s.p, pages - 1);
  if (!a.length) return none(s.q || Object.values(s.f).some(Boolean) ? "No matches" : "Nothing here yet", s.q ? "Try another word or clear the filters." : MODS[o.m] && canW(o.m) && o.add !== 0 ? "Add the first " + MODS[o.m].s + " to get started." : "");
  const act = o.menu !== 0;
  return `<div class="tw"><table class="st"><thead><tr>${c.map((x, i) => `<th class="${x.r ? "r" : ""}" aria-sort="${s.k == i ? s.d > 0 ? "ascending" : "descending" : "none"}"><button data-a="sort|${id}|${i}">${esc(x.l)}${s.k == i ? s.d > 0 ? " ↑" : " ↓" : ""}</button></th>`).join("")}${act ? `<th><span class="sr">Actions</span></th>` : ""}</tr></thead><tbody>${a.slice(s.p * N, s.p * N + N).map(r => `<tr>${c.map((x, i) => { const h = x.h(r); return `<td data-l="${esc(x.l)}" class="${x.r ? "r" : ""}">${i || o.open === 0 ? h || "<span class='mut'>None</span>" : h.includes("data-a") || h.includes("<a ") ? h : `<button class="lk" data-a="${o.open || "view|" + o.m}|${esc(r.id)}">${h}</button>`}</td>`; }).join("")}${act ? `<td class="ac r"><button class="ib" style="width:36px;height:36px" data-a="rowmenu|${id}|${esc(r.id)}" aria-label="Actions">${ico("dots")}</button></td>` : ""}</tr>`).join("")}</tbody></table></div><div class="pg"><span>${n0(s.p * N + 1)} to ${n0(Math.min(a.length, s.p * N + N))} of ${n0(a.length)}</span><button class="btn s" data-a="page|${id}|-1" ${s.p ? "" : "disabled"}>Previous</button><button class="btn s" data-a="page|${id}|1" ${s.p < pages - 1 ? "" : "disabled"}>Next</button></div>`;
}
const redraw = id => { const e = $("#t-" + id); if (e) e.innerHTML = body(id); };

/* ---------- forms ---------- */
const nextNo = m => MODS[m].no + (Math.max(100, ...all(m).map(r => +String(r.no).replace(/\D/g, "") || 0)) + 1);
let FM = {};
function form(m, id, preset = {}) {
  if (!canW(m)) return toast("Your current role cannot change " + MODS[m].t.toLowerCase() + ".");
  const M = MODS[m], r = id ? { ...get(m, id) } : { ...preset }; FM = { m, id, r };
  const one = f => {
    const v = r[f.k] ?? (id ? "" : f.t == "date" && f.r ? ago(0) : f.t == "dt" && f.r ? stamp() : f.t == "sel" && f.r ? f.o[0] : ""), at = `id="f-${f.k}" name="${f.k}" ${f.r ? "required" : ""}`;
    if (f.t == "no") return "";
    const inp = f.t == "sel" ? `<select ${at}>${f.r ? "" : "<option></option>"}${f.o.map(o => `<option ${o == v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`
      : f.t == "ref" ? `<select ${at}><option value="">${f.r ? "Choose" : "None"}</option>${all(f.m).map(x => `<option value="${esc(x.id)}" ${x.id == v ? "selected" : ""}>${esc(x.name || x.title)}</option>`).join("")}</select>`
        : f.t == "area" ? `<textarea ${at}>${esc(v)}</textarea>` : f.t == "img" ? `<input type="file" accept="image/*" id="f-${f.k}" data-img="${f.k}">`
          : `<input ${at} type="${{ money: "number", num: "number", date: "date", dt: "datetime-local", time: "time", email: "email", tel: "tel", pw: "password" }[f.t] || "text"}" ${f.t == "money" ? 'step="0.01" min="0"' : f.t == "num" ? 'step="any" min="0"' : ""} value="${esc(v)}" ${f.t == "pw" ? 'autocomplete="new-password"' : ""}>`;
    return `<label class="${f.t == "area" ? "w" : ""}">${esc(f.l)}${f.r ? "" : " (optional)"}${inp}${f.n ? `<small>${esc(f.n)}</small>` : ""}<em data-e="${f.k}"></em></label>`;
  };
  modal((id ? "Edit " : "Add ") + M.s, `<form id="form" novalidate><div class="ff">${M.f.map(one).join("")}</div><footer><button type="button" class="btn" data-a="close">Cancel</button><button class="btn p">Save</button></footer></form>`);
}
function submitForm(el) {
  const { m, id, r } = FM, M = MODS[m], d = new FormData(el); let bad;
  for (const f of M.f) {
    if (f.t == "no" || f.t == "img") continue;
    let v = String(d.get(f.k) ?? "").trim(), e = "";
    if ((f.r || f.rn && !id) && v === "") e = "Fill this in";
    else if (f.t == "pw" && v && v.length < 10) e = "Use at least 10 characters";
    else if (v && (f.t == "money" || f.t == "num")) { v = +v; if (!(v >= 0)) e = "Enter a number of 0 or more"; }
    else if (v && f.t == "email" && !/^\S+@\S+\.\S+$/.test(v)) e = "Enter a full email address";
    else if (v && f.t == "ip" && !(/^(\d{1,3}\.){3}\d{1,3}$/.test(v) && v.split(".").every(x => +x < 256))) e = "Enter an address such as 192.168.1.20";
    if (!e && f.u && all(m).some(x => x.id != id && String(x[f.k]).toLowerCase() == String(v).toLowerCase())) e = "Another " + M.s + " already uses this";
    if (!e && m == "transfers" && f.k == "to" && v == d.get("from")) e = "Choose a different branch";
    if (!e && f.k == "end" && v < d.get("start")) e = "End must be after the start";
    $(`[data-e="${f.k}"]`, el).textContent = e; if (e && !bad) bad = $("#f-" + f.k); r[f.k] = v;
  }
  if (bad) return bad.focus();
  if (!id) { r.id = uid(); if (M.no) r.no = nextNo(m); if (m == "products") r.st = {}; if (m == "events") r.notes = []; }
  put(m, r); if (!M.nolog) log(`${id ? "Updated" : "Added"} ${M.s}: ${r.name || r.title || r.no || show(M.f[0], r)}`);
  shut(); toast("Saved"); refresh();
}
function shrink(file) { return new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image; i.onload = () => { const c = document.createElement("canvas"), k = Math.min(1, 120 / Math.max(i.width, i.height)); c.width = i.width * k; c.height = i.height * k; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL("image/jpeg", .75)); }; i.onerror = no; i.src = u; }); }

/* ---------- exports ---------- */
let dl = null, dlReady = false;
async function saveFile(filename, data) { if (!dl) return toast(dlReady ? "Downloads are not available in this view. Open the app from claude.ai to export." : "Still starting up. Try again in a moment."); try { await dl.save({ filename, data }); toast("Saved " + filename); } catch (e) { if (e?.code != "declined") toast("The file was not saved."); } }
const csvOf = (h, rows) => "\ufeff" + [h, ...rows].map(r => r.map(v => { v = String(v ?? ""); if (/^[=+@]/.test(v) || /^-[^\d]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }).join(",")).join("\r\n");
const libs = {}; const lib = u => libs[u] ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = window.SELF ? "/vendor/" + u.split("/").pop() : "https://cdn.jsdelivr.net/npm/" + u; s.onload = ok; s.onerror = () => { delete libs[u]; no(new Error("load")); }; document.head.append(s); });
const xl = () => lib("xlsx@0.18.5/dist/xlsx.full.min.js");
async function exportAs(kind, title, h, rows) {
  const file = slug(title) + "-" + ago(0), note = cfg().demo ? "Includes demo data. " : "";
  try {
    if (kind == "csv") return saveFile(file + ".csv", csvOf(h, rows));
    toast("Preparing the file");
    if (kind == "xlsx") { await xl(); const ws = XLSX.utils.aoa_to_sheet([h, ...rows]); ws["!cols"] = h.map((x, i) => ({ wch: Math.min(40, Math.max(x.length, ...rows.slice(0, 100).map(r => String(r[i] ?? "").length)) + 2) })); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Report"); return saveFile(file + ".xlsx", new Blob([XLSX.write(wb, { type: "array", bookType: "xlsx" })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })); }
    await lib("jspdf@2.5.1/dist/jspdf.umd.min.js"); await lib("jspdf-autotable@3.5.31/dist/jspdf.plugin.autotable.min.js");
    const p = new jspdf.jsPDF({ orientation: h.length > 6 ? "landscape" : "portrait" }); p.setFontSize(17); p.text(title, 14, 18); p.setFontSize(10); p.setTextColor(90); p.text(`${note}${span().text}. Generated ${ft(stamp())}`, 14, 25);
    p.autoTable({ head: [h], body: rows.map(r => r.map(v => typeof v == "number" ? nf.format(v) : String(v ?? ""))), startY: 31, styles: { fontSize: 8.5 }, headStyles: { fillColor: [18, 28, 49] } });
    return saveFile(file + ".pdf", p.output("blob"));
  } catch { toast("The file could not be made. Check your connection and try again."); }
}
