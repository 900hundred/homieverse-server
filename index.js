// HOMIEVERSE server: accounts, cloud saves, matchmaking, ranked and friend codes.
// Runs on Cloudflare Workers with one Durable Object. Fights themselves run phone to phone.
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...CORS } });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' };
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
const rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 };
const ALPH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', mkCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map(v => ALPH[v % ALPH.length]).join('');
const now = () => Date.now(), DAY = 864e5;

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
  constructor(state) {
    this.sql = state.storage.sql; this.peers = new Map(); this.queue = new Map(); this.matches = new Map(); this.hits = new Map(); this.tick = null;
    const q = s => this.sql.exec(s);
    q('CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,low TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,pass TEXT NOT NULL,save TEXT,rev INTEGER DEFAULT 0,r INTEGER DEFAULT 1000,peak INTEGER DEFAULT 1000,w INTEGER DEFAULT 0,l INTEGER DEFAULT 0,flags INTEGER DEFAULT 0,made INTEGER,seen INTEGER)');
    q('CREATE TABLE IF NOT EXISTS tokens(t TEXT PRIMARY KEY,u TEXT NOT NULL,ex INTEGER NOT NULL)');
    q('CREATE INDEX IF NOT EXISTS ur ON users(r DESC)');
  }
  one(s, ...a) { return this.sql.exec(s, ...a).toArray()[0] }
  // n tries per window for each address, so nobody can guess passwords or flood sign ups
  limit(k, n, ms) { const t = now(); if (this.hits.size > 5000) for (const [i, v] of this.hits) if (v.t < t) this.hits.delete(i); const v = this.hits.get(k); if (!v || v.t < t) { this.hits.set(k, { n: 1, t: t + ms }); return true } return ++v.n <= n }
  pub(u) { return { id: u.id, name: u.name, r: u.r, peak: u.peak, w: u.w, l: u.l } }
  async user(tok) { if (typeof tok !== 'string' || !/^[0-9a-f]{48}$/.test(tok)) return null; const t = this.one('SELECT * FROM tokens WHERE t=?', await sha(tok)); if (!t || t.ex < now()) return null; return this.one('SELECT * FROM users WHERE id=?', t.u) }
  async login(u) { const tok = rnd(24); this.sql.exec('INSERT INTO tokens(t,u,ex) VALUES(?,?,?)', await sha(tok), u.id, now() + 180 * DAY); this.sql.exec('DELETE FROM tokens WHERE ex<?', now()); this.sql.exec('UPDATE users SET seen=? WHERE id=?', now(), u.id); return tok }

  async fetch(req) {
    const u = new URL(req.url), p = u.pathname, ip = req.headers.get('x-hv-ip');
    try {
      if (req.headers.get('upgrade') === 'websocket') { const pair = new WebSocketPair(), [c, s] = [pair[0], pair[1]]; s.accept(); if (p === '/peerjs') this.signal(s, u); else if (p === '/queue') await this.join(s, u, req); else s.close(1008, 'no'); return new Response(null, { status: 101, webSocket: c }) }
      if (req.method === 'GET') {
        if (p === '/') return J({ ok: 1, game: 'HOMIEVERSE', waiting: this.queue.size, fighting: this.matches.size });
        if (p === '/top') return J({ top: this.sql.exec('SELECT name,r,w,l FROM users WHERE w+l>=5 ORDER BY r DESC,w DESC LIMIT 50').toArray() });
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
      if (p === '/me') return J({ ok: 1, me: this.pub(me), save: b.rev === me.rev ? undefined : me.save, rev: me.rev });
      if (p === '/save') {
        if (!this.okSave(b.save)) return J({ e: 'Bad save' }, 400); if (!this.limit('v' + me.id, 60, 36e5)) return J({ e: 'Slow down' }, 429);
        if (b.rev !== me.rev && !b.force) return J({ e: 'newer', save: me.save, rev: me.rev }, 409); // another device saved first
        this.sql.exec('UPDATE users SET save=?,rev=rev+1,seen=? WHERE id=?', b.save, now(), me.id); return J({ ok: 1, rev: me.rev + 1 });
      }
      if (p === '/logout') { this.sql.exec('DELETE FROM tokens WHERE t=?', await sha(b.t)); return J({ ok: 1 }) }
      if (p === '/delete') { const h = await sha(me.salt + String(b.k || '')); if (!this.limit('d' + me.id, 6, 36e5) || !same(h, me.pass)) return J({ e: 'Wrong password' }, 401); this.sql.exec('DELETE FROM tokens WHERE u=?', me.id); this.sql.exec('DELETE FROM users WHERE id=?', me.id); return J({ ok: 1 }) }
      if (p === '/result') return this.result(me, b);
      return J({ e: 'not found' }, 404);
    } catch (e) { return J({ e: e instanceof SyntaxError ? 'Bad request' : 'Server error' }, e instanceof SyntaxError ? 400 : 500) }
  }
  okSave(s) { return typeof s === 'string' && s.length < 16000 && /^HV1\.[\w-]+\.[0-9A-Z]+$/.test(s) }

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
    const mid = rnd(8), code = mkCode(), P = q => ({ name: q.me ? q.me.name : '', r: q.me ? q.me.r : 0, lv: q.lv });
    this.queue.delete(a.key); this.queue.delete(b.key); if (a.g === 'ranked') this.matches.set(mid, { a: a.me.id, b: b.me.id, t: now(), rep: {} });
    a.send({ s: 'go', role: 'h', code, mid, g: a.g, o: P(b) }); b.send({ s: 'go', role: 'g', code, mid, g: a.g, o: P(a) }); setTimeout(() => { for (const q of [a, b]) try { q.ws.close(1000, 'matched') } catch (e) { } }, 1500);
  }

  // ---------- ranked. Both phones report who won; it only counts when they agree
  result(me, b) {
    const m = this.matches.get(b.m); if (!m || (me.id !== m.a && me.id !== m.b)) return J({ e: 'No such match', gone: 1 }, 404); if (now() - m.t < 12000 && !b.left) return J({ e: 'Too fast' }, 400);
    m.rep[me.id] = { w: b.w ? 1 : 0, left: b.left ? 1 : 0 }; const o = me.id === m.a ? m.b : m.a;
    if (m.rep[o]) { const d = this.settle(b.m, m); this.matches.delete(b.m); return J({ ok: 1, ...this.after(me.id, d) }) }
    m.close = now() + 25000; if (!this.tick) this.tick = setInterval(() => this.pair(), 1000); return J({ ok: 1, wait: 1, me: this.pub(me) });
  }
  after(id, d) { return { me: this.pub(this.one('SELECT * FROM users WHERE id=?', id)), d: d ? d[id] : 0, void: d ? 0 : 1 } }
  settle(mid, m) {
    if (m.done) return null; m.done = 1; const A = m.rep[m.a], B = m.rep[m.b]; if (!A && !B) return null; let win;
    if (A && B) { if (A.w === B.w) { this.sql.exec('UPDATE users SET flags=flags+1 WHERE id IN(?,?)', m.a, m.b); return null } win = A.w ? m.a : m.b }
    else { const r = A || B, who = A ? m.a : m.b; win = r.w ? who : who === m.a ? m.b : m.a } // the other phone vanished
    const lose = win === m.a ? m.b : m.a, w = this.one('SELECT * FROM users WHERE id=?', win), l = this.one('SELECT * FROM users WHERE id=?', lose); if (!w || !l) return null;
    const ex = 1 / (1 + 10 ** ((l.r - w.r) / 400)), K = u => u.w + u.l < 8 ? 56 : u.r > 1700 ? 22 : 32, up = Math.max(4, Math.round(K(w) * (1 - ex))), dn = Math.min(l.r - 100, Math.max(3, Math.round(K(l) * (1 - ex))));
    this.sql.exec('UPDATE users SET r=r+?,peak=MAX(peak,r+?),w=w+1 WHERE id=?', up, up, win); this.sql.exec('UPDATE users SET r=r-?,l=l+1 WHERE id=?', dn, lose); return { [win]: up, [lose]: -dn };
  }
}
