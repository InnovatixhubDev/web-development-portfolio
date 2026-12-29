"use strict";
/* Connects the app to this server: live records, downloads, the AI proxy, voice and camera video. */
window.SELF = true;
try { document.documentElement.dataset.app = JSON.parse(localStorage.getItem("bcc-theme")) || "dark"; } catch { }
const call = async (method, url, data) => {
  let r; try { r = await fetch(url, { method, headers: data ? { "content-type": "application/json" } : {}, body: data ? JSON.stringify(data) : undefined }); } catch { throw new Error("The server cannot be reached. Check your connection."); }
  if (r.status == 401 && url != "/api/login") { location.replace("/login"); throw new Error("Please sign in"); }
  const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(j.error || "That did not work"); e.status = r.status; e.code = r.status == 429 ? "rate_limited" : "error"; throw e; } return j;
};
(() => {
  const docs = new Map(); let top = 0, cb, bad, busy = null, again = false;
  const fire = () => cb?.({ metadata: { fromCache: false }, docs: [...docs].map(([id, r]) => ({ id, data: () => r.doc })) });
  async function pull() { if (busy) { again = true; return busy; } busy = (async () => { try { do { again = false; const L = await call("GET", "/api/recs?since=" + top); for (const r of L) { docs.set(r.key, { doc: { m: r.m, id: r.id, d: r.d }, seq: r.seq }); top = Math.max(top, r.seq); } fire(); } while (again); } catch (e) { if (!docs.size) bad?.(e); } finally { busy = null; } })(); return busy; }
  const db = {
    doc: p => { const k = p.split("/")[1]; return { async set(v) { try { const r = await call("PUT", "/api/recs/" + k, { ...v, base: docs.get(k)?.seq || 0 }); if (r.seq > (docs.get(k)?.seq || 0)) docs.set(k, { doc: v, seq: r.seq }); } catch (e) { setTimeout(async () => { await pull(); fire(); }, 50); throw e; } } }; },
    collection: () => ({ onSnapshot(f, e) { cb = f; bad = e; pull(); const s = new EventSource("/api/events"); s.onmessage = pull; s.onopen = pull; setInterval(pull, 60000); addEventListener("online", pull); document.addEventListener("visibilitychange", () => { if (!document.hidden) pull(); }); } }),
  };
  const downloads = { async save({ filename, data }) { const a = document.createElement("a"); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); } };
  async function sample(input, { tools = [], signal, onText } = {}) {
    const msgs = (typeof input == "string" ? [{ role: "user", content: input }] : input).map(m => ({ role: m.role, text: m.content })), T = tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));
    for (let i = 0; i < 9; i++) {
      const r = await call("POST", "/api/ai", { msgs, tools: T }); if (signal?.aborted) throw new Error("stopped"); if (r.text) onText?.({ text: r.text }); if (!r.calls.length) return { text: r.text, truncated: r.truncated };
      const results = []; for (const c of r.calls) { let out; try { out = await tools.find(t => t.name == c.name).execute(c.input); } catch (e) { out = { error: e.message }; } results.push({ id: c.id, content: JSON.stringify(out).slice(0, 60000) }); } msgs.push({ role: "assistant", text: r.text, calls: r.calls }, { role: "tool", results });
    } throw new Error("Too many steps");
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function dictation() { let P, F, S, r; return { onPartial: f => P = f, onFinal: f => F = f, onState: f => S = f, start: () => new Promise((ok, no) => { r = new SR; r.continuous = true; r.interimResults = true; r.lang = navigator.language || "en-US"; r.onstart = () => { S({ state: "listening" }); ok(); }; r.onresult = e => { let p = ""; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) F({ text: t }); else p += t; } if (p) P({ text: p }); }; r.onerror = e => no({ code: e.error == "not-allowed" ? "not_granted" : e.error }); r.onend = () => S({ state: "idle" }); r.start(); }), stop: async () => r?.stop() }; }
  window.claude = { use: async n => n == "db" ? db : n == "downloads" ? downloads : n == "sample" ? (window.FEAT?.ai ? sample : null) : n == "dictation" && SR ? dictation() : null };
})();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => { });
