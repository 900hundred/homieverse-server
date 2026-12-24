// HOMIEVERSE server v4: accounts, cloud saves, matchmaking, ranked, friends, invites, friend codes, player profiles, gifts and the store.
// The coin store stays closed until a secret called STRIPE_KEY is added in Cloudflare. Never write the key in this file.
// Runs on Cloudflare Workers with one Durable Object. Fights themselves run phone to phone.
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...CORS } });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' };
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
const rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 };
const ALPH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', mkCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map(v => ALPH[v % ALPH.length]).join('');
const now = () => Date.now(), DAY = 864e5;
// what the store sells. Prices are in cents and only ever come from here, never from the phone
const PACKS = { c4: [4000, 249], c10: [10000, 499], c22: [22500, 999], c50: [50000, 1999] }, PASS = ['pass', 499];

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const h = new Request(req), cf = req.cf || {};
    // where the player is (rough), so the server can pair people who are close
    h.headers.set('x-hv-lat', cf.latitude ?? ''); h.headers.set('x-hv-lon', cf.longitude ?? ''); h.headers.set('x-hv-reg', cf.continent ?? '');
    h.headers.set('x-hv-ip', req.headers.get('cf-connecting-ip') || '0');
    return env.HUB.get(env.HUB.idFromName('hub')).fetch(h);
  }
};

