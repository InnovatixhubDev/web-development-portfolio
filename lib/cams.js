"use strict";
/* Turns each RTSP camera into HLS with ffmpeg, only while someone is watching. The RTSP address never leaves the server. */
const { spawn } = require("child_process"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const FF = process.env.FFMPEG || "ffmpeg", MAX = +process.env.MAX_STREAMS || 16;
module.exports = ({ dir, db, secret }) => {
  const live = new Map(); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const stop = id => { const s = live.get(id); if (!s) return; live.delete(id); s.p.kill("SIGKILL"); fs.rm(s.dir, { recursive: true, force: true }, () => { }); };
  async function start(id) {
    const had = live.get(id); if (had) { had.seen = Date.now(); return had; }
    const c = (await db.q("select url, transcode from streams where camera=$1", [id]))[0]; if (!c) return null; if (live.get(id)) return live.get(id);
    if (live.size >= MAX) { const old = [...live].sort((a, b) => a[1].seen - b[1].seen)[0]; if (Date.now() - old[1].seen < 15000) throw new Error("Too many cameras are being watched at once"); stop(old[0]); }
    const d = path.join(dir, crypto.randomBytes(8).toString("hex")); fs.mkdirSync(d);
    const enc = c.transcode ? ["-c:v", "libx264", "-preset", "veryfast", "-tune", "zerolatency", "-pix_fmt", "yuv420p", "-vf", "scale='min(1280,iw)':-2", "-g", "50", "-b:v", "1500k"] : ["-c:v", "copy"];
    const p = spawn(FF, ["-nostdin", "-loglevel", "error", "-rtsp_transport", "tcp", "-timeout", "15000000", "-i", secret.open(c.url), "-an", ...enc, "-f", "hls", "-hls_time", "2", "-hls_list_size", "5", "-hls_flags", "delete_segments+omit_endlist+independent_segments", "-hls_segment_filename", path.join(d, "s%d.ts"), path.join(d, "index.m3u8")], { stdio: ["ignore", "ignore", "ignore"] });
    const s = { p, dir: d, seen: Date.now(), dead: false }; live.set(id, s); const end = () => { s.dead = true; if (live.get(id) === s) stop(id); }; p.on("exit", end); p.on("error", end); return s;
  }
  async function file(id, name) { if (!/^(index\.m3u8|s\d+\.ts)$/.test(name)) return null; const s = name == "index.m3u8" ? await start(id) : live.get(id); if (!s) return null; s.seen = Date.now(); const f = path.join(s.dir, name); if (name == "index.m3u8") for (let i = 0; i < 100 && !fs.existsSync(f) && !s.dead; i++) await new Promise(r => setTimeout(r, 200)); return fs.existsSync(f) ? f : null; }
  setInterval(() => { for (const [id, s] of live) if (Date.now() - s.seen > 60000) stop(id); }, 10000).unref();
  const probe = url => new Promise(ok => { const p = spawn(FF, ["-nostdin", "-loglevel", "error", "-rtsp_transport", "tcp", "-timeout", "8000000", "-i", url, "-an", "-frames:v", "1", "-f", "null", "-"], { stdio: "ignore" }), t = setTimeout(() => p.kill("SIGKILL"), 20000); p.on("exit", c => { clearTimeout(t); ok(c === 0); }); p.on("error", () => { clearTimeout(t); ok(null); }); });
  async function check() { const o = {}, L = await db.q("select camera, url from streams"); for (let i = 0; i < L.length; i += 4) await Promise.all(L.slice(i, i + 4).map(async c => { const l = live.get(c.camera); o[c.camera] = l && fs.existsSync(path.join(l.dir, "index.m3u8")) ? true : await probe(secret.open(c.url)); })); return o; }
  return { file, check, stop, stopAll: () => [...live.keys()].forEach(stop) };
};
