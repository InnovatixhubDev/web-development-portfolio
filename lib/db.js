"use strict";
/* PostgreSQL when DATABASE_URL is set. Otherwise an embedded PostgreSQL (PGlite) in DATA_DIR, so one Node process is enough. */
const path = require("path"), fs = require("fs");
const SCHEMA = `
create sequence if not exists recs_seq;
create table if not exists recs (key text not null, owner text not null default '', m text not null, id text not null, d jsonb, seq bigint not null, updated timestamptz not null default now(), primary key (key, owner));
create index if not exists recs_by_seq on recs (seq);
create table if not exists users (id text primary key, email text unique not null, name text not null, phone text not null default '', role text not null, status text not null default 'Active', pass text not null, deleted boolean not null default false, seq bigint not null, created timestamptz not null default now());
create table if not exists sessions (token text primary key, user_id text not null references users(id) on delete cascade, expires timestamptz not null);
create table if not exists settings (k text primary key, v jsonb not null);
create table if not exists streams (camera text primary key, url text not null, transcode boolean not null default false);
create table if not exists push_subs (endpoint text primary key, user_id text not null references users(id) on delete cascade, sub jsonb not null);`;
let q, close;
async function open(dir) {
  if (process.env.DATABASE_URL) {
    const { Pool } = require("pg"), pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
    pool.on("error", e => console.error("Database connection lost:", e.message));
    for (let i = 0; ; i++) try { await pool.query("select 1"); break; } catch (e) { if (i > 20) throw e; await new Promise(r => setTimeout(r, 1500)); }
    q = async (s, p) => (await pool.query(s, p)).rows; close = () => pool.end();
    await pool.query(SCHEMA);
  } else {
    const { PGlite } = require("@electric-sql/pglite"), d = path.join(dir, "db"); fs.mkdirSync(d, { recursive: true });
    const lite = await PGlite.create(d); await lite.exec(SCHEMA);
    q = async (s, p) => (await lite.query(s, p)).rows; close = () => lite.close();
  }
}
/* One writer at a time, so change numbers always become visible in order. */
let tail = Promise.resolve();
const locked = f => { const r = tail.then(f); tail = r.catch(() => { }); return r; };
const get = async (k, d = null) => (await q("select v from settings where k=$1", [k]))[0]?.v ?? d;
const set = (k, v) => q("insert into settings(k,v) values($1,$2::jsonb) on conflict (k) do update set v=excluded.v", [k, JSON.stringify(v)]);
module.exports = { open, q: (...a) => q(...a), locked, get, set, close: () => close() };