export class Hub {
  constructor(state, env) {
    this.env = env || {};
    this.sql = state.storage.sql; this.peers = new Map(); this.queue = new Map(); this.matches = new Map(); this.hits = new Map(); this.live = new Map(); this.tick = null;
    const q = s => this.sql.exec(s);
    q('CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,low TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,pass TEXT NOT NULL,save TEXT,rev INTEGER DEFAULT 0,r INTEGER DEFAULT 1000,peak INTEGER DEFAULT 1000,w INTEGER DEFAULT 0,l INTEGER DEFAULT 0,flags INTEGER DEFAULT 0,made INTEGER,seen INTEGER)');
    q('CREATE TABLE IF NOT EXISTS tokens(t TEXT PRIMARY KEY,u TEXT NOT NULL,ex INTEGER NOT NULL)');
    q('CREATE INDEX IF NOT EXISTS ur ON users(r DESC)');
    // v2: rank points, win streaks, player ids and friends. Old accounts keep everything
    for (const c of ['rp INTEGER', 'ws INTEGER DEFAULT 0', 'pid TEXT', 'lv INTEGER DEFAULT 1', 'ch INTEGER DEFAULT 0', 'tt TEXT']) try { q('ALTER TABLE users ADD COLUMN ' + c) } catch (e) { }
    q('UPDATE users SET rp=MAX(0,w*30-l*8) WHERE rp IS NULL'); q('CREATE UNIQUE INDEX IF NOT EXISTS up ON users(pid)'); q('CREATE INDEX IF NOT EXISTS urp ON users(rp DESC)');
    q('CREATE TABLE IF NOT EXISTS fr(a TEXT NOT NULL,b TEXT NOT NULL,st INTEGER NOT NULL,t INTEGER NOT NULL,PRIMARY KEY(a,b))'); q('CREATE INDEX IF NOT EXISTS frb ON fr(b)');
    // v3: one row for each checkout. open, paid, back (refunded or disputed) or gone (never finished)
    q('CREATE TABLE IF NOT EXISTS buys(sid TEXT PRIMARY KEY,u TEXT NOT NULL,pack TEXT NOT NULL,coins INTEGER NOT NULL,cents INTEGER NOT NULL,st TEXT NOT NULL,t INTEGER NOT NULL,chk INTEGER DEFAULT 0)'); q('CREATE INDEX IF NOT EXISTS bu ON buys(u)');
    // v4: what somebody shows on their profile, and presents waiting to be opened
    try { q('ALTER TABLE users ADD COLUMN pf TEXT') } catch (e) { }
    q('CREATE TABLE IF NOT EXISTS gifts(id TEXT PRIMARY KEY,a TEXT NOT NULL,b TEXT NOT NULL,n TEXT NOT NULL,k TEXT NOT NULL,i TEXT NOT NULL,p INTEGER NOT NULL,t INTEGER NOT NULL,got INTEGER DEFAULT 0)'); q('CREATE INDEX IF NOT EXISTS gb ON gifts(b,got)');
  }
  one(s, ...a) { return this.sql.exec(s, ...a).toArray()[0] }
  // n tries per window for each address, so nobody can guess passwords or flood sign ups
  limit(k, n, ms) { const t = now(); if (this.hits.size > 5000) for (const [i, v] of this.hits) if (v.t < t) this.hits.delete(i); const v = this.hits.get(k); if (!v || v.t < t) { this.hits.set(k, { n: 1, t: t + ms }); return true } return ++v.n <= n }
  pub(u) { return { id: u.id, name: u.name, r: u.r, rp: u.rp || 0, ws: u.ws || 0, pid: u.pid || '', peak: u.peak, w: u.w, l: u.l, cb: this.bought(u.id), pp: this.hasPass(u.id) } }
  // ---------- coin store
  key() { const k = String(this.env.STRIPE_KEY || '').trim(); return /^(sk|rk)_(test|live)_/.test(k) ? k : '' }
  bought(id) { return this.one("SELECT COALESCE(SUM(coins),0) n FROM buys WHERE u=? AND st='paid'", id).n }
  hasPass(id) { return this.one("SELECT COUNT(*) n FROM buys WHERE u=? AND pack='pass' AND st='paid'", id).n ? 1 : 0 }
  store() { const k = this.key(); return { on: k ? 1 : 0, test: /_test_/.test(k) ? 1 : 0, packs: Object.entries(PACKS).map(([id, [c, p]]) => ({ id, c, p })), pass: PASS[1] } }
  async stripe(path, form) {
    const h = { authorization: 'Bearer ' + this.key() }; if (form) { h['content-type'] = 'application/x-www-form-urlencoded'; h['idempotency-key'] = rnd(16) }
    const r = await fetch((this.env.STRIPE_API || 'https://api.stripe.com') + path, { method: form ? 'POST' : 'GET', headers: h, body: form ? new URLSearchParams(form).toString() : undefined }); let j = {}; try { j = await r.json() } catch (e) { } return { ok: r.ok, code: r.status, j }
  }
  async buy(me, b, origin) {
    if (!this.key()) return J({ e: 'The coin store is not open yet' }, 400); const ps = b.pack === PASS[0], p = ps ? [0, PASS[1]] : Object.hasOwn(PACKS, b.pack) ? PACKS[b.pack] : null; if (!p) return J({ e: 'Pick a pack' }, 400); if (b.ok !== 1) return J({ e: 'Confirm your age first' }, 400); if (ps && this.hasPass(me.id)) return J({ e: 'You already have the premium pass' }, 400);
    if (!this.limit('b' + me.id, 12, 36e5)) return J({ e: 'Too many tries. Wait a little' }, 429);
    let back; try { back = new URL(String(b.back || '')) } catch (e) { } if (!back || back.origin !== origin || !(back.protocol === 'https:' || back.hostname === 'localhost')) return J({ e: 'Open the game on its own site to buy coins' }, 400); const base = back.origin + back.pathname;
    const r = await this.stripe('/v1/checkout/sessions', { mode: 'payment', 'payment_method_types[0]': 'card', client_reference_id: me.id, 'metadata[u]': me.id, 'metadata[pack]': b.pack, 'metadata[name]': me.name, 'payment_intent_data[metadata][u]': me.id, 'payment_intent_data[metadata][name]': me.name, 'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'usd', 'line_items[0][price_data][unit_amount]': String(p[1]), 'line_items[0][price_data][product_data][name]': ps ? 'HOMIEVERSE Premium Homie Pass' : 'HOMIEVERSE ' + p[0].toLocaleString('en-US') + ' coins', 'line_items[0][price_data][product_data][description]': (ps ? 'Premium rewards for ' : 'In-game coins for ') + me.name, success_url: base + '?paid=1', cancel_url: base + '?paid=0' });
    if (!r.ok || !r.j.id || !/^https:\/\//.test(r.j.url || '')) return J({ e: 'Stripe said no. Try again in a minute' }, 502);
    this.sql.exec("INSERT INTO buys(sid,u,pack,coins,cents,st,t) VALUES(?,?,?,?,?,'open',?)", r.j.id, me.id, b.pack, p[0], p[1], now()); return J({ ok: 1, url: r.j.url });
  }
  // asks Stripe itself whether a checkout was paid. The phone is never trusted about money
  async settleBuys(me) {
    if (!this.key()) return; const t = now(), L = this.sql.exec("SELECT * FROM buys WHERE u=? AND (st='open' AND chk<? OR st='paid' AND chk<? AND t>?) ORDER BY t DESC LIMIT 6", me.id, t - 1500, t - DAY, t - 120 * DAY).toArray();
    for (const x of L) {
      this.sql.exec('UPDATE buys SET chk=? WHERE sid=?', t, x.sid); const r = await this.stripe('/v1/checkout/sessions/' + encodeURIComponent(x.sid) + '?expand[]=payment_intent.latest_charge').catch(() => ({ ok: 0 })); if (!r.ok) continue;
      const s = r.j, ch = s.payment_intent && s.payment_intent.latest_charge, back = ch && (ch.refunded || ch.disputed); if (s.client_reference_id !== me.id || s.amount_total !== x.cents || s.currency !== 'usd') continue;
      const st = back ? 'back' : s.payment_status === 'paid' ? 'paid' : s.status === 'expired' ? 'gone' : x.st; if (st !== x.st) { this.sql.exec('UPDATE buys SET st=? WHERE sid=?', st, x.sid); this.push(me.id, { k: 'coins', n: this.bought(me.id), pp: this.hasPass(me.id) }) }
    }
  }
  // what other players may see
  card(u) { const v = this.live.get(u.id); return { pid: u.pid, name: u.name, rp: u.rp || 0, lv: u.lv || 1, ch: u.ch || 0, tt: u.tt || '', w: u.w, l: u.l, on: v ? v.st : '' } }
  // profile text from a phone: only short plain ids and numbers get through
  okPf(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null; const id = x => typeof x === 'string' && /^[A-Za-z0-9_]{1,14}$/.test(x) ? x : '', num = x => { x = Math.round(+x); return isFinite(x) ? Math.min(1e9, Math.max(0, x)) : 0 }, o = {};
    for (const k of ['idl', 'scs', 'lb', 'ru', 'sb']) o[k] = id(v[k]); o.o = Math.min(9, num(v.o)); o.pp = v.pp ? 1 : 0; o.tk = (Array.isArray(v.tk) ? v.tk : []).slice(0, 3).map(q => Array.isArray(q) ? [id(q[0]), num(q[1])] : null).filter(q => q && q[0]); o.bd = (Array.isArray(v.bd) ? v.bd : []).slice(0, 3).map(id).filter(Boolean);
    o.st = {}; for (const m of ['on', 'rk']) if (Array.isArray(v.st && v.st[m])) o.st[m] = v.st[m].slice(0, 7).map(num); const s = JSON.stringify(o); return s.length <= 900 ? s : null
  }
  prof(u) { let pf = null; try { pf = JSON.parse(u.pf || 'null') } catch (e) { } return { ...this.card(u), ws: u.ws || 0, pf, place: u.w + u.l > 0 ? this.one('SELECT COUNT(*) n FROM users WHERE w+l>0 AND (rp>? OR rp=? AND w>?)', u.rp || 0, u.rp || 0, u.w).n + 1 : 0 } }
  gifts(id) { return this.sql.exec('SELECT id,n,k,i,p FROM gifts WHERE b=? AND got=0 ORDER BY t LIMIT 20', id).toArray() }
  push(id, o) { const v = this.live.get(id); if (!v) return false; try { v.ws.send(JSON.stringify(o)); return true } catch (e) { return false } }
  friends(id) { return this.sql.exec('SELECT u.* FROM fr JOIN users u ON u.id=fr.b WHERE fr.a=? AND fr.st=1 ORDER BY u.name', id).toArray() }
  asks(id) { return this.sql.exec('SELECT u.* FROM fr JOIN users u ON u.id=fr.a WHERE fr.b=? AND fr.st=0 ORDER BY fr.t DESC LIMIT 30', id).toArray() }
  book(id) { return { f: this.friends(id).map(u => this.card(u)), q: this.asks(id).map(u => this.card(u)), s: this.sql.exec('SELECT u.* FROM fr JOIN users u ON u.id=fr.b WHERE fr.a=? AND fr.st=0', id).toArray().map(u => ({ pid: u.pid, name: u.name })) } }
  tellBook(id) { if (this.live.has(id)) this.push(id, { k: 'book', ...this.book(id) }) }
  tellOn(id) { const u = this.one('SELECT * FROM users WHERE id=?', id); if (u) for (const f of this.friends(id)) this.push(f.id, { k: 'on', c: this.card(u) }) }
  // every account has one player id and nobody can take somebody else's
  setPid(me, want) {
    if (me.pid && (!want || want === me.pid)) return me.pid; let p = want; const ok = v => typeof v === 'string' && /^[A-Z0-9]{8}$/.test(v), taken = v => this.one('SELECT id FROM users WHERE pid=? AND id<>?', v, me.id);
    if (me.pid) return me.pid; if (!ok(p) || taken(p)) do p = [...crypto.getRandomValues(new Uint8Array(8))].map(v => ALPH[v % ALPH.length]).join(''); while (taken(p));
    this.sql.exec('UPDATE users SET pid=? WHERE id=?', p, me.id); me.pid = p; return p
  }
  about(me, b) { const lv = Math.min(200, Math.max(1, b.lv | 0)), ch = Math.min(20, Math.max(0, b.ch | 0)), tt = typeof b.tt === 'string' ? b.tt.replace(/[^A-Z0-9 .'!-]/g, '').slice(0, 24) : ''; if (b.lv != null && (lv !== me.lv || ch !== me.ch || tt !== (me.tt || ''))) this.sql.exec('UPDATE users SET lv=?,ch=?,tt=? WHERE id=?', lv, ch, tt, me.id); if (b.pf) { const s = this.okPf(b.pf); if (s && s !== me.pf) this.sql.exec('UPDATE users SET pf=? WHERE id=?', s, me.id) } }
  async user(tok) { if (typeof tok !== 'string' || !/^[0-9a-f]{48}$/.test(tok)) return null; const t = this.one('SELECT * FROM tokens WHERE t=?', await sha(tok)); if (!t || t.ex < now()) return null; return this.one('SELECT * FROM users WHERE id=?', t.u) }
  async login(u) { const tok = rnd(24); this.sql.exec('INSERT INTO tokens(t,u,ex) VALUES(?,?,?)', await sha(tok), u.id, now() + 180 * DAY); this.sql.exec('DELETE FROM tokens WHERE ex<?', now()); this.sql.exec('UPDATE users SET seen=? WHERE id=?', now(), u.id); return tok }

  async fetch(req) {
    const u = new URL(req.url), p = u.pathname, ip = req.headers.get('x-hv-ip');
    try {
      if (req.headers.get('upgrade') === 'websocket') { const pair = new WebSocketPair(), [c, s] = [pair[0], pair[1]]; s.accept(); if (p === '/peerjs') this.signal(s, u); else if (p === '/queue') await this.join(s, u, req); else if (p === '/live') await this.enter(s, u); else s.close(1008, 'no'); return new Response(null, { status: 101, webSocket: c }) }
      if (req.method === 'GET') {
        if (p === '/') return J({ ok: 1, game: 'HOMIEVERSE', v: 4, store: this.store().on, online: this.live.size, waiting: this.queue.size, fighting: this.matches.size });
        if (p === '/top') return J({ v: 2, top: this.board(), n: this.one('SELECT COUNT(*) n FROM users WHERE w+l>0').n });
        if (p === '/shop') return J({ ok: 1, ...this.store() });
        return J({ e: 'not found' }, 404);
      }
      const raw = await req.text(); if (raw.length > 20000) return J({ e: 'Too big' }, 413);
      const b = JSON.parse(raw || '{}');
      if (p === '/signup') {
        if (!this.limit('s' + ip, 5, 36e5)) return J({ e: 'Too many new accounts from here. Try later' }, 429);
        const name = String(b.u || '').trim(); if (!/^[A-Za-z0-9_.]{3,12}$/.test(name)) return J({ e: 'Names are 3 to 12 letters, numbers, _ or .' }, 400);
        if (!/^[0-9a-f]{64}$/.test(b.k || '')) return J({ e: 'Bad password' }, 400);
        if (this.one('SELECT id FROM users WHERE low=?', name.toLowerCase())) return J({ e: 'That name is taken' }, 409);
        const salt = rnd(16), id = rnd(8), pass = await sha(salt + b.k);
        // checked again because hashing gave other requests a turn
        if (this.one('SELECT id FROM users WHERE low=?', name.toLowerCase())) return J({ e: 'That name is taken' }, 409);
        this.sql.exec('INSERT INTO users(id,name,low,salt,pass,save,rev,made,seen) VALUES(?,?,?,?,?,?,1,?,?)', id, name, name.toLowerCase(), salt, pass, this.okSave(b.save) ? b.save : null, now(), now());
        const x = this.one('SELECT * FROM users WHERE id=?', id); return J({ ok: 1, t: await this.login(x), me: this.pub(x), rev: 1 });
      }
      if (p === '/login') {
        const low = String(b.u || '').trim().toLowerCase().slice(0, 12); if (!this.limit('l' + ip, 12, 9e5) || !this.limit('n' + low, 12, 9e5)) return J({ e: 'Too many tries. Wait 15 minutes' }, 429);
        const x = this.one('SELECT * FROM users WHERE low=?', low), h = await sha((x ? x.salt : 'none') + String(b.k || '')); if (!x || !same(h, x.pass)) return J({ e: 'Wrong name or password' }, 401);
        return J({ ok: 1, t: await this.login(x), me: this.pub(x), save: x.save, rev: x.rev });
      }
      const me = await this.user(b.t); if (!me) return J({ e: 'Log in again', out: 1 }, 401);
      if (p === '/me') { await this.settleBuys(me); this.about(me, b); this.setPid(me, b.pid); return J({ ok: 1, v: 4, me: this.pub(me), gifts: this.gifts(me.id), save: b.rev === me.rev ? undefined : me.save, rev: me.rev }) }
      if (p === '/save') {
        if (!this.okSave(b.save)) return J({ e: 'Bad save' }, 400); if (!this.limit('v' + me.id, 60, 36e5)) return J({ e: 'Slow down' }, 429);
        if (b.rev !== me.rev && !b.force) return J({ e: 'newer', save: me.save, rev: me.rev }, 409); // another device saved first
        this.sql.exec('UPDATE users SET save=?,rev=rev+1,seen=? WHERE id=?', b.save, now(), me.id); return J({ ok: 1, rev: me.rev + 1 });
      }
      if (p === '/buy') return this.buy(me, b, req.headers.get('origin') || '');
      if (p === '/buy/sync') { if (!this.limit('y' + me.id, 200, 6e5)) return J({ e: 'Slow down' }, 429); await this.settleBuys(me); return J({ ok: 1, cb: this.bought(me.id), pp: this.hasPass(me.id), ...this.store() }) }
      if (p === '/profile') { if (!this.limit('p' + me.id, 120, 6e5)) return J({ e: 'Slow down a little' }, 429); const o = /^[A-Z0-9]{8}$/.test(b.pid || '') ? this.one('SELECT * FROM users WHERE pid=?', b.pid) : null; return o ? J({ ok: 1, c: this.prof(o) }) : J({ e: 'No profile yet' }, 404) }
      if (p === '/gift/ok') { for (const g of (Array.isArray(b.ids) ? b.ids : []).slice(0, 20)) if (typeof g === 'string') this.sql.exec('UPDATE gifts SET got=1 WHERE id=? AND b=?', g, me.id); return J({ ok: 1 }) }
      if (p === '/logout') { this.sql.exec('DELETE FROM tokens WHERE t=?', await sha(b.t)); return J({ ok: 1 }) }
      if (p === '/delete') { const h = await sha(me.salt + String(b.k || '')); if (!this.limit('d' + me.id, 6, 36e5) || !same(h, me.pass)) return J({ e: 'Wrong password' }, 401); this.sql.exec('DELETE FROM tokens WHERE u=?', me.id); this.sql.exec('DELETE FROM users WHERE id=?', me.id); this.sql.exec('DELETE FROM gifts WHERE a=? OR b=?', me.id, me.id); const L = this.friends(me.id); this.sql.exec('DELETE FROM fr WHERE a=? OR b=?', me.id, me.id); for (const f of L) this.tellBook(f.id); return J({ ok: 1 }) }
      if (p === '/result') return this.result(me, b);
      if (p === '/rank') return J({ ok: 1, top: this.board(), me: this.pub(me), place: this.one('SELECT COUNT(*) n FROM users WHERE w+l>0 AND (rp>? OR rp=? AND w>?)', me.rp || 0, me.rp || 0, me.w).n + 1, n: this.one('SELECT COUNT(*) n FROM users WHERE w+l>0').n });
      // ---------- friends
      if (p === '/friends') { this.setPid(me, b.pid); return J({ ok: 1, ...this.book(me.id) }) }
      if (/^\/friend\/(find|add|yes|no|del|invite|gift)$/.test(p)) {
        const want = String(b.pid || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^HV(?=.{8}$)/, ''), o = /^[A-Z0-9]{8}$/.test(want) ? this.one('SELECT * FROM users WHERE pid=?', want) : null, act = p.slice(8);
        if (!this.limit('f' + me.id, 90, 6e5)) return J({ e: 'Slow down a little' }, 429); if (!o) return J({ e: 'Nobody has that player ID. They need an account first' }, 404); if (o.id === me.id) return J({ e: 'That one is yours' }, 400);
        const mine = this.one('SELECT st FROM fr WHERE a=? AND b=?', me.id, o.id), theirs = this.one('SELECT st FROM fr WHERE a=? AND b=?', o.id, me.id), rel = mine && mine.st ? 'friend' : theirs ? 'asked' : mine ? 'sent' : '';
        if (act === 'find') return J({ ok: 1, c: this.card(o), rel });
        const both = () => { this.sql.exec('INSERT OR REPLACE INTO fr(a,b,st,t) VALUES(?,?,1,?)', me.id, o.id, now()); this.sql.exec('INSERT OR REPLACE INTO fr(a,b,st,t) VALUES(?,?,1,?)', o.id, me.id, now()); this.push(o.id, { k: 'yes', c: this.card(me) }) };
        if (act === 'gift') {
          if (rel !== 'friend') return J({ e: 'You can only gift friends' }, 400); if (!/^(fit|ult|ko|tr|win|em|en|idl|scs|lb|ld|sb)$/.test(b.k || '') || !/^[A-Za-z0-9_]{2,14}$/.test(b.i || '')) return J({ e: 'That can not be gifted' }, 400);
          if (this.one('SELECT COUNT(*) n FROM gifts WHERE a=? AND t>?', me.id, now() - DAY).n >= 10) return J({ e: '10 gifts a day is the most. Try tomorrow' }, 429); if (this.gifts(o.id).some(g => g.k === b.k && g.i === b.i)) return J({ e: 'Somebody already sent them that one' }, 400);
          this.sql.exec('INSERT INTO gifts(id,a,b,n,k,i,p,t) VALUES(?,?,?,?,?,?,?,?)', rnd(8), me.id, o.id, me.name, b.k, b.i, Math.min(2e4, Math.max(0, b.p | 0)), now()); this.push(o.id, { k: 'gift', l: this.gifts(o.id) }); return J({ ok: 1 });
        }
        if (act === 'add') {
          if (rel === 'friend') return J({ e: 'You are already friends' }, 400); if (this.friends(me.id).length >= 100) return J({ e: 'Your friends list is full' }, 400);
          if (rel === 'asked') both(); else if (!mine) { if (this.one('SELECT COUNT(*) n FROM fr WHERE b=? AND st=0', o.id).n >= 30) return J({ e: 'They have too many requests right now' }, 400); this.setPid(me); this.sql.exec('INSERT INTO fr(a,b,st,t) VALUES(?,?,0,?)', me.id, o.id, now()); this.push(o.id, { k: 'ask', c: this.card(me) }) }
        } else if (act === 'yes') { if (!theirs) return J({ e: 'That request is gone' }, 404); both() }
        else if (act === 'no') this.sql.exec('DELETE FROM fr WHERE a=? AND b=? AND st=0', o.id, me.id);
        else if (act === 'del') this.sql.exec('DELETE FROM fr WHERE (a=? AND b=?) OR (a=? AND b=?)', me.id, o.id, o.id, me.id);
        else if (act === 'invite') {
          if (rel !== 'friend') return J({ e: 'You can only invite friends' }, 400); if (!/^[A-Z0-9]{5}$/.test(b.code || '')) return J({ e: 'Bad code' }, 400); if (!this.limit('i' + me.id + o.id, 8, 6e4)) return J({ e: 'Give them a second' }, 429);
          return this.push(o.id, { k: 'inv', c: this.card(me), code: b.code, g: b.g === 'team' ? 'team' : 'duel' }) ? J({ ok: 1 }) : J({ e: o.name + ' is not online right now' }, 400);
        }
        if (act !== 'invite') this.tellBook(o.id); return J({ ok: 1, ...this.book(me.id) });
      }
      return J({ e: 'not found' }, 404);
    } catch (e) { return J({ e: e instanceof SyntaxError ? 'Bad request' : 'Server error' }, e instanceof SyntaxError ? 400 : 500) }
  }
  okSave(s) { return typeof s === 'string' && s.length < 16000 && /^HV1\.[\w-]+\.[0-9A-Z]+$/.test(s) }

  board() { return this.sql.exec('SELECT name,rp,w,l,lv,ch,ws,pid FROM users WHERE w+l>0 ORDER BY rp DESC,w DESC,l LIMIT 50').toArray() }
  // ---------- who is around: one quiet connection for each player with the game open
  async enter(ws, u) {
    const me = await this.user(u.searchParams.get('t')); if (!me) return ws.close(1008, 'login'); const old = this.live.get(me.id), v = { ws, st: 'menu', n: 0, t: now() }; this.live.set(me.id, v); if (old) try { old.ws.close(1000, 'moved') } catch (e) { }
    this.push(me.id, { k: 'book', ...this.book(me.id) }); if (!old) this.tellOn(me.id);
    ws.addEventListener('message', e => {
      if (typeof e.data !== 'string' || e.data.length > 400) return; if (now() - v.t > 6e4) { v.t = now(); v.n = 0 } if (++v.n > 60) return ws.close(1008, 'slow down'); let m; try { m = JSON.parse(e.data) } catch (x) { return }
      if (m && ['menu', 'fight', 'room'].includes(m.st) && m.st !== v.st) { v.st = m.st; this.tellOn(me.id) }
      if (m && m.no && typeof m.no === 'string') { const o = this.one('SELECT * FROM users WHERE pid=?', m.no); if (o && this.one('SELECT 1 x FROM fr WHERE a=? AND b=? AND st=1', me.id, o.id)) this.push(o.id, { k: 'no', c: this.card(me) }) }
    });
    const bye = () => { if (this.live.get(me.id) === v) { this.live.delete(me.id); this.tellOn(me.id) } }; ws.addEventListener('close', bye); ws.addEventListener('error', bye);
  }

  // ---------- friend codes and connecting two phones (same messages the game already speaks)
  signal(ws, u) {
    const id = u.searchParams.get('id') || '', tok = u.searchParams.get('token') || ''; const send = (w, o) => { try { w.send(JSON.stringify(o)) } catch (e) { } };
    if (!/^homieverse-v1-[A-Za-z0-9]{5,20}$/.test(id)) { ws.close(1008, 'bad id'); return }
    const old = this.peers.get(id); if (old && old.tok !== tok) { send(ws, { type: 'ID-TAKEN' }); ws.close(1000, 'taken'); return } if (old) try { old.ws.close(1000, 'moved') } catch (e) { }
    const me = { ws, tok, n: 0, t: now() }; this.peers.set(id, me); send(ws, { type: 'OPEN' });
    ws.addEventListener('message', e => {
      if (typeof e.data !== 'string' || e.data.length > 30000) return; let m; try { m = JSON.parse(e.data) } catch (x) { return } if (!m || m.type === 'HEARTBEAT') return;
      if (now() - me.t > 6e4) { me.t = now(); me.n = 0 } if (++me.n > 400) return ws.close(1008, 'slow down');
      if (!['OFFER', 'ANSWER', 'CANDIDATE', 'LEAVE'].includes(m.type)) return; const to = this.peers.get(m.dst);
      if (to) send(to.ws, { type: m.type, src: id, dst: m.dst, payload: m.payload }); else if (m.type === 'OFFER') send(ws, { type: 'EXPIRE', src: m.dst, dst: id })
    });
    const bye = () => { if (this.peers.get(id) === me) this.peers.delete(id) }; ws.addEventListener('close', bye); ws.addEventListener('error', bye);
  }

  // ---------- finding somebody to fight
  async join(ws, u, req) {
    const g = u.searchParams.get('g'), send = o => { try { ws.send(JSON.stringify(o)) } catch (e) { } }; if (!['ranked', 'quick', 'team'].includes(g)) return ws.close(1008, 'no');
    const tok = u.searchParams.get('t'), me = tok ? await this.user(tok) : null; if (g === 'ranked' && !me) { send({ e: 'Log in to play ranked' }); return ws.close(1000, 'login') }
    const num = v => v === '' || v == null || !isFinite(+v) ? null : +v, key = me ? me.id : rnd(8), prev = this.queue.get(key); if (prev) { this.queue.delete(key); try { prev.ws.close(1000, 'moved') } catch (e) { } }
    const q = { ws, send, g, key, me, v: u.searchParams.get('v') || '', r: me ? me.r : 1000, lv: Math.min(200, Math.max(1, +u.searchParams.get('lv') || 1)), lat: num(req.headers.get('x-hv-lat')), lon: num(req.headers.get('x-hv-lon')), reg: req.headers.get('x-hv-reg') || '', t: now(), last: '' };
    this.queue.set(key, q); send({ s: 'wait', n: this.count(g) }); const bye = () => { if (this.queue.get(key) === q) this.queue.delete(key) }; ws.addEventListener('close', bye); ws.addEventListener('error', bye); ws.addEventListener('message', () => { });
    if (!this.tick) this.tick = setInterval(() => this.pair(), 1000); this.pair();
  }
  count(g) { let n = 0; for (const q of this.queue.values()) if (q.g === g) n++; return n }
  km(a, b) { if (a.lat == null || b.lat == null) return a.reg && a.reg === b.reg ? 1500 : 6000; const R = Math.PI / 180, x = Math.sin((b.lat - a.lat) * R / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin((b.lon - a.lon) * R / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(x))) }
  // lower is better: close in skill, close in level, close on the map. Ranked cares about skill the most
  gap(a, b) { return Math.abs(a.r - b.r) * (a.g === 'ranked' ? 1 : .5) + Math.abs(a.lv - b.lv) * (a.g === 'ranked' ? 2 : 8) + this.km(a, b) / 18 }
  pair() {
    const t = now(), L = [...this.queue.values()].sort((a, b) => a.t - b.t), used = new Set();
    for (const a of L) {
      if (used.has(a)) continue; let best = null, bs = 1e9; for (const b of L) { if (b === a || used.has(b) || b.g !== a.g || b.v !== a.v || a.last === b.key) continue; const s = this.gap(a, b); if (s < bs) { bs = s; best = b } }
      // the longer you wait, the wider it looks
      if (best && bs <= 110 + Math.max(t - a.t, t - best.t) / 1000 * 22) { used.add(a); used.add(best); this.start(a, best) }
    }
    if (!this.queue.size) { clearInterval(this.tick); this.tick = null }
    for (const [k, m] of this.matches) if (t - m.t > 9e5 || m.close && t > m.close) { this.settle(k, m); this.matches.delete(k) }
    if (this.matches.size && !this.tick) this.tick = setInterval(() => this.pair(), 1000);
  }
  start(a, b) {
    const mid = rnd(8), code = mkCode(), P = q => ({ name: q.me ? q.me.name : '', r: q.me ? q.me.r : 0, rp: q.me ? q.me.rp || 0 : 0, lv: q.lv });
    this.queue.delete(a.key); this.queue.delete(b.key); if (a.g === 'ranked') this.matches.set(mid, { a: a.me.id, b: b.me.id, t: now(), rep: {} });
    a.send({ s: 'go', role: 'h', code, mid, g: a.g, o: P(b) }); b.send({ s: 'go', role: 'g', code, mid, g: a.g, o: P(a) }); setTimeout(() => { for (const q of [a, b]) try { q.ws.close(1000, 'matched') } catch (e) { } }, 1500);
  }

  // ---------- ranked. Both phones report who won; it only counts when they agree
  result(me, b) {
    const m = this.matches.get(b.m); if (!m || (me.id !== m.a && me.id !== m.b)) return J({ e: 'No such match', gone: 1 }, 404); if (now() - m.t < 12000 && !b.left) return J({ e: 'Too fast' }, 400);
    m.rep[me.id] = { w: b.w ? 1 : 0, left: b.left ? 1 : 0 }; const o = me.id === m.a ? m.b : m.a;
    if (m.rep[o]) { const d = this.settle(b.m, m); this.matches.delete(b.m); return J({ ok: 1, ...this.after(me.id, d) }) }
    m.close = now() + 12000; if (!this.tick) this.tick = setInterval(() => this.pair(), 1000); return J({ ok: 1, wait: 1, me: this.pub(me) });
  }
  after(id, d) { return { me: this.pub(this.one('SELECT * FROM users WHERE id=?', id)), d: d ? d[id] : 0, void: d ? 0 : 1 } }
  // win: 30 points, more on a streak or against somebody ranked higher. You never fall out of a rank you reached
  static win(rp, ws, orp) { return 30 + Math.min(5, ws) * 5 + Math.min(20, Math.max(0, Math.floor((orp - rp) / 100) * 4)) }
  static loss(rp) { const d = rp < 300 ? 0 : rp < 900 ? 12 : rp < 1500 ? 18 : 24; return Math.min(d, rp - Math.floor(Math.min(rp, 1800) / 300) * 300) }
  settle(mid, m) {
    if (m.done) return null; m.done = 1; const A = m.rep[m.a], B = m.rep[m.b]; if (!A && !B) return null; let win;
    if (A && B) { if (A.w === B.w) { this.sql.exec('UPDATE users SET flags=flags+1 WHERE id IN(?,?)', m.a, m.b); return null } win = A.w ? m.a : m.b }
    else { const r = A || B, who = A ? m.a : m.b; win = r.w ? who : who === m.a ? m.b : m.a } // the other phone vanished
    const lose = win === m.a ? m.b : m.a, w = this.one('SELECT * FROM users WHERE id=?', win), l = this.one('SELECT * FROM users WHERE id=?', lose); if (!w || !l) return null;
    const ex = 1 / (1 + 10 ** ((l.r - w.r) / 400)), K = u => u.w + u.l < 8 ? 56 : u.r > 1700 ? 22 : 32, up = Math.max(4, Math.round(K(w) * (1 - ex))), dn = Math.min(l.r - 100, Math.max(3, Math.round(K(l) * (1 - ex))));
    this.sql.exec('UPDATE users SET r=r+?,peak=MAX(peak,r+?),w=w+1 WHERE id=?', up, up, win); this.sql.exec('UPDATE users SET r=r-?,l=l+1 WHERE id=?', dn, lose); const gain = Hub.win(w.rp || 0, w.ws || 0, l.rp || 0), drop = Hub.loss(l.rp || 0); this.sql.exec('UPDATE users SET rp=COALESCE(rp,0)+?,ws=COALESCE(ws,0)+1 WHERE id=?', gain, win); this.sql.exec('UPDATE users SET rp=COALESCE(rp,0)-?,ws=0 WHERE id=?', drop, lose);
    const d = { [win]: gain, [lose]: -drop }; for (const id of [win, lose]) this.push(id, { k: 'rank', m: mid, ...this.after(id, d) }); return d;
  }
}
