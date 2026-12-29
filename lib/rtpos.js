"use strict";
/* Brings figures in from RT POS: 1) an API on a timer, 2) CSV files dropped in the inbox folder, 3) data pushed to /api/ingest. */
const fs = require("fs"), path = require("path");
const flat = (o, p = "", r = {}) => { for (const k in o) { const v = o[k]; if (v && typeof v == "object" && !Array.isArray(v)) flat(v, p + k + ".", r); else if (!Array.isArray(v)) r[p + k] = v ?? ""; } return r; };
function findRows(j, at) { if (at) { const v = at.split(".").reduce((o, k) => o?.[k], j); if (!Array.isArray(v)) throw new Error(`There is no list at "${at}" in the reply`); return v; } if (Array.isArray(j)) return j; for (const k in j || {}) if (Array.isArray(j[k])) return j[k]; for (const k in j || {}) if (j[k] && typeof j[k] == "object") try { return findRows(j[k]); } catch { } throw new Error("No list of rows was found in the reply"); }
function toTable(list) { const o = list.map(x => Array.isArray(x) ? { ...x } : flat(x)), h = [...new Set(o.flatMap(Object.keys))]; return { h, rows: o.map(r => h.map(k => String(r[k] ?? ""))) }; }
module.exports = ({ api, apply, secret, db }) => {
  function fromCsv(text, mod) { const R = api.parseCsv(text).filter(r => r.some(c => String(c).trim())); if (R.length < 2) throw new Error("The file has no rows"); const score = r => Object.keys(api.guess(mod, r)).length; let b = 0; R.slice(0, 12).forEach((r, i) => { if (score(r) > score(R[b])) b = i; }); return { h: R[b].map(x => String(x).trim()), rows: R.slice(b + 1) }; }
  function parse(text, mod, at) { const t = text.trim(); return /^[[{]/.test(t) ? toTable(findRows(JSON.parse(t), at)) : fromCsv(text, mod); }
  async function fetchAll(c, mod, a, b, onlyFirst) {
    const url = c[mod + "Url"]; let h = [], rows = [], prev = "";
    for (let p = 1; p <= 200; p++) {
      const u = url.replaceAll("{from}", a).replaceAll("{to}", b).replaceAll("{page}", p), H = { accept: "application/json, text/csv" }; if (c.header && c.secret) H[c.header] = secret.open(c.secret);
      const r = await fetch(u, { headers: H, redirect: "error", signal: AbortSignal.timeout(60000) }).catch(e => { throw new Error("RT POS could not be reached: " + (e.cause?.code || e.cause?.message || e.message)); });
      const text = await r.text(); if (!r.ok) throw new Error(`RT POS answered with status ${r.status}${[401, 403].includes(r.status) ? ". Check the API key" : ""}`);
      if (text === prev) break; prev = text; let t; try { t = parse(text, mod, c[mod + "Path"]); } catch (e) { if (p > 1) break; throw e; }
      if (!t.rows.length) break; if (p == 1) h = t.h; t.h.forEach(k => { if (!h.includes(k)) { h.push(k); rows.forEach(x => x.push("")); } }); rows.push(...t.rows.map(x => h.map(k => { const i = t.h.indexOf(k); return i < 0 ? "" : x[i]; })));
      if (onlyFirst || !url.includes("{page}")) break;
    } return { h, rows };
  }
  function columns(mod, h, names = {}) { const M = api.guess(mod, h); for (const k in names) if (names[k] === "-") delete M[k]; else if (names[k] && h.includes(names[k])) M[k] = h.indexOf(names[k]); const miss = api.IMP[mod].f.filter(x => x[3] && M[x[0]] == null).map(x => x[1]); return { M, miss }; }
  async function note(source, ok, text) { const s = await db.get("syncs", []); s.unshift({ at: api.stamp(), source, ok, text }); await db.set("syncs", s.slice(0, 40)); console.log(`[rtpos] ${source}: ${text}`); }
  async function load(mod, t, names, o, source) {
    const { M, miss } = columns(mod, t.h, names); if (miss.length) throw new Error("Column not found: " + miss.join(", ") + ". Columns in the data: " + t.h.slice(0, 20).join(", "));
    const r = await apply(() => api.sync(mod, t.rows, M, o, source)); if (!r.n) throw new Error(`None of the ${t.rows.length} rows could be used. Check the columns and the date order`);
    await note(source, true, `${r.n} ${mod == "sales" ? "daily totals" : "products"} updated from ${t.rows.length} rows${r.bad ? `, ${r.bad} skipped` : ""}`); return r;
  }
  let busy = false;
  async function run() {
    const c = await db.get("rtpos"); if (!c || busy) return; busy = true;
    try { for (const mod of ["sales", "products"]) if (c[mod + "Url"]) try { const t = await fetchAll(c, mod, api.ago(+c.back || 2), api.ago(0)); if (t.rows.length) await load(mod, t, c[mod + "Map"], { order: c.order, store: c.store, each: c.each }, "API " + mod); else await note("API " + mod, true, "No rows for these dates"); } catch (e) { await note("API " + mod, false, e.message); } } finally { busy = false; }
  }
  async function test(c, mod) { const t = await fetchAll(c, mod, api.ago(+c.back || 2), api.ago(0), true), { M, miss } = columns(mod, t.h, c[mod + "Map"]); return { columns: t.h, rows: t.rows.slice(0, 3), count: t.rows.length, map: Object.fromEntries(Object.entries(M).map(([k, i]) => [k, t.h[i]])), missing: miss }; }
  async function inbox(dir) {
        for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f); let st; try { st = fs.lstatSync(p); } catch { continue; } if (!st.isFile() || !/\.(csv|txt|json)$/i.test(f) || Date.now() - st.mtimeMs < 5000) continue;
      const mod = /product|stock|invent|item/i.test(f) ? "products" : /sale|revenue|daily/i.test(f) ? "sales" : "", c = await db.get("rtpos", {}), to = d => fs.renameSync(p, path.join(dir, d, Date.now() + "-" + f));
      try { if (!mod) throw new Error('Put "sales" or "products" in the file name'); if (st.size > 50e6) throw new Error("The file is larger than 50 MB"); await load(mod, parse(fs.readFileSync(p, "utf8"), mod), c?.[mod + "Map"], { order: c?.order, store: c?.store, each: c?.each }, "File " + f); to("done"); } catch (e) { await note("File " + f, false, e.message); to("failed"); }
    }
  }
  const dirs = dir => ["", "done", "failed"].forEach(s => fs.mkdirSync(path.join(dir, s), { recursive: true }));
  return { dirs, run, test, inbox, load, parse, note };
};
