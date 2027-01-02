// HOMIEVERSE server v46: accounts, cloud saves, matchmaking, ranked (1v1 and 2v2), verse gems, friends, parties, voice chat calls, gifts and the store.
// The coin store stays closed until a secret called STRIPE_KEY is added in Cloudflare. Never write the key in this file.
// ADMIN_PASS is the password for the test account, and DISCORD_TOKEN turns on the Discord bot. Both are secrets in Cloudflare too, never in here.
// Runs on Cloudflare Workers with one Durable Object. Fights themselves run phone to phone.
// the season clock: verse 1 starts January 1st 2027 at midnight in Denver, runs 90 days, then 7 days in the Homieverse, then the next one
const VS1 = Date.UTC(2027, 0, 1, 7), verse = (t = Date.now()) => { const c = Math.max(0, Math.floor((t - VS1) / (97 * 864e5))), z = VS1 + c * 97 * 864e5; return { n: c + 1, end: z + 90 * 864e5, next: z + 97 * 864e5 } }, soonOn = () => { const t = Date.now(), v = verse(t); return t >= v.end && t < v.next };
const J = (o, s = 200) => new Response(JSON.stringify(soonOn() ? { ...o, soon: 1 } : o), { status: s, headers: { 'content-type': 'application/json', ...CORS } });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' };
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
const rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 };
const ALPH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', mkCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map(v => ALPH[v % ALPH.length]).join('');
const now = () => Date.now(), DAY = 864e5, HOUR = 36e5;
// ---------- what everything in the game costs, and every reward that can only be claimed once. Made from the game itself
const PRICE = {"homieforce":10000,"wa_gold":100,"wa_chrome":100,"wa_dia":100,"wa_wood":100,"wa_neon":100,"wa_lava":100,"wa_graf":100,"wa_leo":100,"wa_flame":100,"wa_gal":100,"wa_dye":100,"wa_money":100,"o715":1400,"ch7":1200,"ch8":1200,"o71":700,"o72":1700,"o73":2400,"o81":700,"o82":1550,"o83":2400,"o76":14000,"o77":12000,"o86":15000,"o87":11000,"ch5":1200,"ch6":1200,"o51":700,"o52":1450,"o53":2400,"o61":700,"o62":1700,"o63":2400,"o56":14000,"o57":11000,"o66":15000,"o67":12000,"pump":3000,"tecs":4000,"hotbox":4200,"snipe":5000,"rocket":8000,"driveby":12000,"g_t6":300,"g_t7":700,"g_t8":300,"g_t9":300,"g_t10":300,"g_t11":300,"g_t12":700,"g_t13":700,"g_t14":3000,"g_t15":3000,"g_t18":300,"g_t19":700,"g_t20":300,"g_t21":700,"g_b5":300,"g_b6":300,"g_b7":300,"g_b8":300,"g_b9":300,"g_b10":3000,"g_b12":300,"g_b13":700,"g_s3":300,"g_s4":700,"g_s5":700,"g_s6":3000,"g_s7":300,"g_h1":300,"g_h2":300,"g_h3":300,"g_h4":300,"g_h5":300,"g_h6":700,"g_h7":700,"g_h8":3000,"g_h9":3000,"g_h10":700,"g_a1":300,"g_a2":300,"g_a3":300,"g_a4":700,"g_a5":300,"g_a6":700,"g_a7":3000,"g_a8":3000,"hm1":15000,"hm2":15000,"hm3":15000,"wb_gold":100,"wb_chrome":100,"wb_ice":100,"wb_leo":100,"wb_snake":100,"wb_tiger":100,"wb_camo":100,"wb_flame":100,"wb_money":100,"wb_graf":100,"wb_gal":100,"wb_dye":100,"wg_gold":100,"wg_dia":100,"wg_carbon":100,"wg_haz":100,"wg_neon":100,"wg_lava":100,"wg_pink":100,"wg_snow":100,"wg_money":100,"wg_candy":100,"wg_wood":100,"wg_slime":100,"wn_hoop":100,"wn_eight":100,"wn_disco":100,"wn_dice":100,"wn_melon":100,"wn_tennis":100,"wn_jaw":100,"wn_gold":100,"wn_lava":100,"wn_check":100,"wn_smile":100,"wn_gal":100,"wc_gold":100,"wc_chrome":100,"wc_ice":100,"wc_slime":100,"wc_lava":100,"wc_pink":100,"wc_gal":100,"wc_candy":100,"wc_holo":100,"wc_money":100,"wc_sun":100,"wc_ghost":100,"ch2":1200,"ch3":1200,"ch4":1200,"o01":700,"o02":1450,"o03":2400,"o11":700,"o12":1700,"o13":2400,"o21":700,"o22":1900,"o23":2150,"o31":700,"o32":1450,"o33":2400,"o41":700,"o42":1550,"o43":2300,"o06":15000,"o07":12000,"o16":13000,"o17":14000,"o26":13000,"o27":10000,"o36":15000,"o37":11000,"o46":14000,"o47":12000,"draco":600,"mask":700,"lowrider":550,"chancla":400,"jumped":650,"belt":500,"barber":800,"special":550,"backdoor":600,"last":950,"stickup":850,"instinct":900,"knucks":1500,"dog":2000,"hammer":2500,"trunk":3000,"shovel":3500,"money":250,"confetti":200,"inferno":350,"thunder":350,"tape":500,"tagged":600,"bass":700,"dice":850,"party":1100,"sirens":1200,"bird":1450,"t_ice":350,"t_tox":350,"t_fire":850,"t_void":1100,"t_cash":1100,"t_rain":1450,"t_smoke":600,"t_spray":950,"t_dia":1200,"t_siren":1200,"spin":200,"bounce":250,"rain":350,"stare":300,"backspin":500,"toprock":350,"running":400,"slide":600,"backflip":700,"headspin":850,"batflip":950,"boombox":1100,"throne":1700,"pullup":2150,"e_laugh":250,"e_come":250,"e_sleep":300,"e_point":300,"e_small":500,"e_bye":300,"e_phone":350,"e_watch":350,"e_broke":600,"n_carpet":2500,"n_smoke":3000,"n_low":3500,"n_chop":4500,"n_coffin":5000,"n_meteor":6000,"i_lean":250,"i_phone":300,"i_bat":500,"i_ball":600,"i_cash":800,"i_draco":1200,"i_two":1600,"i_dog":2200,"s_hero":700,"s_money":900,"s_ice":1000,"s_dark":1200,"s_storm":1500,"s_fire":1800,"l_trap":500,"l_booth":500,"l_block":500,"l_gym":500,"l_vault":500,"l_ring":500,"l_pent":500,"l_arm":500,"d_clash":250,"d_team":250,"d_meteor":250,"d_chop":250,"d_comic":250,"d_manga":250,"d_mural":250,"d_sketch":250,"b_arcade":600,"b_comic":600,"b_tv":800,"b_ring":800,"b_holo":1000};
const TROPHY = [100, 300, 1000, 300, 400, 300, 300, 300, 400, 300, 1000, 200, 300, 300, 500, 400, 1500], FREE = [0, 0, 150, 0, 200, 0, 0, 250, 0, 250, 0, 300, 0, 300, 0, 0, 0, 350, 0, 350, 0, 400, 0, 0, 0, 450, 0, 500, 0, 600, 0, 0, 600, 0, 500, 0, 600, 0, 500, 600, 0, 0, 600, 0, 600, 0, 700, 0, 800, 0, 0], PREM = [0, 0, 0, 200, 300, 200, 0, 250, 0, 250, 500, 250, 0, 250, 500, 300, 0, 300, 300, 300, 750, 300, 0, 300, 300, 1000, 300, 300, 500, 400, 0, 0, 400, 0, 0, 0, 500, 0, 400, 0, 0, 500, 0, 500, 0, 0, 600, 0, 0, 1000, 0], RANK = [[0, 0], [300, 300], [600, 500], [900, 800], [1200, 1200], [1500, 1800], [1800, 3000]], PASS_COST = 10000;
// the most anybody can really earn. Set far above a good player, so only impossible jumps get caught
const EARN = { fight: 1100, day: 900, keep: 8000, hour: 30000, hourMax: 260000, daily: 170000, dailyMax: 260000, start: 15000, secs: 20, bag: 2600, ban: 24 * HOUR, lock: 6 * HOUR };
// what the store sells. Prices are in cents and only ever come from here, never from the phone
const PACKS = { c4: [4000, 249], c10: [10000, 499], c22: [22500, 999], c50: [50000, 1999] }, PASS = ['pass', 499];
// ---------- verse gems. The balance only ever lives here: gems bought, plus gems earned, minus gems spent
// what a fight pays in gems: [win, loss]. GMIN: a fight has to last this long. GSAME: how often the same two people can pay each other in a day,
// so nobody can leave two phones running to print gems. There is no other limit
// SOLO is what somebody gets with nobody else online: each daily challenge, the first tower boss of the day and the ones after it, wins against CPUs, playing 5 days in a week,
// and the one time starter goals. The server can not watch an offline fight, so everything has a daily top
const SOLO = { day: 20, boss: [40, 10, 10, 10, 10, 10], cpu: 3, cpus: 10, days: 5, week: 150, st: { train: 50, tower: 100, two: 75, w25: 75, hard: 50, combo: 50, ffa: 50, duo: 50 } };
const GPAY = { ranked: [40, 20], online: [20, 10] }, GMIN = 30000, GSAME = 40;
// packs that are not sold anymore still count for whoever bought them
const GOLD = { g2: 250, g5: 550, g11: 1150, g25: 2500 };
const GEMS = { g250: [250, 249], g500: [500, 499], g1000: [1000, 999], g2000: [2000, 1999] }, GCOST = { ch2: 1000, ch3: 1000, ch4: 1000, ch5: 1000, ch6: 1000, ch7: 1000, ch8: 1000, pass: 500, my0: 1200, my1: 1000, my2: 1000, my3: 1000, my4: 1000, my5: 1000, my6: 1000, my7: 1000, my8: 1000, nm_neon: 100, nm_gold: 150, nm_ice: 200, nm_fire: 250, nm_glitch: 300, ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap(c => [1, 2, 3, 4].map(n => ['ev' + c + n, n === 1 ? 400 : 150]))) },
  // what is in a bundle: gem things, then things from the coin shop. Gem things you own already come off the price
  BUND = { bd0: { p: 1250, L: ['my0', 'nm_fire'], x: ['instinct', 'e_small', 't_rain'] }, bd1: { p: 1050, L: ['my1', 'nm_ice'], x: ['last', 'e_bye', 't_ice'] }, bd2: { p: 550, L: ['ev21', 'nm_glitch'], x: ['special', 'e_laugh', 'n_smoke'] }, bd3: { p: 500, L: ['ev31', 'nm_ice'], x: ['hammer', 'e_come', 'n_meteor'] } }, SKIP = 50, SKIPS = 10, GRANK = 50;
const GFREE = [0, 0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 50, 0, 0, 0], GPREM = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0, 0, 50, 0, 0, 0, 0, 50, 0, 0, 0, 50, 0, 0];

// ---------- Discord: where the game is, every command, and the rank names
const SITE = 'https://homieverse.homieverse.workers.dev';
const DCMD = (() => { const c = (name, description, options = [], boss) => ({ name, description, options, type: 1, contexts: [0], integration_types: [0], ...(boss ? { default_member_permissions: '8' } : {}) }), s = (name, description, required, x = {}) => ({ type: 3, name, description, required: !!required, ...x }), n = (name, description, required, min_value, max_value) => ({ type: 4, name, description, required: !!required, min_value, max_value });
  return [c('play', 'Get the link to the game'), c('online', 'See how many homies are on right now'), c('top', 'The 10 best homies in ranked'), c('player', 'Look somebody up', [s('name', 'Their account name in the game', 1, { max_length: 12 })]), c('fight', 'Tell everybody you want to fight', [s('mode', 'What you want to play', 1, { choices: ['1v1', '2v2', 'Free for all'].map(v => ({ name: v, value: v })) }), s('code', 'Your match code from the game', 0, { max_length: 5 })]), c('codes', 'How to use a gem code'),
    c('gemdrop', 'Owner only: make a gem code and post it here', [n('gems', 'Gems for each person', 1, 1, 5000), n('people', 'Only the first this many people', 0, 1, 1000000), n('days', 'Ends after this many days', 0, 1, 365), s('code', 'Your own code. Leave it out for a random one', 0, { min_length: 4, max_length: 20 })], 1), c('codeoff', 'Owner only: turn a gem code off', [s('code', 'The code', 1, { max_length: 24 })], 1), c('announce', 'Owner only: post news as the bot', [], 1), c('setlink', 'Owner only: set the invite the game opens', [s('link', 'Your Discord invite link', 1, { max_length: 100 })], 1)] })();
const dcRank = r => { const K = [[0, 'Corner'], [300, 'Block'], [600, 'City'], [900, 'State'], [1200, 'National'], [1500, 'Worldwide'], [1800, 'Icon']]; let i = 0; while (i < 6 && r >= K[i + 1][0]) i++; return K[i][1] + (i < 6 ? ' ' + ['III', 'II', 'I'][Math.min(2, Math.floor((r - K[i][0]) / 100))] : '') };

// ---------- HOMIE CUP: solos on Tuesday, duos on Thursday, free for all on Saturday, 6 PM in Denver, starting January 5th 2027. The game has the same math, so it can count down without asking
const CUP = { max: 128, pay: [[64, 1000, 500, 250], [32, 750, 400, 150], [16, 500, 250, 50], [8, 300, 150, 50], [0, 150, 75, 25]], coins: 100, join: 6e5, rest: 14000, room: { solos: 2, duos: 2, ffa: 4 }, M: ['solos', 'duos', 'ffa'], C0: Date.UTC(2027, 0, 6, 1) };
const dstOn = t => { const y = new Date(t).getUTCFullYear(), sun = (m, n) => { const d = new Date(Date.UTC(y, m, 1)).getUTCDay(); return Date.UTC(y, m, 1 + (7 - d) % 7 + (n - 1) * 7, 9) }; return t >= sun(2, 2) && t < sun(10, 1) };
const cupPay = n => CUP.pay.find(p => n >= p[0]).slice(1);
const cupAt = k => { const t = CUP.C0 + (Math.floor(k / 3) * 7 + k % 3 * 2) * 864e5; return dstOn(t) ? t - 36e5 : t };
const cupGap = t => { const v = verse(t); return t >= v.end && t < v.next };
const cupSlot = t => { let k = Math.max(0, Math.floor((t - CUP.C0) / (7 * 864e5)) - 1) * 3; for (; k < 1e5; k++) { const a = cupAt(k); if (a + CUP.join > t && !cupGap(a)) return { a, m: CUP.M[k % 3] } } return { a: 0, m: 'ffa' } };

// ---------- NOTIFICATIONS. Standard web push: the server makes its own keys the first time and every message is locked so only that one phone can read it
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unb = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), utf = s => new TextEncoder().encode(s), glue = (...L) => { const o = new Uint8Array(L.reduce((n, a) => n + a.length, 0)); let i = 0; for (const a of L) { o.set(a, i); i += a.length } return o };
const hkdf = async (salt, ikm, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
const pushSeal = async (p256dh, auth, text, me, salt) => {
  const ua = unb(p256dh), k = me || await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), as = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)); salt = salt || crypto.getRandomValues(new Uint8Array(16));
  const sec = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, k.privateKey, 256)), ikm = await hkdf(unb(auth), sec, glue(utf('WebPush: info\0'), ua, as), 32);
  const key = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, utf('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']), iv = await hkdf(salt, ikm, utf('Content-Encoding: nonce\0'), 12);
  return glue(salt, new Uint8Array([0, 0, 16, 0, 65]), as, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, glue(utf(text), new Uint8Array([2])))))
};
// only the real push services of Apple, Google, Mozilla and Microsoft, never some random address
const pushHost = u => { try { const x = new URL(u); return x.protocol === 'https:' && !x.port && u.length < 900 && /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(x.hostname) } catch (e) { return false } };
const PKIND = ['inv', 'soc', 'cup', 'busy', 'news'];

// ---------- PRIVATE CONNECTIONS. Players never get each other's internet address. Anything that sets up a call is cleaned here, so even an old copy of the game can not leak one:
// only addresses of the relay in the middle are let through
const candOk = c => / typ relay( |$)/.test(c), candFix = c => c.replace(/ raddr \S+/, ' raddr 0.0.0.0').replace(/ rport \d+/, ' rport 0');
const sdpFix = t => String(t).split(/\r?\n/).filter(l => !/^a=candidate:/.test(l) || candOk(l)).map(l => /^a=candidate:/.test(l) ? candFix(l) : /^c=IN /.test(l) ? 'c=IN IP4 0.0.0.0' : /^a=rtcp:/.test(l) ? 'a=rtcp:9 IN IP4 0.0.0.0' : /^o=/.test(l) ? l.replace(/ IN IP[46] \S+$/, ' IN IP4 127.0.0.1') : l).join('\r\n');
// the same thing for a setup message inside a fight's own road, without taking the message apart
const roadFix = d => d.replace(/a=candidate:[^\\"]*(\\r)?(\\n)?/g, m => candOk(m.replace(/\\[rn]/g, ' ')) ? candFix(m) : '').replace(/c=IN IP[46] [^\\"]+/g, 'c=IN IP4 0.0.0.0').replace(/(o=\S+ \S+ \S+) IN IP[46] [^\\"]+/g, '$1 IN IP4 127.0.0.1').replace(/a=rtcp:[^\\"]+/g, 'a=rtcp:9 IN IP4 0.0.0.0');
const sigFix = (ty, p) => { if (!p || typeof p !== 'object') return ty === 'LEAVE' ? p : null; const o = { ...p }; if (o.sdp) { if (typeof o.sdp !== 'object' || typeof o.sdp.sdp !== 'string') return null; o.sdp = { type: o.sdp.type, sdp: sdpFix(o.sdp.sdp) } } if (ty === 'CANDIDATE') { const c = o.candidate; if (!c || typeof c.candidate !== 'string' || c.candidate && !candOk(c.candidate)) return null; o.candidate = { candidate: candFix(c.candidate), sdpMid: c.sdpMid, sdpMLineIndex: c.sdpMLineIndex, usernameFragment: c.usernameFragment } } else delete o.candidate; return o };


// ---------- PLAYER REPORTS
const REP = { why: ['cheat', 'bug', 'harass', 'voice', 'name', 'unsport', 'grief', 'other'], hour: 5, day: 12, shots: 3, clips: 4, shot: 3e6, clip: 6e6, all: 18e6, win: 15 * 6e4, part: 1.5e6, cap: 15e8, keep: 90 * 864e5, done: 30 * 864e5, rows: 365 * 864e5, ever: 4102444800000 };
const magic = b => { const h = (i, ...L) => L.every((v, k) => b[i + k] === v); return b.length < 64 ? '' : h(0, 0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10) ? 'image/png' : h(0, 0xff, 0xd8, 0xff) ? 'image/jpeg' : h(0, 0x52, 0x49, 0x46, 0x46) && h(8, 0x57, 0x45, 0x42, 0x50) ? 'image/webp' : h(4, 0x66, 0x74, 0x79, 0x70) ? 'video/mp4' : h(0, 0x1a, 0x45, 0xdf, 0xa3) ? 'video/webm' : '' };
const words = (v, n) => String(v || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e]+/g, ' ').trim().slice(0, n);

// ---------- anything with a coin price can be bought with gems too: 20 coins is 1 gem, never under 50
const gemFor = i => Object.hasOwn(GCOST, i) ? GCOST[i] : Object.hasOwn(PRICE, i) && PRICE[i] > 0 && !/^(ch|hm)\d$/.test(i) ? Math.max(50, Math.ceil(PRICE[i] / 20)) : 0;
// levels 51 to 100: only on the free side, 25 gems every 2 levels
// every 10 levels: gems come from here, bags from the phone. Same numbers as in the game
const LVG = { 30: 50, 50: 100, 80: 100, 100: 200, 120: 150, 150: 200, 180: 200, 200: 300, 210: 250, 240: 300, 250: 500 }, LVB = { 40: 3, 70: 5, 110: 5, 140: 8, 170: 10, 220: 10 };
const lvlOf = x => { let n = 1, need = 120; while (x >= need && n < 5000) { x -= need; n++; need = Math.min(1020, 120 + 30 * (n - 1)) } return n }, lvReal = (x, m) => lvlOf(Math.min(x, m * 400 + 3000)), lvBag = (a, b) => { let t = 0; for (const l in LVB) if (+l > a && +l <= b) t += LVB[l]; return t };
const pop9 = m => { let n = 0; for (let i = 0; i < 9; i++) n += m >> i & 1; return n }, mbN = s => { let b = 0; for (let i = 0; i < 9; i++) if (s.mb >> i & 1 && s.hm[i] >= 560 && s.m >= 2) b |= 1 << i; let left = Math.floor(s.m / 2); for (let i = 0; i < 9; i++) if (b >> i & 1 && left-- <= 0) b &= ~(1 << i); return b };
const PSMAX = 100, BONUS = 25;
// a save code is text with a checksum. This changes the coins inside one and writes down how many were ever taken
const b64 = t => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), sumOf = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36).toUpperCase() };
const takeOff = (save, n, tkn) => { const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(save.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); a[3] = Math.max(0, Math.floor(+a[3] || 0) - n); while (a.length < 25) a.push(0); a[24] = tkn; const b = b64(JSON.stringify(a)); return 'HV1.' + b + '.' + sumOf(b) };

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
    this.sql = state.storage.sql; this.st = state.storage; this.peers = new Map(); this.queue = new Map(); this.matches = new Map(); this.hits = new Map(); this.live = new Map(); this.same = new Map(); this.parties = new Map(); this.inParty = new Map(); this.roads = new Map(); this.rooms = new Map(); this.inRoom = new Map(); this.etaC = {}; this.tick = null;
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
    try { q('ALTER TABLE users ADD COLUMN pf TEXT') } catch (e) { } try { q("ALTER TABLE users ADD COLUMN dv TEXT DEFAULT ''") } catch (e) { } q('CREATE INDEX IF NOT EXISTS udv ON users(dv)'); q('CREATE TABLE IF NOT EXISTS mkd(d TEXT NOT NULL,t INTEGER NOT NULL)');
    // v6: how long people really waited for a match, so the game can say about how long it takes
    q('CREATE TABLE IF NOT EXISTS waits(g TEXT NOT NULL,t INTEGER NOT NULL,w INTEGER NOT NULL)');
    // v11: every gem that was earned or spent, one row each, so nothing can count twice
    // v19: small settings, like the Discord link
    q('CREATE TABLE IF NOT EXISTS sng(id TEXT PRIMARY KEY,n TEXT NOT NULL,ar TEXT NOT NULL,ty TEXT NOT NULL,sz INTEGER NOT NULL,d INTEGER NOT NULL,off INTEGER NOT NULL DEFAULT 0,t INTEGER NOT NULL)'); q('CREATE TABLE IF NOT EXISTS sngp(s TEXT,i INTEGER,d BLOB,PRIMARY KEY(s,i))');
    q('CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT NOT NULL)');
    // v20: who won each cup
    q('CREATE TABLE IF NOT EXISTS cups(id TEXT PRIMARY KEY,u TEXT NOT NULL,name TEXT NOT NULL,pid TEXT NOT NULL,ch INTEGER NOT NULL,n INTEGER NOT NULL,t INTEGER NOT NULL)');
    try { q("ALTER TABLE cups ADD COLUMN m TEXT DEFAULT 'ffa'") } catch (e) { }
    // v18: gift codes. Every code has its own id, so a deleted name can be used again later. cuse remembers who used what, even if that account is gone
    q('CREATE TABLE IF NOT EXISTS codes(code TEXT PRIMARY KEY,id TEXT NOT NULL,n INTEGER NOT NULL,mx INTEGER NOT NULL,ex INTEGER NOT NULL,live INTEGER NOT NULL,t INTEGER NOT NULL)'); q('CREATE TABLE IF NOT EXISTS cuse(id TEXT NOT NULL,u TEXT NOT NULL,t INTEGER NOT NULL,PRIMARY KEY(id,u))');
    q('CREATE TABLE IF NOT EXISTS gems(u TEXT NOT NULL,k TEXT NOT NULL,n INTEGER NOT NULL,t INTEGER NOT NULL,PRIMARY KEY(u,k))');
    // v5: what each account has honestly earned, a day off for impossible jumps, and the ranked lock for a changed date
    for (const c of ['chk TEXT', 'ban INTEGER DEFAULT 0', 'rlk INTEGER DEFAULT 0']) try { q('ALTER TABLE users ADD COLUMN ' + c) } catch (e) { }
    // v29: a way back in. rc is the player's own recovery code, tc is one the owner made (good for a day). Only scrambled versions are kept
    for (const c of ['rc TEXT', 'tc TEXT', 'tx INTEGER DEFAULT 0']) try { q('ALTER TABLE users ADD COLUMN ' + c) } catch (e) { }
    // v30: notifications, how many people play, and bug reports
    q("CREATE TABLE IF NOT EXISTS push(ep TEXT PRIMARY KEY,k TEXT NOT NULL,a TEXT NOT NULL,u TEXT DEFAULT '',d TEXT NOT NULL,tz INTEGER DEFAULT 0,pf TEXT DEFAULT '{}',t INTEGER NOT NULL,bz INTEGER DEFAULT 0)"); q('CREATE INDEX IF NOT EXISTS pu ON push(u)');
    q("CREATE TABLE IF NOT EXISTS pq(id INTEGER PRIMARY KEY,ep TEXT NOT NULL,b TEXT NOT NULL,at INTEGER NOT NULL,n INTEGER DEFAULT 0,ex INTEGER NOT NULL)"); q('CREATE INDEX IF NOT EXISTS pqa ON pq(at)');
    q("CREATE TABLE IF NOT EXISTS sent(id TEXT PRIMARY KEY,t INTEGER NOT NULL,w TEXT NOT NULL,h TEXT NOT NULL,b TEXT NOT NULL,c TEXT NOT NULL,n INTEGER NOT NULL,o INTEGER DEFAULT 0)");
    q("CREATE TABLE IF NOT EXISTS dev(d TEXT PRIMARY KEY,u TEXT DEFAULT '',made INTEGER NOT NULL,seen INTEGER NOT NULL,bk INTEGER DEFAULT 0)"); try { q('ALTER TABLE dev ADD COLUMN fin INTEGER DEFAULT 0') } catch (e) { } q('CREATE TABLE IF NOT EXISTS onl(h INTEGER PRIMARY KEY,mx INTEGER NOT NULL)');
    q("CREATE TABLE IF NOT EXISTS bugs(id TEXT PRIMARY KEY,k TEXT NOT NULL,x TEXT NOT NULL,i TEXT NOT NULL,u TEXT NOT NULL,n INTEGER DEFAULT 1,t INTEGER NOT NULL)");
    q('CREATE TABLE IF NOT EXISTS gifts(id TEXT PRIMARY KEY,a TEXT NOT NULL,b TEXT NOT NULL,n TEXT NOT NULL,k TEXT NOT NULL,i TEXT NOT NULL,p INTEGER NOT NULL,t INTEGER NOT NULL,got INTEGER DEFAULT 0)'); q('CREATE INDEX IF NOT EXISTS gb ON gifts(b,got)');
    // v34: player reports. rep is the report, evi and evp are the clips and pictures cut in pieces, mlog says who was really in a match, modlog is every admin action and never gets edited
    q('CREATE TABLE IF NOT EXISTS rep(id TEXT PRIMARY KEY,a TEXT NOT NULL,ap TEXT NOT NULL,an TEXT NOT NULL,b TEXT NOT NULL,bp TEXT NOT NULL,bn TEXT NOT NULL,why TEXT NOT NULL,x TEXT NOT NULL,mid TEXT NOT NULL,mi TEXT NOT NULL,ok INTEGER NOT NULL,st TEXT NOT NULL,t INTEGER NOT NULL,dt INTEGER DEFAULT 0)'); q('CREATE INDEX IF NOT EXISTS rst ON rep(st,t)'); q('CREATE INDEX IF NOT EXISTS ra ON rep(a,t)'); q('CREATE INDEX IF NOT EXISTS rb ON rep(b,t)');
    q('CREATE TABLE IF NOT EXISTS evi(id TEXT PRIMARY KEY,r TEXT NOT NULL,k TEXT NOT NULL,ty TEXT NOT NULL,n INTEGER NOT NULL,t INTEGER NOT NULL)'); q('CREATE INDEX IF NOT EXISTS er ON evi(r)'); q('CREATE TABLE IF NOT EXISTS evp(e TEXT NOT NULL,i INTEGER NOT NULL,d BLOB NOT NULL,PRIMARY KEY(e,i))');
    q('CREATE TABLE IF NOT EXISTS mlog(m TEXT PRIMARY KEY,g TEXT NOT NULL,us TEXT NOT NULL,t INTEGER NOT NULL)'); q('CREATE INDEX IF NOT EXISTS mt ON mlog(t)');
    q('CREATE TABLE IF NOT EXISTS modlog(id TEXT PRIMARY KEY,t INTEGER NOT NULL,who TEXT NOT NULL,act TEXT NOT NULL,r TEXT NOT NULL,u TEXT NOT NULL,n TEXT NOT NULL,x TEXT NOT NULL)'); q('CREATE INDEX IF NOT EXISTS mlt ON modlog(t)'); q('CREATE INDEX IF NOT EXISTS mlr ON modlog(r)');
    q('CREATE TABLE IF NOT EXISTS warn(id TEXT PRIMARY KEY,u TEXT NOT NULL,x TEXT NOT NULL,t INTEGER NOT NULL,seen INTEGER DEFAULT 0)'); q('CREATE INDEX IF NOT EXISTS wu ON warn(u,seen)');
    try { q("ALTER TABLE users ADD COLUMN bw TEXT DEFAULT ''") } catch (e) { }
    { const M = this.matches; M.set = (k, m) => { Map.prototype.set.call(M, k, m); try { const L = [m.a, m.b, ...(m.A || []), ...(m.B || []), ...(m.L || [])].filter(Boolean); if (L.length > 1) this.sql.exec('INSERT OR IGNORE INTO mlog(m,g,us,t) VALUES(?,?,?,?)', k, m.u ? 'online' : 'ranked', JSON.stringify(L), now()) } catch (e) { } return M } }
    try { q("ALTER TABLE users ADD COLUMN tos TEXT DEFAULT ''") } catch (e) { }
    try { q("ALTER TABLE users ADD COLUMN tkn INTEGER DEFAULT 0") } catch (e) { }
  }
  // ---------- NOTIFICATIONS: a waiting line in the database, 40 at a time, so nothing gets lost and nothing gets sent twice
  keys() { return this.vk || (this.vk = (async () => { let v = this.kv('vapid'); if (!v) { const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); v = this.kv('vapid') || this.kv('vapid', JSON.stringify({ p: b64u(await crypto.subtle.exportKey('raw', k.publicKey)), j: await crypto.subtle.exportKey('jwk', k.privateKey) })) } v = JSON.parse(v); return { p: v.p, k: await crypto.subtle.importKey('jwk', v.j, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']) } })().catch(e => { this.vk = null; throw e })) }
  async pass(ep) { const aud = new URL(ep).origin, c = (this.jw = this.jw || {})[aud]; if (c && c.x > now()) return c.v; const V = await this.keys(), h = b64u(utf('{"typ":"JWT","alg":"ES256"}')) + '.' + b64u(utf(JSON.stringify({ aud, exp: Math.floor(now() / 1000) + 43200, sub: 'https://homieverse.homieverse.workers.dev' }))), v = 'vapid t=' + h + '.' + b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, V.k, utf(h))) + ', k=' + V.p; this.jw[aud] = { v, x: now() + 6 * HOUR }; return v }
  async post(r, b) { return fetch(r.ep, { method: 'POST', headers: { TTL: '14400', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: await this.pass(r.ep) }, body: await pushSeal(r.k, r.a, b) }) }
  hour(tz) { return new Date(now() + (tz || 0) * 6e4).getUTCHours() }
  wants(r, k) { try { return JSON.parse(r.pf || '{}')[k] !== 0 } catch (e) { return true } }
  // o: { t title, b words, u where a tap goes, g replaces an older one of the same kind }. late: hold it till 9 in the morning where they are instead of waking them up
  line(L, o, late) { const t = now(); for (const r of L) { let at = t; if (late) { const h = this.hour(r.tz); if (h >= 22 || h < 9) { const m = (h >= 22 ? 33 - h : 9 - h) * HOUR, z = (t + (r.tz || 0) * 6e4) % HOUR; at = t + m - z } } this.sql.exec('INSERT INTO pq(ep,b,at,ex) VALUES(?,?,?,?)', r.ep, JSON.stringify(o), at, at + 4 * HOUR) } if (L.length) { this.wake(); this.pump() } return L.length }
  async pump() {
    if (this.pmp) return; this.pmp = 1; try {
      const L = this.sql.exec('SELECT * FROM pq WHERE at<=? ORDER BY at,id LIMIT 40', now()).toArray(); for (const q of L) this.sql.exec('UPDATE pq SET at=?,n=n+1 WHERE id=?', now() + 3e5, q.id);
      const one = async q => { const r = this.one('SELECT * FROM push WHERE ep=?', q.ep); let c = 0; if (r && q.ex > now()) try { c = (await this.post(r, q.b)).status } catch (e) { c = 599 } if (c === 404 || c === 410) this.sql.exec('DELETE FROM push WHERE ep=?', q.ep); if (!((c === 429 || c >= 500) && q.n < 3)) this.sql.exec('DELETE FROM pq WHERE id=?', q.id) };
      for (let i = 0; i < L.length; i += 8) await Promise.all(L.slice(i, i + 8).map(one))
    } catch (e) { } finally { this.pmp = 0; this.wake() }
  }
  // the next time something has to happen by itself: the waiting line, or a cup opening while nobody is on
  wake() { const t = now(), a = (this.one('SELECT MIN(at) a FROM pq') || {}).a, z = cupSlot(t).a, L = [a, z && (z > t ? z : this.kv('cupl') !== 'c' + z ? t : 0)].filter(Boolean); if (!L.length) return; const at = Math.max(t + 1000, Math.min(...L)); if (this.st.setAlarm) { if (this.al === at) return; this.al = at; try { const p = this.st.setAlarm(at); p && p.catch && p.catch(() => { this.al = 0 }) } catch (e) { this.al = 0 } } else { this.al = at; clearTimeout(this.alT); this.alT = setTimeout(() => this.alarm(), Math.min(at - t, 2e9)); this.alT.unref && this.alT.unref() } }
  async alarm() { this.al = 0; this.repOld(); if (!this.cupOn()) this.cupTick(); await this.pump() }
  subs(id, k) { return this.sql.exec('SELECT * FROM push WHERE u=?', id).toArray().filter(r => this.wants(r, k)) }
  // something for one person who does not have the game open
  tell(id, k, o) { return this.live.has(id) ? 0 : this.line(this.subs(id, k), o) }
  gifted(o, me) { this.tell(o.id, 'soc', { t: me.name + ' sent you a gift', b: 'Open HOMIEVERSE and unwrap it.', u: '', g: 'gift' }) }
  // when they were last on, from their account or from the phone itself
  static ALL = "SELECT p.*,MAX(COALESCE(x.seen,0),COALESCE(v.seen,0),CASE WHEN x.id IS NULL AND v.d IS NULL THEN p.t ELSE 0 END) sn FROM push p LEFT JOIN users x ON x.id=p.u LEFT JOIN dev v ON v.d=p.d";
  cupNews(c) { const n = { solos: 'SOLOS', duos: 'DUOS', ffa: 'FREE FOR ALL' }[c.m]; this.line(this.sql.exec(Hub.ALL).toArray().filter(r => r.sn > now() - 30 * DAY && this.wants(r, 'cup') && !this.live.has(r.u) && this.hour(r.tz) >= 9 && this.hour(r.tz) < 23), { t: n + ' CUP is open', b: 'You got 10 minutes to sign up. The more homies join, the bigger the prize, up to 1,000 Verse Gems.', u: '?e=cup', g: 'cup' }) }
  // ---------- "it's packed right now". Way more people than normal for this hour, or a couple of your own homies. Once a day at the most
  crowd(me) {
    const t = now(), h = Math.floor(t / HOUR), n = this.live.size, top = +this.kv('peak') || 0; if (n > top) { this.kv('peak', n); this.kv('peakt', t) } const o = this.one('SELECT mx FROM onl WHERE h=?', h); if (!o) { this.sql.exec('INSERT INTO onl(h,mx) VALUES(?,?)', h, n); this.sql.exec('DELETE FROM onl WHERE h<?', h - 24 * 60) } else if (n > o.mx) this.sql.exec('UPDATE onl SET mx=? WHERE h=?', n, h);
    const ok = r => r.bz < t - 20 * HOUR && this.wants(r, 'busy') && !this.live.has(r.u) && this.hour(r.tz) >= 10 && this.hour(r.tz) < 22, on = i => this.friends(i).filter(f => this.live.has(f.id)), hit = (r, o) => { this.sql.exec('UPDATE push SET bz=? WHERE ep=?', t, r.ep); this.line([r], { ...o, u: '', g: 'busy' }) }, pals = F => F[0].name + (F.length > 2 ? ' and ' + (F.length - 1) + ' other homies are' : F.length > 1 ? ' and ' + F[1].name + ' are' : ' is') + ' on right now';
    if (this.limit('pl' + me.id, 1, 6e5)) for (const f of this.friends(me.id)) if (!this.live.has(f.id) && (f.seen || 0) > t - 14 * DAY) { const L = this.subs(f.id, 'busy').filter(ok); if (!L.length) continue; const F = on(f.id); if (F.length > 1) for (const r of L) hit(r, { t: 'Your homies are on', b: pals(F) + '. Hop in.' }) }
    if (n < 5 || t - (+this.kv('bzt') || 0) < 20 * HOUR) return; const q = this.one('SELECT SUM(mx) s,MIN(h) f FROM onl WHERE h<? AND h>=? AND (?-h)%24=0', h, h - 336, h), first = (this.one('SELECT MIN(h) f FROM onl') || {}).f || h, days = Math.min(14, Math.floor((h - first) / 24)), usual = days ? (q.s || 0) / days : 0; if (n < usual * 2) return;
    this.kv('bzt', t); for (const r of this.sql.exec(Hub.ALL).toArray()) if (r.sn > t - 14 * DAY && ok(r)) { const F = r.u ? on(r.u) : []; hit(r, { t: 'The Homieverse is packed right now', b: F.length ? pals(F) + '. Hop in and throw hands.' : n + ' homies are on. Hop in and throw hands.' }) }
  }
  // ---------- the owner's own messages
  aim(w, d) { const t = now(), L = this.sql.exec(Hub.ALL).toArray().filter(r => w === 'all' || (w === 'on' ? r.sn >= t - d * DAY : r.sn < t - d * DAY)); return L }
  folk(L) { return new Set(L.map(r => r.u || r.d)).size }
  pushAdm(me, b) {
    if (!this.adm(me)) return J({ e: 'No' }, 403); const w = ['on', 'off', 'all'].includes(b.w) ? b.w : 'all', d = Math.max(1, Math.min(180, Math.floor(+b.days) || 14)), t = now();
    const cnt = () => { const A = this.aim(w, d), all = w === 'all' ? this.one("SELECT (SELECT COUNT(*) FROM users WHERE low<>'hvadmin')+(SELECT COUNT(*) FROM dev WHERE u=?) n", '').n : this.one("SELECT (SELECT COUNT(*) FROM users WHERE low<>'hvadmin' AND seen" + (w === 'on' ? '>=' : '<') + '?)+(SELECT COUNT(*) FROM dev WHERE u=? AND seen' + (w === 'on' ? '>=' : '<') + '?) n', t - d * DAY, '', t - d * DAY).n; return { reach: this.folk(A.filter(r => this.wants(r, 'news'))), all } };
    if (b.a === 'look') return J({ ok: 1, ...cnt(), L: this.sql.exec('SELECT * FROM sent ORDER BY t DESC LIMIT 8').toArray(), C: this.codes().filter(c => c.live !== 0).map(c => c.c).slice(0, 20) });
    if (b.a !== 'send' && b.a !== 'test') return J({ e: 'No' }, 400); const cl = (v, n) => String(v || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n), h = cl(b.h, 50), x = cl(b.b, 170), c = this.code(b.c); if (!h || !x) return J({ e: 'It needs a title and a message' }, 400);
    if (c) { const q = this.one('SELECT * FROM codes WHERE code=?', c); if (!q || !q.live || q.ex && q.ex < t) return J({ e: 'That gift code is not on. Make it in GIFT CODES first' }, 400) }
    const id = rnd(5), o = { t: h, b: x + (c ? '\nCode: ' + c : ''), u: '?n=' + id + (c ? '&c=' + c : ''), g: 'news' };
    if (b.a === 'test') { const r = this.one('SELECT * FROM push WHERE ep=?', String(b.ep || '')); if (!r) return J({ e: 'Turn on notifications on this phone first' }, 400); this.line([r], { ...o, g: 'test' }); return J({ ok: 1 }) }
    if (!this.limit('ps', 6, DAY)) return J({ e: '6 a day is the most, or people will turn them off' }, 429); const L = this.aim(w, d).filter(r => this.wants(r, 'news')); if (!L.length) return J({ e: 'Nobody in that group has notifications on yet' }, 400);
    this.sql.exec('INSERT INTO sent(id,t,w,h,b,c,n) VALUES(?,?,?,?,?,?,?)', id, t, w + (w === 'all' ? '' : d), h, x, c, this.folk(L)); this.line(L, o, 1); return J({ ok: 1, n: this.folk(L), ...cnt(), L: this.sql.exec('SELECT * FROM sent ORDER BY t DESC LIMIT 8').toArray() })
  }
  // ---------- how many people play. A phone without an account is one random number and two dates, nothing else
  async hi(b, ip) {
    if (!/^[a-f0-9]{32}$/.test(b.d || '')) return J({ e: 'No' }, 400); if (!this.limit('hi' + ip, 200, 6e5)) return J({ e: 'Slow down' }, 429); const t = now(), me = b.t ? await this.user(b.t) : null, u = me && !this.adm(me) ? me.id : '', r = this.one('SELECT * FROM dev WHERE d=?', b.d);
    if (r) this.sql.exec('UPDATE dev SET u=?,seen=?,bk=? WHERE d=?', u || (b.o ? '' : r.u), t, r.bk || t - r.made > 20 * HOUR && t - r.made < 52 * HOUR ? 1 : 0, b.d); else if (this.limit('hn' + ip, 30, DAY)) this.sql.exec('INSERT INTO dev(d,u,made,seen) VALUES(?,?,?,?)', b.d, u, t, t); if (b.f) this.sql.exec('UPDATE dev SET fin=1 WHERE d=?', b.d); if (!this.kv('fin0')) this.kv('fin0', String(t));
    if (me) { this.sql.exec('UPDATE users SET seen=? WHERE id=?', t, me.id); if (!this.adm(me) && !me.dv && this.one('SELECT COUNT(*) n FROM users WHERE dv=?', b.d).n < 2) this.sql.exec('UPDATE users SET dv=? WHERE id=?', b.d, me.id) } this.sql.exec('UPDATE push SET u=? WHERE d=? AND u<>?', me ? me.id : b.o ? '' : r ? r.u : '', b.d, me ? me.id : b.o ? '' : r ? r.u : ''); if (typeof b.n === 'string' && /^\w{4,24}$/.test(b.n) && this.limit('no' + b.n + b.d, 1, 30 * DAY)) this.sql.exec('UPDATE sent SET o=o+1 WHERE id=?', b.n);
    return J({ ok: 1, vk: (await this.keys()).p })
  }
  async sub(b, ip) {
    if (!this.limit('su' + ip, 60, 6e5)) return J({ e: 'Slow down' }, 429); const q = b.sub || {}, k = q.keys || {}, ep = String(q.endpoint || b.ep || ''); if (b.off) { if (/^[a-f0-9]{32}$/.test(b.d || '')) this.sql.exec('DELETE FROM push WHERE ep=? AND d=?', ep, b.d); return J({ ok: 1 }) }
    let ok = pushHost(ep) && /^[a-f0-9]{32}$/.test(b.d || ''); try { ok = ok && unb(k.p256dh).length === 65 && unb(k.auth).length === 16 } catch (e) { ok = false } if (!ok) return J({ e: 'This browser can not get notifications' }, 400);
    const me = b.t ? await this.user(b.t) : null, pf = {}; for (const z of PKIND) pf[z] = b.pf && b.pf[z] === 0 ? 0 : 1; const tz = Math.max(-840, Math.min(840, Math.round(+b.tz) || 0)), had = this.one('SELECT bz FROM push WHERE ep=?', ep); if (!had && this.one('SELECT COUNT(*) n FROM push WHERE d=?', b.d).n > 3) this.sql.exec('DELETE FROM push WHERE d=?', b.d);
    this.sql.exec('INSERT OR REPLACE INTO push(ep,k,a,u,d,tz,pf,t,bz) VALUES(?,?,?,?,?,?,?,?,?)', ep, k.p256dh, k.auth, me ? me.id : '', b.d, tz, JSON.stringify(pf), now(), had ? had.bz : 0); return J({ ok: 1 })
  }
  stats(me) {
    if (!this.adm(me)) return J({ e: 'No' }, 403); const t = now(), n = (q, ...a) => this.one(q, ...a).n, A = "SELECT COUNT(*) n FROM users WHERE low<>'hvadmin'", B = "SELECT COUNT(*) n FROM dev WHERE u=''", old = n('SELECT COUNT(*) n FROM dev WHERE made>? AND made<?', t - 30 * DAY, t - 52 * HOUR), on = this.live.size;
    return J({ ok: 1, on, guest: n(B + ' AND seen>?', t - 42e4), fight: [...this.live.values()].filter(v => v.st === 'fight').length, peak: Math.max(on, +this.kv('peak') || 0), peakt: +this.kv('peakt') || 0, acc: n(A), anon: n(B), day: n(A + ' AND made>?', t - DAY) + n(B + ' AND made>?', t - DAY), week: n(A + ' AND made>?', t - 7 * DAY) + n(B + ' AND made>?', t - 7 * DAY), act1: n(A + ' AND seen>?', t - DAY) + n(B + ' AND seen>?', t - DAY), act7: n(A + ' AND seen>?', t - 7 * DAY) + n(B + ' AND seen>?', t - 7 * DAY), old, back: old ? Math.round(100 * n('SELECT COUNT(*) n FROM dev WHERE made>? AND made<? AND bk=1', t - 30 * DAY, t - 52 * HOUR) / old) : -1, fin: (() => { const f0 = Math.max(+this.kv('fin0') || t, t - 30 * DAY), a = n('SELECT COUNT(*) n FROM dev WHERE made>=?', f0); return a > 4 ? Math.round(100 * n('SELECT COUNT(*) n FROM dev WHERE made>=? AND fin=1', f0) / a) : -1 })(), push: this.folk(this.sql.exec('SELECT * FROM push').toArray()), H: this.sql.exec('SELECT h,mx FROM onl WHERE h>? ORDER BY h', Math.floor(t / HOUR) - 24).toArray(), now: t, bugs: n('SELECT COUNT(*) n FROM bugs WHERE t>?', t - 7 * DAY) })
  }
  // ---------- something broke: typed by a player, or caught by the game by itself. The same crash only counts up
  // everything that goes when an account goes
  dvOf(id) { const x = this.one('SELECT dv FROM users WHERE id=?', id); return x && x.dv || '' }
  sameDv(a, b) { const x = this.dvOf(a); return !!x && x === this.dvOf(b) }
  erase(me) { this.sql.exec('DELETE FROM tokens WHERE u=?', me.id); this.sql.exec('DELETE FROM users WHERE id=?', me.id); this.sql.exec('DELETE FROM push WHERE u=?', me.id); this.sql.exec("UPDATE dev SET u='' WHERE u=?", me.id); this.sql.exec("UPDATE bugs SET u='' WHERE u=?", me.name); for (const g of this.sql.exec("SELECT id,a FROM gifts WHERE b=? AND k='pass' AND got=0", me.id).toArray()) this.passBack(g); this.sql.exec("UPDATE gifts SET a='',n='A homie' WHERE a=? AND k='pass' AND got=0", me.id); this.sql.exec('DELETE FROM gifts WHERE a=? OR b=?', me.id, me.id); this.repForget(me.id); this.sql.exec('DELETE FROM gems WHERE u=?', me.id); { const y = this.ptOf(me.id); if (y) this.ptOut(y, me.id) } const L = this.friends(me.id); this.sql.exec('DELETE FROM fr WHERE a=? OR b=?', me.id, me.id); for (const f of L) this.tellBook(f.id) }
  // somebody said they are under 13: forget this device, its notifications and its account
  async minor(b, ip) {
    if (!this.limit('mi' + ip, 20, HOUR)) return J({ e: 'Slow down' }, 429); const me = b.t ? await this.user(b.t) : null; if (me && this.adm(me)) return J({ e: 'Not this account' }, 400);
    if (/^[a-f0-9]{32}$/.test(b.d || '')) { this.sql.exec('DELETE FROM push WHERE d=?', b.d); this.sql.exec('DELETE FROM dev WHERE d=?', b.d) }
    if (me) { const v = this.live.get(me.id); this.erase(me); if (v) try { v.ws.close(1000, 'bye') } catch (e) { } } return J({ ok: 1, gone: me ? 1 : 0 })
  }
  // the relay in the middle for fights and voice. With TURN_ID and TURN_KEY in Cloudflare it hands out a pass that runs out by itself. The real key never leaves the server
  async ice(ip) {
    if (!this.limit('ice' + ip, 60, 6e5)) return J({ e: 'Slow down' }, 429); const id = String(this.env.TURN_ID || '').trim(), key = String(this.env.TURN_KEY || '').trim(); if (!/^[a-f0-9]{16,64}$/i.test(id) || key.length < 20) return J({ ok: 1, on: 0 });
    const c = this.iceC; if (c && c.x > now()) return J({ ok: 1, on: 1, L: c.L, x: c.x }); if (this.iceB > now()) return J({ ok: 1, on: 0, bad: 1 });
    if (!this.iceP) this.iceP = (async () => {
      try {
        const r = await fetch((this.env.TURN_API || 'https://rtc.live.cloudflare.com') + '/v1/turn/keys/' + id + '/credentials/generate-ice-servers', { method: 'POST', headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: '{"ttl":21600}' }), j = await r.json();
        const L = [].concat(j.iceServers || []).map(q => ({ urls: [].concat(q.urls || []).filter(u => /^turns?:/.test(u) && !/:53(\?|$)/.test(u)), username: q.username, credential: q.credential })).filter(q => q.urls.length && q.username && q.credential); if (!L.length) throw 0; this.iceC = { L, x: now() + 2 * HOUR }
      } catch (e) { this.iceB = now() + 6e4 } this.iceP = null
    })();
    await this.iceP; return J(this.iceC && this.iceC.x > now() ? { ok: 1, on: 1, L: this.iceC.L, x: this.iceC.x } : { ok: 1, on: 0, bad: 1 })
  }
  // ---------- PLAYER REPORTS
  repN() { return this.one("SELECT COUNT(*) n FROM rep WHERE st IN ('new','look')").n }
  warned(id) { const r = this.one('SELECT id,x,t FROM warn WHERE u=? AND seen=0 ORDER BY t LIMIT 1', id); return r || undefined }
  async report(me, b, ip) {
    if (this.adm(me)) return J({ e: 'The admin account can not send reports' }, 400); const t = now(), pid = String(b.pid || '').toUpperCase(); if (!/^[A-Z0-9]{8}$/.test(pid) || !REP.why.includes(b.why)) return J({ e: 'Pick a player and a reason' }, 400);
    const o = this.one('SELECT id,pid,name,low FROM users WHERE pid=?', pid); if (!o || this.adm(o)) return J({ e: 'That player has no account to report' }, 404); if (o.id === me.id) return J({ e: 'You can not report yourself' }, 400);
    const mid = String(b.mid || '').replace(/[^\w-]/g, '').slice(0, 40), n = (q, ...a) => this.one('SELECT COUNT(*) n FROM rep WHERE a=? AND ' + q, me.id, ...a).n;
    if (n('b=? AND mid=? AND t>?', o.id, mid, t - DAY)) return J({ e: 'You already reported ' + o.name + ' for this match', dup: 1 }, 409); if (n('b=? AND t>?', o.id, t - DAY) >= 3) return J({ e: 'You already reported ' + o.name + ' a few times today. We have it', dup: 1 }, 409);
    if (n('t>?', t - HOUR) >= REP.hour || n('t>?', t - DAY) >= REP.day || !this.limit('rp' + ip, 15, HOUR)) return J({ e: 'That is a lot of reports. Try again later' }, 429);
    // was that really their match? The server's own list says so. If it does not know, the admin sees that
    let ok = 0; { const m = mid && this.one('SELECT us FROM mlog WHERE m=?', mid); if (m) { const L = JSON.parse(m.us); ok = L.includes(me.id) && L.includes(o.id) ? 1 : 2 } }
    const q = b.mi && typeof b.mi === 'object' ? b.mi : {}, mi = JSON.stringify({ m: words(q.m, 24), s: words(q.s, 30), sc: words(q.sc, 40), c: words(q.c, 40), v: words(q.v, 12), i: words(q.i, 80), at: +q.at > 0 ? Math.min(t, Math.floor(+q.at)) : 0 }), id = 'R' + rnd(5).toUpperCase();
    this.sql.exec('INSERT INTO rep(id,a,ap,an,b,bp,bn,why,x,mid,mi,ok,st,t) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)', id, me.id, me.pid || '', me.name, o.id, o.pid, o.name, b.why, words(b.x, 600), mid, mi, ok, 'new', t);
    { const a = this.one("SELECT id FROM users WHERE low='hvadmin'"); if (a) this.push(a.id, { k: 'rep', n: this.repN() }) } this.repOld(); return J({ ok: 1, id })
  }
  // one clip or picture. The first line says who is sending it, the rest is the file
  async repFile(req, ip) {
    if (+req.headers.get('content-length') > REP.clip + 2000) return J({ e: 'That file is too big' }, 413); if (!this.limit('rf' + ip, 60, HOUR)) return J({ e: 'Slow down' }, 429);
    const all = new Uint8Array(await req.arrayBuffer()), cut = all.subarray(0, 400).indexOf(10); let h; try { h = JSON.parse(new TextDecoder().decode(all.subarray(0, cut))) } catch (e) { } if (cut < 2 || !h) return J({ e: 'Bad file' }, 400);
    const me = await this.user(h.t); if (!me) return J({ e: 'Log in again', out: 1 }, 401); if (me.ban > now()) return J(this.banned(me), 403); const r = this.one('SELECT * FROM rep WHERE id=?', String(h.r || '')); if (!r || r.a !== me.id || now() - r.t > REP.win || !['new', 'look'].includes(r.st)) return J({ e: 'That report is closed' }, 404);
    const d = all.subarray(cut + 1), k = h.k === 'v' ? 'v' : 's', ty = magic(d); if (!ty || (k === 'v') !== ty.startsWith('video/')) return J({ e: k === 'v' ? 'That clip did not record right' : 'Only PNG, JPG and WEBP pictures work' }, 415); if (d.length > (k === 'v' ? REP.clip : REP.shot)) return J({ e: 'That file is too big' }, 413);
    const L = this.sql.exec('SELECT k,n FROM evi WHERE r=?', r.id).toArray(); if (L.filter(e => e.k === k).length >= (k === 'v' ? REP.clips : REP.shots)) return J({ e: 'That is the most you can add' }, 409); if (L.reduce((n, e) => n + e.n, d.length) > REP.all) return J({ e: 'That is too much for one report' }, 413);
    if (!this.repRoom(d.length)) return J({ e: 'Storage is full right now. Your report still went through' }, 507);
    const id = rnd(12), n = Math.ceil(d.length / REP.part); this.sql.exec('INSERT INTO evi(id,r,k,ty,n,t) VALUES(?,?,?,?,?,?)', id, r.id, k, ty, d.length, now()); for (let i = 0; i < n; i++) this.sql.exec('INSERT INTO evp(e,i,d) VALUES(?,?,?)', id, i, d.slice(i * REP.part, (i + 1) * REP.part).buffer); return J({ ok: 1 })
  }
  repDrop(r) { for (const e of this.sql.exec('SELECT id FROM evi WHERE r=?', r).toArray()) this.sql.exec('DELETE FROM evp WHERE e=?', e.id); this.sql.exec('DELETE FROM evi WHERE r=?', r) }
  // full? The oldest finished reports lose their files first. Open ones never do
  repRoom(n) { for (let k = 0; k < 40; k++) { if (this.one('SELECT COALESCE(SUM(n),0) n FROM evi').n + n <= REP.cap) return true; const r = this.one("SELECT r.id FROM rep r JOIN evi e ON e.r=r.id WHERE r.st NOT IN ('new','look') ORDER BY r.t LIMIT 1"); if (!r) return false; this.repDrop(r.id) } return false }
  repOld() { const t = now(); if (t - (this.repT || 0) < HOUR) return; this.repT = t; for (const r of this.sql.exec("SELECT DISTINCT r.id FROM rep r JOIN evi e ON e.r=r.id WHERE r.t<? OR (r.dt>0 AND r.dt<?) LIMIT 50", t - REP.keep, t - REP.done).toArray()) this.repDrop(r.id); this.sql.exec('DELETE FROM rep WHERE t<?', t - REP.rows); this.sql.exec('DELETE FROM mlog WHERE t<?', t - 30 * DAY) }
  // somebody deleted their account: what they sent goes, and their name comes off the rest
  repForget(id) { for (const r of this.sql.exec('SELECT id FROM rep WHERE a=? OR b=?', id, id).toArray()) this.repDrop(r.id); this.sql.exec('DELETE FROM rep WHERE a=?', id); this.sql.exec("UPDATE rep SET b='',bp='',bn='Deleted account' WHERE b=?", id); this.sql.exec('DELETE FROM warn WHERE u=?', id); this.sql.exec("UPDATE modlog SET u='',n='Deleted account' WHERE u=?", id) }
  modLog(me, act, r, u, x) { this.sql.exec('INSERT INTO modlog(id,t,who,act,r,u,n,x) VALUES(?,?,?,?,?,?,?,?)', rnd(8), now(), me.name, act, r || '', u ? u.id : '', u ? u.name : '', words(x, 400)) }
  repUser(id) { const u = id && this.one('SELECT * FROM users WHERE id=?', id); if (!u) return null; const n = (q, ...a) => this.one(q, ...a).n; return { ...this.card(u), made: u.made || 0, seen: u.seen || 0, w: u.w, l: u.l, rp: u.rp || 0, flags: u.flags || 0, ban: u.ban > now() ? u.ban : 0, bw: u.bw || '', got: n('SELECT COUNT(*) n FROM rep WHERE b=?', id), by: n('SELECT COUNT(DISTINCT a) n FROM rep WHERE b=?', id), sent: n('SELECT COUNT(*) n FROM rep WHERE a=?', id), bad: n("SELECT COUNT(*) n FROM rep WHERE a=? AND st='no'", id), warns: n('SELECT COUNT(*) n FROM warn WHERE u=?', id) } }
  async admRep(me, b) {
    if (!this.adm(me)) return J({ e: 'No' }, 403); this.repOld(); const t = now(), row = r => ({ id: r.id, ap: r.ap, an: r.an, bp: r.bp, bn: r.bn, why: r.why, x: r.x, mid: r.mid, ok: r.ok, st: r.st, t: r.t, dt: r.dt, mi: JSON.parse(r.mi || '{}') });
    if (b.a === 'list') { const o = Math.max(0, Math.min(1e5, b.o | 0)), w = { open: "st IN ('new','look')", done: "st='done'", no: "st='no'" }[b.s] || '1=1', L = this.sql.exec('SELECT * FROM rep WHERE ' + w + ' ORDER BY t DESC LIMIT 21 OFFSET ?', o).toArray(); return J({ ok: 1, now: t, n: this.repN(), more: L.length > 20 ? 1 : 0, L: L.slice(0, 20).map(r => ({ ...row(r), mi: undefined, e: this.one('SELECT COUNT(*) n FROM evi WHERE r=?', r.id).n, k: r.b ? this.one("SELECT COUNT(*) n FROM rep WHERE b=? AND st IN ('new','look')", r.b).n : 0 })) }) }
    if (b.a === 'log') { const o = Math.max(0, Math.min(1e5, b.o | 0)), L = this.sql.exec('SELECT * FROM modlog ORDER BY t DESC,id LIMIT 31 OFFSET ?', o).toArray(); return J({ ok: 1, now: t, more: L.length > 30 ? 1 : 0, L: L.slice(0, 30).map(q => ({ t: q.t, who: q.who, act: q.act, r: q.r, n: q.n, x: q.x })) }) }
    if (b.a === 'file') { const e = this.one('SELECT * FROM evi WHERE id=?', String(b.id || '')); if (!e) return J({ e: 'That file is gone' }, 404); const L = this.sql.exec('SELECT d FROM evp WHERE e=? ORDER BY i', e.id).toArray().map(q => new Uint8Array(q.d)); this.modLog(me, 'opened evidence', e.r, null, e.k === 'v' ? 'clip' : 'picture'); return new Response(glue(...L), { headers: { ...CORS, 'content-type': e.ty, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-disposition': 'attachment' } }) }
    const r = this.one('SELECT * FROM rep WHERE id=?', String(b.id || '')); if (!r) return J({ e: 'That report is gone' }, 404); const o = r.b ? this.one('SELECT * FROM users WHERE id=?', r.b) : null, x = words(b.x, 400);
    const see = () => { const z = this.one('SELECT * FROM rep WHERE id=?', r.id), m = z.mid && this.one('SELECT * FROM mlog WHERE m=?', z.mid); return J({ ok: 1, now: t, n: this.repN(), r: row(z), A: this.repUser(z.a), B: this.repUser(z.b), M: m ? { g: m.g, t: m.t, L: JSON.parse(m.us).map(i => (this.one('SELECT name FROM users WHERE id=?', i) || { name: 'Deleted account' }).name) } : null, E: this.sql.exec('SELECT id,k,ty,n FROM evi WHERE r=? ORDER BY k DESC,t,rowid', z.id).toArray(), H: this.sql.exec('SELECT t,who,act,n,x FROM modlog WHERE r=? ORDER BY t DESC,rowid DESC LIMIT 40', z.id).toArray(), O: z.b ? this.sql.exec('SELECT id,why,st,t,an FROM rep WHERE b=? AND id<>? ORDER BY t DESC LIMIT 8', z.b, z.id).toArray() : [] }) };
    if (b.a === 'see') { if (r.st === 'new') this.sql.exec("UPDATE rep SET st='look' WHERE id=?", r.id); return see() }
    if (b.a === 'note') { if (x.length < 2) return J({ e: 'Write something first' }, 400); this.modLog(me, 'note', r.id, null, x); return see() }
    if (b.a === 'st') { const v = { done: 'resolved', no: 'dismissed', look: 'reopened' }[b.v]; if (!v) return J({ e: 'No' }, 400); if (r.st !== b.v) { this.sql.exec('UPDATE rep SET st=?,dt=? WHERE id=?', b.v, b.v === 'look' ? 0 : t, r.id); this.modLog(me, v, r.id, o, '') } return see() }
    if (!o) return J({ e: 'That account was deleted' }, 404); if (this.adm(o)) return J({ e: 'No' }, 400);
    if (b.a === 'warn') { if (x.length < 4) return J({ e: 'Say what the warning is for' }, 400); const id = rnd(8); this.sql.exec('INSERT INTO warn(id,u,x,t) VALUES(?,?,?,?)', id, o.id, x, t); this.modLog(me, 'warned', r.id, o, x); this.push(o.id, { k: 'wn', w: this.warned(o.id) }); return see() }
    if (b.a === 'ban') {
      const d = [1, 3, 7, 14, 30].includes(b.d) ? b.d : b.d === 'ever' ? 0 : -1; if (d < 0) return J({ e: 'Pick how long' }, 400); if (x.length < 4) return J({ e: 'Say why. They will see it' }, 400); const till = d ? t + d * DAY : REP.ever;
      this.sql.exec('UPDATE users SET ban=?,bw=? WHERE id=?', till, x, o.id); this.modLog(me, d ? 'suspended for ' + d + (d === 1 ? ' day' : ' days') : 'banned for good', r.id, o, x); this.kick(o.id); return see()
    }
    if (b.a === 'free') { this.sql.exec("UPDATE users SET ban=0,bw='' WHERE id=?", o.id); this.modLog(me, 'unbanned', r.id, o, x); this.push(o.id, { k: 'free' }); return see() }
    return J({ e: 'No' }, 400)
  }
  // a locked account leaves everything it is in right away
  kick(id) { const u = this.one('SELECT * FROM users WHERE id=?', id), q = this.queue.get(id); if (q) { this.queue.delete(id); q.send({ e: 'Your account is locked' }); try { q.ws.close(1000, 'locked') } catch (e) { } } this.push(id, { k: 'ban', ...this.banned(u) }); { const y = this.ptOf(id); if (y) this.ptOut(y, id) } { const r = this.roomOf(id); if (r) this.roomOut(r, id, 'kick') } }
  async bug(b, ip) {
    if (!this.limit('bg' + ip, 8, HOUR)) return J({ e: 'Got it. Try again in a while if there is more' }, 429); const cl = (v, n) => String(v || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]+/g, ' ').trim().slice(0, n), k = b.k === 'c' ? 'c' : 'p', x = cl(b.x, k === 'c' ? 300 : 600), i = cl(b.i, 200); if (x.length < 4) return J({ e: 'Tell me a little more' }, 400); const me = b.t ? await this.user(b.t) : null, u = me ? me.name : '';
    const id = k === 'c' ? (await sha('c' + x + (b.v || ''))).slice(0, 16) : rnd(8), o = this.one('SELECT id FROM bugs WHERE id=?', id); if (o) this.sql.exec('UPDATE bugs SET n=n+1,t=?,i=? WHERE id=?', now(), i, id); else { this.sql.exec('INSERT INTO bugs(id,k,x,i,u,t) VALUES(?,?,?,?,?,?)', id, k, x, i, u, now()); this.sql.exec('DELETE FROM bugs WHERE id NOT IN (SELECT id FROM bugs ORDER BY t DESC LIMIT 200)') } return J({ ok: 1 })
  }

  // ---------- HOMIE CUP. The whole cup is one object, saved after every change so a server restart can not lose it. P is people, U is who fights as one: a person, or a team of two in duos
  cup() { if (this.C === undefined) { try { this.C = JSON.parse(this.kv('cup') || 'null') } catch (e) { this.C = null } if (this.C && !this.C.U) this.C = null; if (this.C) for (const p of Object.values(this.C.P)) p.seen = now() } return this.C }
  cupSave() { this.kv('cup', JSON.stringify(this.C)) }
  cupOn() { const c = this.cup(); return c && c.st !== 'done' ? c : null }
  cupOpen(id, at, m) { this.C = { id, m: CUP.M.includes(m) ? m : 'ffa', at, end: at + CUP.join, st: 'open', P: {}, U: {}, R: {}, rd: 0, G: [], next: 0, pod: null, n: 0 }; this.cupTell(1); this.cupNews(this.C); return this.C }
  cupUnit(c, id) { return c.m === 'duos' ? c.P[id] && c.P[id].u : id }
  // what everybody may see. Names and faces, never account ids
  cupPub(id) {
    const t = now(), c = this.cup(), who = i => { const p = c.P[i]; return p ? { pid: p.pid, name: p.name, ch: p.ch } : null }, team = u => (c.U[u] || [u]).map(who).filter(Boolean), L = this.one('SELECT name,ch,pid,t,n,m FROM cups ORDER BY t DESC,id LIMIT 1'), z = cupSlot(t), o = { now: t, at: z.a, am: z.m, last: L || null };
    if (c && (c.st !== 'done' || t - c.over < 9e5)) {
      const me = id && c.P[id], my = me && this.cupUnit(c, id); Object.assign(o, { id: c.id, m: c.m, st: c.st, end: c.end, rd: c.rd, n: c.n || Object.keys(c.P).length, max: CUP.max, gz: cupPay(c.n || Object.keys(c.P).length), next: c.next, few: c.few ? 1 : 0, in: me ? 1 : 0, up: me && !me.out && !me.quit ? 1 : 0, mate: me && me.mate ? who(me.mate) : null, faces: Object.keys(c.P).slice(-24).map(who), G: c.G.slice(0, 40).map(g => ({ s: g.S0.map(team), w: g.done && g.w ? g.S0.indexOf(g.w) : -1, d: g.done ? 1 : 0, me: my && g.S0.includes(my) ? 1 : 0 })), pod: c.pod && c.pod.map(L => L.slice(0, 8).map(team)), pl: me && me.pl || 0, pz: me && me.pz || '' });
      const g = me && !me.quit && c.st === 'run' && c.G.find(g => !g.done && g.S.includes(my) && !g.rep[id]); if (g) o.go = this.cupRoom(c, g)
    }
    return o
  }
  // seats: in duos 0 and 3 are one team, 1 and 2 the other. An empty seat is a CPU. Seat 0 runs the fight, so it has to be somebody who is here
  cupSeats(c, g) { if (c.m !== 'duos') return g.S; const T = g.S.map(u => (c.U[u] || []).filter(i => !(g.rep[i] && g.rep[i].left) && !c.P[i].quit)), a = T[0].slice(), b = (T[1] || []).slice(); if (a.length > 1 && (g.tr % 2 ? this.live.has(a[1]) : !this.live.has(a[0]))) a.reverse(); return [a[0] || '', b[0] || '', b[1] || '', a[1] || ''] }
  cupRoom(c, g) { if (g.mid && !(this.ml = this.ml || new Set()).has(g.mid)) { this.ml.add(g.mid); if (this.ml.size > 3000) this.ml.clear(); const L = g.Q.filter(Boolean); if (L.length > 1) this.sql.exec('INSERT OR IGNORE INTO mlog(m,g,us,t) VALUES(?,?,?,?)', g.mid, 'cup or room', JSON.stringify(L), now()) } return { k: 'cgo', id: c.id, m: c.m, mid: g.mid, code: g.code, rd: c.rd, fin: c.G.length === 1 ? 1 : 0, semi: c.G.length === 2 ? 1 : 0, last: g.tr >= 2 ? 1 : 0, map: g.map, s: g.Q.map(i => i ? c.P[i].pid : ''), nm: g.Q.filter(Boolean).map(i => ({ pid: c.P[i].pid, name: c.P[i].name })), ...(c.room ? { rm: 1, rl: c.rl, tn: c.tn } : {}) } }
  cupTell(all) { this.cupSave(); const c = this.C; for (const id of all ? [...this.live.keys()] : Object.keys(c.P)) this.push(id, { k: 'cup', c: this.cupPub(id) }); if (!this.cupT) this.cupT = setInterval(() => this.cupTick(), 1000) }
  // still here? Losing the connection for a moment is fine. A team is here while one of them is
  cupMan(c, id) { return !c.P[id].quit && (this.live.has(id) || now() - (c.P[id].seen || 0) < 35000) }
  cupHere(c, u) { return (c.U[u] || []).some(i => this.cupMan(c, i)) }
  cupTick() {
    const t = now(); let c = this.cupOn(); if (!c) { const z = cupSlot(t); if (z.a && t >= z.a && this.kv('cupl') !== 'c' + z.a) { this.kv('cupl', 'c' + z.a); c = this.cupOpen('c' + z.a, z.a, z.m) } } if (!c) { clearInterval(this.cupT); this.cupT = null; return }
    for (const id in c.P) if (this.live.has(id)) c.P[id].seen = t;
    if (c.st === 'open') { if (t >= c.end) this.cupGoing(c); return }
    if (c.next) { if (t >= c.next) { c.next = 0; this.cupRound(c, c.G.map(g => g.w).filter(Boolean)) } return }
    let ch = 0; for (const g of c.G) if (!g.done && this.cupJudge(c, g)) ch = 1;
    if (c.G.every(g => g.done)) { const L = c.G.map(g => g.w).filter(Boolean); if (L.length <= 1) return this.cupEnd(c, L[0]); c.next = t + CUP.rest; ch = 1 } if (ch) this.cupTell()
  }
  cupMix(L) { return L.map(i => [crypto.getRandomValues(new Uint32Array(1))[0], i]).sort((a, b) => a[0] - b[0]).map(q => q[1]) }
  // joining is over: make the teams and start. In duos, whoever came alone gets paired with somebody else who did
  cupGoing(c) {
    const ids = Object.keys(c.P).filter(i => this.cupMan(c, i)); for (const i in c.P) if (!ids.includes(i)) c.P[i].quit = 1; c.n = ids.length;
    if (c.m === 'duos') { const A = ids.filter(i => !(c.P[i].mate && ids.includes(c.P[i].mate) && c.P[c.P[i].mate].mate === i)), T = ids.filter(i => !A.includes(i) && i < c.P[i].mate).map(i => [i, c.P[i].mate]), Z = this.cupMix(A); while (Z.length) T.push(Z.splice(0, 2)); T.forEach((L, k) => { const u = 'T' + k; c.U[u] = L; for (const i of L) { c.P[i].u = u; c.P[i].mate = L.find(j => j !== i) || '' } }) } else for (const i of ids) c.U[i] = [i];
    this.cupRound(c, Object.keys(c.U))
  }
  cupRound(c, L) {
    const here = L.filter(u => this.cupHere(c, u)); if (here.length) { for (const u of L) if (!here.includes(u)) this.cupOut(c, u, c.rd + .5, 9); L = here }
    if (c.rd === 0 && L.length < 2) return this.cupEnd(c, null); if (L.length < 2) return this.cupEnd(c, L[0]);
    L = this.cupMix(L); const n = Math.ceil(L.length / CUP.room[c.m]), G = Array.from({ length: n }, () => []); L.forEach((i, k) => G[k % n].push(i));
    c.st = 'run'; c.rd++; c.next = 0; c.G = G.map(S => ({ S0: S.slice(), S, tr: -1, done: 0, w: '', rep: {}, br: {} })); for (const g of c.G) if (g.S.length > 1) this.cupStart(c, g); else { g.done = 1; g.w = g.S[0]; g.Q = [] } this.cupTell()
  }
  cupStart(c, g) {
    g.tr++; g.S.push(g.S.shift()); if (!g.tr) { const pg = u => Math.min(...(c.U[u] || []).map(i => (this.live.get(i) || {}).pg || 150)); g.S.sort((a, b) => pg(a) - pg(b)) } if (c.m === 'duos' && !(c.U[g.S[0]] || []).some(i => this.live.has(i))) g.S.push(g.S.shift()); const left = Object.fromEntries(Object.entries(g.rep).filter(([, r]) => r.left)); Object.assign(g, { mid: rnd(8), code: mkCode(), t: now(), rep: left, br: {}, close: 0, bt: 0, map: crypto.getRandomValues(new Uint16Array(1))[0] }); g.Q = this.cupSeats(c, g); const r = this.cupRoom(c, g); for (const i of g.Q) if (i) this.push(i, r)
  }
  cupOut(c, u, r, p) { if (c.R[u]) return; c.R[u] = [r, p]; for (const i of c.U[u] || []) c.P[i].out = 1 }
  // the order comes from the phone that ran the fight, as long as it named the right winner
  cupWin(c, g, w) { g.done = 1; g.w = w || ''; const h = Object.values(g.rep).find(r => r.o && r.w === w), O = h ? h.o : []; for (const u of g.S0) if (u !== w) { const k = O.indexOf(u); this.cupOut(c, u, c.rd, g.S0.length < 3 ? 2 : !g.S.includes(u) ? 8 : k < 0 ? 5 : k + 1) } return 1 }
  // did this fight end, and who won? Most phones decide. If a fight breaks, whoever is still here gets a new one
  cupJudge(c, g) {
    const t = now(), pick = L => L[crypto.getRandomValues(new Uint8Array(1))[0] % L.length], man = i => this.cupMan(c, i) && !(g.rep[i] && g.rep[i].left), here = g.S.filter(u => (c.U[u] || []).some(man)); if (!here.length) return this.cupWin(c, g, g.S.find(u => (c.U[u] || []).some(i => !c.P[i].quit && !(g.rep[i] && g.rep[i].left))) || ''); if (here.length === 1) return this.cupWin(c, g, here[0]);
    const men = here.flatMap(u => c.U[u].filter(man)), V = Object.values(g.rep).filter(r => r.w), rest = men.filter(i => !g.rep[i] && !g.br[i]), again = () => { if (g.tr >= 2) return 0; g.S = here; this.cupStart(c, g); return 1 };
    if (V.length) { if (!g.close) g.close = t + 10000; if (rest.length && t < g.close) return 0; const N = {}; for (const r of V) N[r.w] = (N[r.w] || 0) + 1; const top = Math.max(...Object.values(N)), T = Object.keys(N).filter(k => N[k] === top); return T.length === 1 ? this.cupWin(c, g, T[0]) : again() || this.cupWin(c, g, pick(T)) }
    const br = men.filter(i => g.br[i]), h = g.Q[0]; if (br.length && (g.br[h] || br.length >= men.length - 1 || !this.live.has(h))) { if (!g.bt) g.bt = t + 3500; if (t > g.bt) return again() || this.cupWin(c, g, pick(here)) }
    if (t - g.t > (c.max || 42e4)) return this.cupWin(c, g, pick(here)); return 0
  }
  // places: how far you got, then how you did in the fight you went out in. Same spot means you share it
  cupEnd(c, w) {
    c.st = 'done'; c.over = now(); if (!w) { c.few = 1; c.pod = null; this.cupTell(1); return } const nm = u => c.U[u].map(i => c.P[i].name).join(' + '); c.R[w] = [1e6, 0]; c.pod = [[], [], []];
    const L = Object.keys(c.U).filter(u => c.R[u] && (u === w || c.U[u].some(i => !c.P[i].quit))).sort((a, b) => c.R[b][0] - c.R[a][0] || c.R[a][1] - c.R[b][1]); let pl = 0, was = '';
    L.forEach((u, k) => {
      const key = c.R[u].join(); if (key !== was) { was = key; pl = k + 1 } const gm = cupPay(c.n)[pl - 1] || 0; if (pl <= 3) c.pod[pl - 1].push(u);
      for (const i of c.U[u]) { const p = c.P[i]; if (p.quit) continue; p.pl = pl; p.pz = gm ? '+' + gm + ' VERSE GEMS' : '+' + CUP.coins + ' COINS'; if (gm) this.giveGem(i, 'cup:' + c.id, gm); else this.sql.exec("INSERT OR IGNORE INTO buys(sid,u,pack,coins,cents,st,t,chk) VALUES(?,?,'cup',?,0,'paid',?,9000000000000000)", 'cup:' + c.id + ':' + i, i, CUP.coins, now()); this.push(i, { k: 'cupw', gm: this.gem(i), cb: this.bought(i) }) }
    });
    c.U[w].forEach((i, k) => this.sql.exec('INSERT OR IGNORE INTO cups(id,u,name,pid,ch,n,t,m) VALUES(?,?,?,?,?,?,?,?)', c.id + (k ? ':' + k : ''), i, nm(w), c.P[i].pid, c.P[i].ch, c.n, now(), c.m)); this.cupTell(1)
  }
  cupReq(me, b, ip) {
    if (!this.limit('cu' + me.id, 60, 6e4)) return J({ e: 'Slow down a little' }, 429); if (!this.cupOn()) this.cupTick(); const c = this.cupOn(), t = now();
    if (b.a === 'join') {
      if (!c || c.st !== 'open' || t >= c.end) return J({ e: c && c.st === 'run' ? 'Too late, this cup already started' : 'The cup is not open right now', c: this.cupPub(me.id) }, 400); if (this.adm(me)) return J({ e: 'The admin account can not play in the cup' }, 403); if (!(+b.v >= 18) || !(+b.cv >= 2)) return J({ e: 'Refresh the game first' }, 400);
      const add = (u, ip) => { if (c.P[u.id]) return ''; if (ip && Object.values(c.P).filter(p => p.ip === ip && ip !== '0').length >= 6) return '6 homies from the same internet is the most'; if (Object.keys(c.P).length >= CUP.max) return 'This cup is full. ' + CUP.max + ' homies is the most'; this.setPid(u); c.P[u.id] = { pid: u.pid, name: u.name, ch: u.ch || 0, seen: t, ip, mate: '' }; return '' }, e = add(me, ip); if (e) return J({ e }, 400);
      // a party of 2 is a team. Only one of them has to tap join
      if (c.m === 'duos') { const y = this.ptOf(me.id), o = y && y.m.length === 2 ? this.one('SELECT * FROM users WHERE id=?', y.m.find(i => i !== me.id)) : null; if (o && !this.adm(o) && !(o.ban > t) && this.live.has(o.id) && !add(o, '')) { for (const p of [me.id, o.id]) { const w = c.P[p].mate; if (w && c.P[w] && c.P[w].mate === p) c.P[w].mate = '' } c.P[me.id].mate = o.id; c.P[o.id].mate = me.id } }
      this.cupTell(); return J({ ok: 1, c: this.cupPub(me.id) })
    }
    if (b.a === 'r') {
      const g = c && c.st === 'run' && c.G.find(g => g.mid === b.m && g.Q.includes(me.id)); if (!g || g.done) return J({ ok: 1, gone: 1, c: this.cupPub(me.id) }); if (g.rep[me.id]) return J({ ok: 1, c: this.cupPub(me.id) }); const my = this.cupUnit(c, me.id), un = p => { const i = g.Q.find(i => i && c.P[i].pid === p); return i ? this.cupUnit(c, i) : '' };
      if (b.left) { g.rep[me.id] = { left: 1 }; c.P[me.id].quit = 1 } else if (b.br) g.br[me.id] = 1; else { const w = b.won ? my : un(b.w) || (g.S.length === 2 ? g.S.find(u => u !== my) : ''); if (w) g.rep[me.id] = { w, o: g.Q[0] === me.id && Array.isArray(b.o) ? [...new Set(b.o.slice(0, 4).map(un).filter(Boolean))] : undefined } } if (this.cupJudge(c, g)) this.cupTell(); else this.cupSave(); return J({ ok: 1, c: this.cupPub(me.id) })
    }
    // the owner can run an extra cup whenever he wants
    if (b.a === 'start' || b.a === 'stop') { if (!this.adm(me)) return J({ e: 'No' }, 403); if (b.a === 'stop') { if (!c) return J({ e: 'No cup is running' }, 400); this.cupEnd(c, null); return J({ ok: 1, c: this.cupPub(me.id) }) } if (c) return J({ e: 'A cup is already running' }, 400); const o = this.cupOpen('x' + rnd(5), t, b.m), m = +b.min; if (m >= 1 && m < 10) o.end = t + m * 6e4; this.cupTell(1); return J({ ok: 1, c: this.cupPub(me.id) }) }
    return J({ ok: 1, c: this.cupPub(me.id) })
  }
  // the invite behind the Discord button, set by the admin account
  dcLink(me, b) { if (!this.adm(me)) return J({ e: 'No' }, 403); const m = String(b.l || '').trim().match(/^(?:https?:\/\/)?(?:www\.)?(?:(?:discord\.gg|discord(?:app)?\.com\/invite)\/)?([A-Za-z0-9-]{2,40})\/?(?:\?.*)?$/); if (!m) return J({ e: 'It should look like discord.gg/abc123' }, 400); this.kv('dc', 'https://discord.gg/' + m[1]); return J({ ok: 1, dc: this.kv('dc') }) }
  one(s, ...a) { return this.sql.exec(s, ...a).toArray()[0] }
  // n tries per window for each address, so nobody can guess passwords or flood sign ups
  limit(k, n, ms) { const t = now(); if (this.hits.size > 5000) for (const [i, v] of this.hits) if (v.t < t) this.hits.delete(i); const v = this.hits.get(k); if (!v || v.t < t) { this.hits.set(k, { n: 1, t: t + ms }); return true } return ++v.n <= n }
  // the owner's test account: whoever signs up with this name first. It can own anything, but it can not play ranked or send gifts
  // ---------- what the admin can change without a new zip: events, prices, songs
  cfg() { if (!this.CF) { let c = {}; try { c = JSON.parse(this.kv('cfg') || '{}') } catch (e) { } this.CF = { ev: Array.isArray(c.ev) ? c.ev : [], pr: c.pr && typeof c.pr === 'object' ? c.pr : {}, low: c.low && typeof c.low === 'object' ? c.low : {}, sm: +c.sm || 0, pm: +c.pm || 1, pt: +c.pt || 0, hide: Array.isArray(c.hide) ? c.hide : [], n: +c.n || 0 } } return this.CF }
  cfgSave() { const c = this.cfg(); c.n++; this.kv('cfg', JSON.stringify(c)); for (const id of this.live.keys()) this.push(id, { k: 'cfg', n: c.n }) }
  evOn(e, t = now()) { return !!e.on && t >= e.a && t < e.b }
  cfgPub() { const c = this.cfg(), t = now(); return { n: c.n, ev: c.ev.filter(e => e.on && e.b > t && e.a < t + 7 * DAY).map(e => ({ id: e.id, n: e.n, m: e.m, th: e.th, c: e.c, x: e.x, s: e.s, a: e.a, b: e.b })), pr: c.pr, hide: c.hide, songs: this.sql.exec('SELECT id,n,ar,d FROM sng WHERE off=0 ORDER BY t').toArray() } }
  floor(k) { const c = this.cfg(), p = PRICE[k], l = c.low[k]; return Math.floor((l > 0 && l < p ? l : p) * (1 - c.sm / 100)) }
  payMax() { const c = this.cfg(), t = now(); return Math.max(1, t - c.pt < 3 * DAY ? c.pm : 1, ...c.ev.filter(e => e.on && t > e.a - HOUR && t < e.b + 3 * DAY).map(e => e.c)) }
  cfgSet(me, b) {
    if (!this.adm(me)) return J({ e: 'No' }, 403); const c = this.cfg(), t = now(), out = () => J({ ok: 1, now: now(), c: { ev: c.ev, pr: c.pr, hide: c.hide }, songs: this.sql.exec('SELECT id,n,ar,d,sz,off,t FROM sng ORDER BY t').toArray(), pp: PRICE }), one = (v, L, d) => L.includes(+v) ? +v : d;
    if (b.a === 'ev') {
      const e = b.e || {}, id = /^[a-z0-9]{6}$/i.test(e.id || '') ? e.id : rnd(3), a = Math.floor(+e.a), z = Math.floor(+e.b); if (!words(e.n, 24)) return J({ e: 'Give it a name' }, 400); if (!(a > 0 && z > a)) return J({ e: 'The end has to be after the start' }, 400); if (z - a > 120 * DAY) return J({ e: '120 days is the longest' }, 400);
      const q = { id, n: words(e.n, 24), m: words(e.m, 60), th: String(e.th || '').replace(/[^a-z0-9]/g, '').slice(0, 8), c: one(e.c, [1, 1.25, 1.5, 2, 3], 1), x: one(e.x, [1, 1.5, 2, 3], 1), s: one(e.s, [0, 10, 20, 25, 30, 50], 0), a, b: z, on: e.on ? 1 : 0 }, i = c.ev.findIndex(z => z.id === id), old = i >= 0 ? c.ev[i] : null;
      if (old && old.on && old.c > q.c) { c.pm = Math.max(old.c, t - c.pt < 3 * DAY ? c.pm : 1); c.pt = t } if (i >= 0) c.ev[i] = q; else { if (c.ev.length >= 30) return J({ e: '30 is the most. Delete an old one first' }, 400); c.ev.push(q) } if (q.on && q.s > c.sm) c.sm = q.s; this.cfgSave(); this.modLog(me, 'event', '', null, q.n + (q.on ? ' on' : ' off'))
    } else if (b.a === 'evdel') { const e = c.ev.find(e => e.id === b.id); if (e) { if (e.on && e.c > 1) { c.pm = Math.max(e.c, t - c.pt < 3 * DAY ? c.pm : 1); c.pt = t } c.ev = c.ev.filter(q => q !== e); this.cfgSave(); this.modLog(me, 'event', '', null, e.n + ' deleted') } }
    else if (b.a === 'price') { const k = String(b.i || ''); if (!Object.hasOwn(PRICE, k) || Object.hasOwn(GCOST, k) || /^ch\d$/.test(k)) return J({ e: 'That one can not be changed here' }, 400); const n = Math.floor(+b.p); if (!b.p) delete c.pr[k]; else { if (!(n >= 10 && n <= 1e5)) return J({ e: 'Prices go from 10 to 100,000 coins' }, 400); c.pr[k] = n; if (n < PRICE[k]) c.low[k] = Math.min(c.low[k] || 1e9, n) } this.cfgSave(); this.modLog(me, 'price', '', null, k + ' ' + (b.p ? n : 'back to normal')) }
    else if (b.a === 'hide') { const f = String(b.f || '').slice(0, 8); if (!/^s\d{2}$/.test(f)) return J({ e: 'No' }, 400); c.hide = c.hide.filter(q => q !== f); if (b.on) c.hide.push(f); this.cfgSave() }
    else if (b.a === 'song') { const q = this.one('SELECT id FROM sng WHERE id=?', String(b.id || '')); if (!q) return J({ e: 'That song is gone' }, 404); if (b.del) { this.sql.exec('DELETE FROM sngp WHERE s=?', q.id); this.sql.exec('DELETE FROM sng WHERE id=?', q.id) } else { if (b.n != null) { const n = words(b.n, 40), ar = words(b.ar, 60); if (!n || !ar) return J({ e: 'It needs a name and an artist' }, 400); this.sql.exec('UPDATE sng SET n=?,ar=? WHERE id=?', n, ar, q.id) } if (b.off != null) this.sql.exec('UPDATE sng SET off=? WHERE id=?', b.off ? 1 : 0, q.id) } this.cfgSave() }
    return out()
  }
  // one song: the first line says who sends it and what it is called, the rest is the file
  async songUp(req, ip) {
    const MAX = 9e6; if (+req.headers.get('content-length') > MAX + 2000) return J({ e: 'That song is too big. 9 MB is the most' }, 413); if (!this.limit('sg' + ip, 40, HOUR)) return J({ e: 'Slow down' }, 429);
    const all = new Uint8Array(await req.arrayBuffer()), cut = all.subarray(0, 900).indexOf(10); let h; try { h = JSON.parse(new TextDecoder().decode(all.subarray(0, cut))) } catch (e) { } if (cut < 2 || !h) return J({ e: 'Bad file' }, 400); const me = await this.user(h.t); if (!this.adm(me)) return J({ e: 'No' }, 403);
    const d = all.subarray(cut + 1), A = String.fromCharCode(...d.subarray(0, 12)), ty = A.startsWith('ID3') || d[0] === 0xff && (d[1] & 0xe0) === 0xe0 ? 'audio/mpeg' : A.slice(4, 8) === 'ftyp' ? 'audio/mp4' : ''; if (!ty) return J({ e: 'Only MP3 and M4A files work' }, 415); if (d.length > MAX) return J({ e: 'That song is too big. 9 MB is the most' }, 413); if (d.length < 2e4) return J({ e: 'That file looks empty' }, 400);
    const n = words(h.n, 40), ar = words(h.ar, 60); if (!n || !ar) return J({ e: 'It needs a name and an artist' }, 400); const z = this.one('SELECT COUNT(*) n,COALESCE(SUM(sz),0) s FROM sng'); if (z.n >= 60 || z.s + d.length > 4e8) return J({ e: 'Song storage is full. Delete one first' }, 507);
    const id = 'u' + rnd(5), P = 1e6; this.sql.exec('INSERT INTO sng(id,n,ar,ty,sz,d,off,t) VALUES(?,?,?,?,?,?,0,?)', id, n, ar, ty, d.length, Math.max(1, Math.min(1200, Math.round(+h.d) || 120)), now()); for (let i = 0; i * P < d.length; i++) this.sql.exec('INSERT INTO sngp(s,i,d) VALUES(?,?,?)', id, i, d.slice(i * P, (i + 1) * P).buffer); this.cfgSave(); this.modLog(me, 'song', '', null, n + ' added'); return J({ ok: 1, id })
  }
  song(id) { const q = this.one('SELECT ty,sz FROM sng WHERE id=? AND off=0', String(id || '')); if (!q) return J({ e: 'not found' }, 404); const o = new Uint8Array(q.sz); let p = 0; for (const r of this.sql.exec('SELECT d FROM sngp WHERE s=? ORDER BY i', String(id)).toArray()) { const a = new Uint8Array(r.d); o.set(a, p); p += a.length } return new Response(o, { headers: { ...CORS, 'content-type': q.ty, 'cache-control': 'public, max-age=31536000, immutable' } }) }
  // the admin looks in on somebody's game. It is in the terms, there is no sound, and every time gets written down
  watchOff() { const W = this.W; this.W = null; if (W) { this.push(W.id, { k: 'wch', on: 0 }); this.push(W.a, { k: 'wend' }) } }
  watch(me, b) {
    if (!this.adm(me)) return J({ e: 'No' }, 403);
    if (b.a === 'on') { const o = this.one('SELECT * FROM users WHERE pid=?', String(b.pid || '').toUpperCase()); if (!o || !this.live.has(o.id)) return J({ e: 'They are not on right now' }, 404); if (!this.live.has(me.id)) return J({ e: 'Still connecting. Try again in a second' }, 400); if (this.W && this.W.id !== o.id) this.push(this.W.id, { k: 'wch', on: 0 }); this.W = { a: me.id, id: o.id, t: now(), f: 0 }; this.push(o.id, { k: 'wch', on: 1 }); this.modLog(me, 'watch', '', o, ''); return J({ ok: 1, name: o.name }) }
    if (b.a === 'off') { const W = this.W; this.W = null; if (W) this.push(W.id, { k: 'wch', on: 0 }); return J({ ok: 1 }) }
    const L = []; for (const [id, v] of this.live) { if (v.st !== 'fight' || id === me.id) continue; const u = this.one('SELECT name,pid,ch,lv,rp FROM users WHERE id=?', id); if (u) L.push(u); if (L.length >= 60) break } return J({ ok: 1, L, on: this.live.size })
  }
  adm(u) { return !!u && u.low === 'hvadmin' }
  pub(u) { return { adm: this.adm(u) ? 1 : 0, id: u.id, name: u.name, r: u.r, rp: u.rp || 0, ws: u.ws || 0, pid: u.pid || '', peak: u.peak, w: u.w, l: u.l, gm: this.gem(u.id), go: [...this.got(u.id)], sk: this.skips(u.id), sv: verse().n, tkn: u.tkn || 0, cb: this.bought(u.id), pp: this.hasPass(u.id), ban: u.ban > now() ? u.ban : 0, rlk: u.rlk > now() ? u.rlk : 0 } }
  // ---------- coin store
  key() { const k = String(this.env.STRIPE_KEY || '').trim(); return /^(sk|rk)_(test|live)_/.test(k) ? k : '' }
  bought(id) { return this.one("SELECT COALESCE(SUM(coins),0) n FROM buys WHERE u=? AND st='paid'", id).n }
  hasPass(id) { return this.one("SELECT COUNT(*) n FROM buys WHERE u=? AND pack='pass' AND st='paid'", id).n || this.one('SELECT COUNT(*) n FROM gems WHERE u=? AND k=?', id, 'use:pass' + verse().n).n ? 1 : 0 }
  gem(id) { let n = this.one('SELECT COALESCE(SUM(n),0) n FROM gems WHERE u=?', id).n; for (const r of this.sql.exec("SELECT pack,COUNT(*) n FROM buys WHERE u=? AND st='paid' GROUP BY pack", id).toArray()) n += (Object.hasOwn(GEMS, r.pack) ? GEMS[r.pack][0] : Object.hasOwn(GOLD, r.pack) ? GOLD[r.pack] : 0) * r.n; return n }
  kv(k, v) { if (v === undefined) { const r = this.one('SELECT v FROM kv WHERE k=?', k); return r ? r.v : '' } this.sql.exec('INSERT OR REPLACE INTO kv(k,v) VALUES(?,?)', k, String(v)); return v }
  // ---------- the owner's test account. With ADMIN_PASS set in Cloudflare, that password always works: the first log in makes the account, and a new password replaces the old one everywhere
  async admLog(b, ip, login) {
    const want = String(this.env.ADMIN_PASS || '').trim(); if (!want) return login && !this.one("SELECT 1 y FROM users WHERE low='hvadmin'") ? J({ e: 'Add ADMIN_PASS in Cloudflare first, then log in with it' }, 401) : null;
    if (want.length < 8) return J({ e: 'ADMIN_PASS in Cloudflare needs at least 8 characters' }, 401);
    if (!this.limit('l' + ip, 12, 9e5) || !this.limit('nhvadmin', 30, 9e5)) return J({ e: 'Too many tries. Wait 15 minutes' }, 429);
    if (!same(await sha('hvadmin:' + want), String(b.a || '')) || !/^[0-9a-f]{64}$/.test(b.k || '')) return J({ e: b.a ? 'Wrong admin password. It has to match ADMIN_PASS in Cloudflare' : 'Close the game and open it again to get the update' }, 401);
    const get = () => this.one("SELECT * FROM users WHERE low='hvadmin'"), salt = rnd(16), pass = await sha(salt + b.k); let x = get(), made = !x;
    if (!x) this.sql.exec("INSERT INTO users(id,name,low,salt,pass,save,rev,made,seen) VALUES(?,'hvadmin','hvadmin',?,?,NULL,1,?,?)", rnd(8), salt, pass, now(), now());
    else if (!same(await sha(x.salt + b.k), x.pass)) { this.sql.exec('UPDATE users SET salt=?,pass=? WHERE id=?', salt, pass, x.id); this.sql.exec('DELETE FROM tokens WHERE u=?', x.id) }
    x = get(); return J({ ok: 1, now: now(), t: await this.login(x), me: this.pub(x), save: x.save, rev: x.rev, made })
  }
  // ---------- the Discord bot. Discord calls this server when somebody uses a command, so nothing has to stay running
  async dcApi(m, path, body) {
    const r = await fetch((this.env.DISCORD_API || 'https://discord.com/api/v10') + path, { method: m, headers: { authorization: 'Bot ' + String(this.env.DISCORD_TOKEN || '').trim().replace(/^Bot\s+/i, ''), 'content-type': 'application/json', 'user-agent': 'DiscordBot (' + SITE + ', 1)' }, body: body ? JSON.stringify(body) : undefined });
    let j = {}; try { j = await r.json() } catch (e) { } return { s: r.status, j }
  }
  // opening /bot in a browser turns the bot on. Doing it twice changes nothing
  async dcSet(origin, ip) {
    const page = (t, L, link) => new Response('<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HOMIEVERSE bot</title><style>body{margin:0;background:#17171a;color:#fff;font:600 18px/1.5 Arial,sans-serif;padding:32px 20px}main{max-width:560px;margin:auto}h1{font:italic 900 34px/1.05 Arial,sans-serif;border-left:8px solid #ea1c24;padding-left:14px;margin:0 0 20px}a{display:inline-block;background:#ea1c24;color:#fff;font:italic 900 21px Arial,sans-serif;padding:16px 26px;text-decoration:none;margin-top:14px}p{margin:0 0 10px}</style><main><h1>' + t + '</h1>' + L.map(x => '<p>' + x + '</p>').join('') + (link ? '<a href="' + link + '">ADD THE BOT TO MY SERVER</a>' : '') + '</main></html>', { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
    if (!String(this.env.DISCORD_TOKEN || '').trim()) return page('NO BOT YET', ['Add a secret called DISCORD_TOKEN in Cloudflare, then open this page again.']);
    if (!this.limit('bot', 8, 6e5) || !this.limit('bot' + ip, 5, 6e5)) return page('SLOW DOWN', ['Wait 10 minutes, then open this page again.']);
    const a = await this.dcApi('GET', '/applications/@me'); if (a.s === 401) return page('WRONG TOKEN', ['Discord does not know that token.', 'In the Discord developer page, open Bot, tap Reset Token, copy the new one, and put it in DISCORD_TOKEN again.']);
    if (a.s !== 200 || !/^[0-9a-f]{64}$/.test(a.j.verify_key || '')) return page('DISCORD DID NOT ANSWER', ['Try again in a minute. Code ' + a.s + '.']);
    this.kv('dckey', a.j.verify_key); this.kv('dcown', a.j.team ? a.j.team.owner_user_id : (a.j.owner || {}).id || '');
    const c = await this.dcApi('PUT', '/applications/' + a.j.id + '/commands', DCMD); if (c.s !== 200) return page('ALMOST', ['The commands did not save. Open this page again in a minute. Code ' + c.s + '.']);
    const e = await this.dcApi('PATCH', '/applications/@me', { interactions_endpoint_url: origin.replace(/^http:/, this.env.DISCORD_API ? 'http:' : 'https:') + '/discord' }); if (e.s !== 200) return page('ALMOST', ['The commands are saved, but Discord could not reach the server. Open this page again in a minute. Code ' + e.s + '.']);
    // the picture is a bonus. If it does not work, the bot still does
    if (!this.kv('dcpic')) try { const r = await fetch((this.env.DISCORD_API || SITE) + '/icon-512.png'); if (r.ok && /png/.test(r.headers.get('content-type') || '')) { const u8 = new Uint8Array(await r.arrayBuffer()); let s = ''; for (const v of u8) s += String.fromCharCode(v); if ((await this.dcApi('PATCH', '/users/@me', { avatar: 'data:image/png;base64,' + btoa(s) })).s === 200) this.kv('dcpic', 1) } } catch (x) { }
    return page('THE BOT IS ON', [DCMD.length + ' commands are ready.', 'Tap the button, pick your server, and you are done.'], 'https://discord.com/oauth2/authorize?client_id=' + String(a.j.id).replace(/\D/g, '') + '&scope=bot+applications.commands&permissions=19456')
  }
  async dcIn(req, raw) {
    const sig = req.headers.get('x-signature-ed25519') || '', ts = req.headers.get('x-signature-timestamp') || '', key = this.kv('dckey'), un = h => new Uint8Array(h.match(/../g).map(v => parseInt(v, 16))); let ok = false;
    try { ok = !!key && /^[0-9a-f]{128}$/i.test(sig) && Math.abs(now() / 1000 - +ts) < 600 && await crypto.subtle.verify({ name: 'Ed25519' }, await crypto.subtle.importKey('raw', un(key), { name: 'Ed25519' }, false, ['verify']), un(sig), new TextEncoder().encode(ts + raw)) } catch (e) { }
    if (!ok) return new Response('bad signature', { status: 401 });
    const R = o => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } }), i = JSON.parse(raw); if (i.type === 1) return R({ type: 1 });
    const id = String((i.member && i.member.user || i.user || {}).id || ''), own = !!id && id === this.kv('dcown'), d = i.data || {}, o = {}; for (const q of d.options || []) o[q.name] = q.value;
    const play = { type: 1, components: [{ type: 2, style: 5, label: 'PLAY HOMIEVERSE', url: SITE }] }, say = (title, description, x = {}) => R({ type: 4, data: { embeds: [{ title, description, color: 0xea1c24, ...x.e }], components: x.b === 0 ? [] : [play], allowed_mentions: { parse: [] }, flags: x.me ? 64 : 0 } }), me = (t, s) => say(t, s, { me: 1, b: 0 });
    const N = v => Number(v).toLocaleString('en-US'), T = v => String(v).replace(/([\\_*~`|>#\[\]()])/g, '\\$1'), low = v => String(v || '').trim().toLowerCase().slice(0, 12);
    if (!this.limit('dc' + id, 20, 6e4)) return me('SLOW DOWN', 'Try again in a minute.');
    if (i.type === 5 && d.custom_id === 'news') { if (!own) return me('NO', 'Only the owner can do that.'); const v = {}; for (const r of d.components || []) for (const c of r.components || [r.component]) if (c) v[c.custom_id] = c.value; return say(String(v.t || 'NEWS').slice(0, 200), String(v.b || '').slice(0, 3900)) }
    if (i.type !== 2) return me('HUH', 'That does not do anything.');
    const boss = ['gemdrop', 'codeoff', 'announce', 'setlink']; if (boss.includes(d.name) && !own) return me('NO', 'Only the owner can use this one.');
    switch (d.name) {
      case 'play': return say('PLAY HOMIEVERSE', 'It runs right in your browser. Turn your phone sideways.');
      case 'online': { const n = this.live.size, q = this.queue.size, f = this.matches.size; return say('ONLINE NOW', '**' + N(n) + '** in the game\n**' + N(q) + '** looking for a fight\n**' + N(f) + '** ' + (f === 1 ? 'fight' : 'fights') + ' going on') }
      case 'top': { const L = this.board().filter(u => !this.adm(u) && u.name.toLowerCase() !== 'hvadmin').slice(0, 10); return say('TOP HOMIES', L.length ? L.map((u, k) => '**' + (k + 1) + '. ' + T(u.name) + '**  ' + dcRank(u.rp || 0) + ', ' + N(u.rp || 0) + ' points') .join('\n') : 'Nobody has played ranked yet. Be the first.') }
      case 'player': { const u = this.one('SELECT * FROM users WHERE low=?', low(o.name)); if (!u || this.adm(u)) return me('NOT FOUND', 'Nobody has that name in the game. Use the name of their account.'); const g = u.w + u.l; return say(T(u.name), '**Rank:** ' + (g ? dcRank(u.rp || 0) + ', ' + N(u.rp || 0) + ' points' : 'No ranked fights yet') + '\n**Level:** ' + N(u.lv || 1) + (g ? '\n**Ranked:** ' + N(u.w) + (u.w === 1 ? ' win, ' : ' wins, ') + N(u.l) + (u.l === 1 ? ' loss' : ' losses') + ' (' + Math.round(u.w / g * 100) + '% won)' : '')) }
      case 'fight': { const k = String(o.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); return R({ type: 4, data: { content: '<@' + id.replace(/\D/g, '') + '> wants to fight', embeds: [{ title: 'WHO WANTS IT?', description: '**Mode:** ' + T(String(o.mode || '1v1').slice(0, 20)) + (k ? '\n**Match code:** ' + k + '\nIn the game: ONLINE, then GOT A CODE' : '\nReply here with your match code'), color: 0xea1c24 }], components: [play], allowed_mentions: { parse: [] } } }) }
      case 'codes': return say('FREE VERSE GEMS', '1. Log in to your account in the game\n2. Tap the green + at the top\n3. Tap **VERSE GEMS**, then **GIFT CODE**\n4. Type the code and tap **GET GEMS**\n\nEach code works once for each account. We never need your password to give you gems.');
      case 'gemdrop': {
        const k = this.code(o.code) || 'HOMIE' + mkCode(), n = Math.floor(+o.gems), mx = Math.floor(+o.people || 0), dd = Math.floor(+o.days || 0), r = await this.codeAdm({ low: 'hvadmin' }, { a: 'make', c: k, n, mx, d: dd }).json(); if (!r.ok) return me('THAT DID NOT WORK', r.e);
        return say('GEM DROP', '# ' + k + '\n**' + N(n) + ' Verse Gems**' + (mx ? '\nOnly for the first **' + N(mx) + '** ' + (mx === 1 ? 'person' : 'people') : '') + (dd ? '\nEnds <t:' + Math.floor((now() + dd * DAY) / 1000) + ':R>' : '') + '\n\nIn the game: green +, VERSE GEMS, GIFT CODE', { e: { color: 0x8a3ffc, image: { url: SITE + '/gem-drop.jpg' } } })
      }
      case 'codeoff': { const k = this.code(o.code), c = this.one('SELECT live FROM codes WHERE code=?', k); if (!c) return me('NOT FOUND', 'There is no code called ' + (k || 'that') + '.'); this.sql.exec('UPDATE codes SET live=0 WHERE code=?', k); return me('DONE', k + ' is off. Nobody can use it now.') }
      case 'setlink': { const m = String(o.link || '').trim().match(/^(?:https?:\/\/)?(?:www\.)?(?:discord\.gg|discord(?:app)?\.com\/invite)\/([A-Za-z0-9-]{2,40})\/?(?:\?.*)?$/); if (!m) return me('NOT AN INVITE', 'It should look like https://discord.gg/abc123'); this.kv('dc', 'https://discord.gg/' + m[1]); return me('DONE', 'The Discord card in the game now opens https://discord.gg/' + m[1]) }
      case 'announce': return R({ type: 9, data: { custom_id: 'news', title: 'Post some news', components: [{ type: 1, components: [{ type: 4, custom_id: 't', label: 'Title', style: 1, max_length: 200, required: true }] }, { type: 1, components: [{ type: 4, custom_id: 'b', label: 'What is new', style: 2, max_length: 3900, required: true }] }] } })
    }
    return me('HUH', 'That command is not in here anymore.')
  }
  // ---------- gift codes. Big and small letters, spaces and dashes do not matter
  mkRc() { return [...crypto.getRandomValues(new Uint8Array(12))].map(v => ALPH[v % ALPH.length]).join('') }
  code(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20) }
  codeN(id) { return this.one('SELECT COUNT(*) n FROM cuse WHERE id=?', id).n }
  codes() { return this.sql.exec('SELECT * FROM codes ORDER BY t DESC LIMIT 60').toArray().map(c => ({ c: c.code, n: c.n, mx: c.mx, ex: c.ex, live: c.live, used: this.codeN(c.id), t: c.t })) }
  redeem(me, b, ip) {
    if (!this.limit('g' + me.id, 10, 6e5) || !this.limit('gi' + ip, 40, 6e5)) return J({ e: 'Too many tries. Wait 10 minutes' }, 429);
    const k = this.code(b.c), c = k && this.one('SELECT * FROM codes WHERE code=?', k); if (!c || !c.live) return J({ e: 'That code does not work' }, 404);
    if (this.one('SELECT 1 y FROM cuse WHERE id=? AND u=?', c.id, me.id)) return J({ e: 'You already used this code' }, 409);
    if (c.ex && c.ex < now()) return J({ e: 'This code is over' }, 410); if (c.mx && this.codeN(c.id) >= c.mx) return J({ e: 'All of these are gone already' }, 410);
    this.sql.exec('INSERT INTO cuse(id,u,t) VALUES(?,?,?)', c.id, me.id, now()); this.giveGem(me.id, 'code:' + c.id, c.n); return J({ ok: 1, n: c.n, me: this.pub(me) })
  }
  codeAdm(me, b) {
    if (!this.adm(me)) return J({ e: 'No' }, 403); const k = this.code(b.c);
    if (b.a === 'make') {
      const n = Math.floor(+b.n), mx = Math.floor(+b.mx || 0), d = +b.d || 0; if (k.length < 4) return J({ e: 'A code needs at least 4 letters or numbers' }, 400); if (!(n >= 1 && n <= 5000)) return J({ e: 'Gems have to be 1 to 5,000' }, 400); if (!(mx >= 0 && mx <= 1e6)) return J({ e: 'That is not a number of people' }, 400); if (!(d >= 0 && d <= 365)) return J({ e: 'Days have to be 1 to 365, or empty' }, 400);
      if (this.one('SELECT code FROM codes WHERE code=?', k)) return J({ e: 'You already have that code' }, 409); if (this.one('SELECT COUNT(*) n FROM codes').n >= 60) return J({ e: 'Delete an old code first' }, 400);
      this.sql.exec('INSERT INTO codes(code,id,n,mx,ex,live,t) VALUES(?,?,?,?,?,1,?)', k, rnd(8), n, mx, d ? now() + d * DAY : 0, now())
    } else if (b.a === 'flip') this.sql.exec('UPDATE codes SET live=1-live WHERE code=?', k); else if (b.a === 'del') this.sql.exec('DELETE FROM codes WHERE code=?', k);
    return J({ ok: 1, now: now(), L: this.codes() })
  }
  // homies unlocked with gems
  got(id) { return new Set(this.sql.exec("SELECT k FROM gems WHERE u=? AND k LIKE 'use:%'", id).toArray().map(r => r.k.slice(4)).filter(k => !/^(pass|sk)\d/.test(k))) }
  skips(id) { return this.one('SELECT COUNT(*) n FROM gems WHERE u=? AND k LIKE ?', id, 'use:sk' + verse().n + ':%').n }
  // can this account use that homie?
  hasCh(me, c, G) { if (c < 2 || G.has('ch' + c)) return true; const s = me.save && this.read(me.save); return !!s && s.own.includes('ch' + c) }
  bdPrice(q, G) { return Math.max(0, q.p - q.L.reduce((a, i) => a + (G.has(i) ? GCOST[i] : 0), 0)) }
  giveGem(id, k, n) { this.sql.exec('INSERT OR IGNORE INTO gems(u,k,n,t) VALUES(?,?,?,?)', id, k, n, now()) }
  // the pass gives some gems back. Worked out from the saved progress, once for each tier
  passGems(u, s) { const VERSE = Math.min(s.vn, verse().n); for (let i = 2; i <= s.ps; i++) { const g = i > 50 ? i % 2 || s.m < i - 20 ? 0 : BONUS : GFREE[i]; if (g) this.giveGem(u.id, 'f' + VERSE + ':' + i, g) } if (this.hasPass(u.id) || s.pp) for (let i = 2; i <= s.pc; i++) if (GPREM[i]) this.giveGem(u.id, 'p' + VERSE + ':' + i, GPREM[i]) }
  // ---------- the pass as a gift. Gems leave the sender the moment it is sent, one line for each gift, and come back if it could not be used
  passV() { const v = verse(); return soonOn() ? v.n + 1 : v.n }
  passHas(u) { if (this.hasPass(u.id) || this.one('SELECT COUNT(*) n FROM gems WHERE u=? AND k=?', u.id, 'use:pass' + this.passV()).n) return true; const s = u.save && this.read(u.save); return !!(s && s.pp && s.vn >= verse().n) }
  passWait(id) { return this.one("SELECT n FROM gifts WHERE b=? AND k='pass' AND got=0", id) }
  passLeft(id) { return Math.max(0, 3 - this.one('SELECT COUNT(*) n FROM gems WHERE u=? AND k LIKE ?', id, 'gp' + verse().n + ':%').n) }
  passBack(g) { if (!this.one('SELECT id FROM users WHERE id=?', g.a)) return; const r = this.one("SELECT n FROM gems WHERE u=? AND k LIKE 'gp%:' || ?", g.a, g.id); if (!r) return; this.giveGem(g.a, 'gr:' + g.id, -r.n); this.push(g.a, { k: 'gop', n: '', rf: -r.n, gm: this.gem(g.a) }) }
  passGift(me, o) {
    if (soonOn()) return J({ e: 'Wait for the new Verse to start' }, 400); if (now() - (me.made || 0) < DAY) return J({ e: 'New accounts can send gifts after 1 day' }, 400); if (this.adm(o)) return J({ e: 'That can not be gifted' }, 400);
    if (this.passHas(o)) return J({ e: o.name + ' has the pass already', me: this.pub(me) }, 400); if (this.passWait(o.id)) return J({ e: 'Somebody already sent ' + o.name + ' the pass', me: this.pub(me) }, 400);
    if (!this.passLeft(me.id)) return J({ e: 'You gifted 3 passes this Verse. That is the most' }, 400); const c = GCOST.pass, n = this.gem(me.id); if (n < c) return J({ e: 'You need ' + (c - n) + ' more Verse Gems', me: this.pub(me) }, 400);
    const id = rnd(8); this.sql.exec('INSERT INTO gems(u,k,n,t) VALUES(?,?,?,?)', me.id, 'gp' + verse().n + ':' + id, -c, now()); this.sql.exec("INSERT INTO gifts(id,a,b,n,k,i,p,t) VALUES(?,?,?,?,'pass','pass',0,?)", id, me.id, o.id, me.name, now());
    this.push(o.id, { k: 'gift', l: this.gifts(o.id) }); this.gifted(o, me); return J({ ok: 1, left: this.passLeft(me.id), me: this.pub(me) })
  }
  spend(me, b) {
    if (b.a === 'adm') { if (!this.adm(me)) return J({ e: 'No' }, 403); this.giveGem(me.id, 'adm:' + rnd(6), 5000); return J({ ok: 1, me: this.pub(me) }) }
    const i = String(b.i || ''); if (i === 'skip' || Object.hasOwn(BUND, i)) return this.spend2(me, b, i); if (!gemFor(i)) return J({ e: 'That is not sold for gems' }, 400); if (!this.limit('m' + me.id, 60, 6e5)) return J({ e: 'Slow down a little' }, 429);
    if (i === 'pass' ? this.hasPass(me.id) : Object.hasOwn(GCOST, i) ? this.got(me.id).has(i) : this.hasOf(me).has(i)) return J({ ok: 1, had: 1, me: this.pub(me) }); if (i === 'pass') { const w = this.passWait(me.id); if (w) return J({ e: w.n + ' already sent you the pass! Open your gift' }, 400) }
    { const m = /^(my|ev)([0-8])([1-4])?$/.exec(i); if (m) { const G = this.got(me.id); if (!this.hasCh(me, +m[2], G)) return J({ e: 'Unlock that homie first' }, 400); if (m[1] === 'ev' && +m[3] > 1 && !G.has('ev' + m[2] + (m[3] - 1))) return J({ e: 'Get level ' + (m[3] - 1) + ' first' }, 400) } }
    { const m = /^o([0-8])\d+$/.exec(i); if (m && !this.hasCh(me, +m[1], this.got(me.id))) return J({ e: 'Unlock that homie first' }, 400) }
    const c = gemFor(i), n = this.gem(me.id); if (n < c) return J({ e: 'You need ' + (c - n) + ' more Verse Gems', me: this.pub(me) }, 400);
    this.sql.exec('INSERT INTO gems(u,k,n,t) VALUES(?,?,?,?)', me.id, 'use:' + i + (i === 'pass' ? verse().n : ''), -c, now()); return J({ ok: 1, me: this.pub(me) })
  }
  // one more pass level, or a whole bundle. The phone says what it thinks it has, so a lost answer never charges twice
  spend2(me, b, i) {
    if (!this.limit('m' + me.id, 30, 6e5)) return J({ e: 'Slow down a little' }, 429); const put = (k, n) => this.sql.exec('INSERT OR IGNORE INTO gems(u,k,n,t) VALUES(?,?,?,?)', me.id, 'use:' + k, n, now()), have = this.gem(me.id), poor = c => J({ e: 'You need ' + (c - have) + ' more Verse Gems', me: this.pub(me) }, 400);
    if (i === 'skip') {
      if (soonOn()) return J({ e: 'Wait for the new Verse to start' }, 400); const n = this.skips(me.id); if (b.n !== n) return J({ ok: 1, had: 1, me: this.pub(me) }); if (n >= SKIPS) return J({ e: 'You skipped ' + SKIPS + ' levels this Verse. That is the most', me: this.pub(me) }, 400);
      if (have < SKIP) return poor(SKIP); put('sk' + verse().n + ':' + (n + 1), -SKIP); return J({ ok: 1, me: this.pub(me) })
    }
    const q = BUND[i], G = this.got(me.id); if (q.L.every(k => G.has(k))) return J({ ok: 1, had: 1, me: this.pub(me) });
    for (const k of q.L) { const m = /^(my|ev)([0-8])/.exec(k); if (m && !this.hasCh(me, +m[2], G)) return J({ e: 'Unlock that homie first' }, 400) }
    const c = this.bdPrice(q, G); if (b.c !== c) return J({ e: 'The price changed. Take another look', me: this.pub(me) }, 400); if (have < c) return poor(c); put(i, -c); for (const k of [...q.L, ...q.x]) if (!G.has(k)) put(k, 0); return J({ ok: 1, me: this.pub(me) })
  }
  store() { const k = this.key(); return { on: k ? 1 : 0, test: /_test_/.test(k) ? 1 : 0, packs: Object.entries(PACKS).map(([id, [c, p]]) => ({ id, c, p })), gems: Object.entries(GEMS).map(([id, [c, p]]) => ({ id, c, p })), gc: GCOST } }
  async stripe(path, form) {
    const h = { authorization: 'Bearer ' + this.key() }; if (form) { h['content-type'] = 'application/x-www-form-urlencoded'; h['idempotency-key'] = rnd(16) }
    const r = await fetch((this.env.STRIPE_API || 'https://api.stripe.com') + path, { method: form ? 'POST' : 'GET', headers: h, body: form ? new URLSearchParams(form).toString() : undefined }); let j = {}; try { j = await r.json() } catch (e) { } return { ok: r.ok, code: r.status, j }
  }
  async buy(me, b, origin) {
    if (!this.key()) return J({ e: 'The coin store is not open yet' }, 400); const gs = Object.hasOwn(GEMS, b.pack), p = gs ? GEMS[b.pack] : Object.hasOwn(PACKS, b.pack) ? PACKS[b.pack] : null; if (!p) return J({ e: 'Pick a pack' }, 400); if (b.ok !== 1) return J({ e: 'Confirm your age first' }, 400);
    if (!this.limit('b' + me.id, 12, 36e5)) return J({ e: 'Too many tries. Wait a little' }, 429);
    let back; try { back = new URL(String(b.back || '')) } catch (e) { } if (!back || back.origin !== origin || !(back.protocol === 'https:' || back.hostname === 'localhost')) return J({ e: 'Open the game on its own site to buy coins' }, 400); const base = back.origin + back.pathname;
    const r = await this.stripe('/v1/checkout/sessions', { mode: 'payment', 'payment_method_types[0]': 'card', client_reference_id: me.id, 'metadata[u]': me.id, 'metadata[pack]': b.pack, 'metadata[name]': me.name, 'payment_intent_data[metadata][u]': me.id, 'payment_intent_data[metadata][name]': me.name, 'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'usd', 'line_items[0][price_data][unit_amount]': String(p[1]), 'line_items[0][price_data][product_data][name]': 'HOMIEVERSE ' + p[0].toLocaleString('en-US') + (gs ? ' Verse Gems' : ' Homie Coins'), 'line_items[0][price_data][product_data][description]': (gs ? 'In-game gems for ' : 'In-game coins for ') + me.name, success_url: base + '?paid=1', cancel_url: base + '?paid=0' });
    if (!r.ok || !r.j.id || !/^https:\/\//.test(r.j.url || '')) return J({ e: 'Stripe said no. Try again in a minute' }, 502);
    this.sql.exec("INSERT INTO buys(sid,u,pack,coins,cents,st,t) VALUES(?,?,?,?,?,'open',?)", r.j.id, me.id, b.pack, gs ? 0 : p[0], p[1], now()); return J({ ok: 1, url: r.j.url });
  }
  // asks Stripe itself whether a checkout was paid. The phone is never trusted about money
  async settleBuys(me) {
    if (!this.key()) return; const t = now(), L = this.sql.exec("SELECT * FROM buys WHERE u=? AND (st='open' AND chk<? OR st='paid' AND chk<? AND t>?) ORDER BY t DESC LIMIT 6", me.id, t - 1500, t - DAY, t - 120 * DAY).toArray();
    for (const x of L) {
      this.sql.exec('UPDATE buys SET chk=? WHERE sid=?', t, x.sid); const r = await this.stripe('/v1/checkout/sessions/' + encodeURIComponent(x.sid) + '?expand[]=payment_intent.latest_charge').catch(() => ({ ok: 0 })); if (!r.ok) continue;
      const s = r.j, ch = s.payment_intent && s.payment_intent.latest_charge, back = ch && (ch.refunded || ch.disputed); if (s.client_reference_id !== me.id || s.amount_total !== x.cents || s.currency !== 'usd') continue;
      const st = back ? 'back' : s.payment_status === 'paid' ? 'paid' : s.status === 'expired' ? 'gone' : x.st; if (st !== x.st) { this.sql.exec('UPDATE buys SET st=? WHERE sid=?', st, x.sid); this.push(me.id, { k: 'coins', n: this.bought(me.id), pp: this.hasPass(me.id), gm: this.gem(me.id) }) }
    }
  }
  // what other players may see
  ns(u) { const m = /"ns":"(nm_[a-z]{2,8})"/.exec(u.pf || ''); return m ? m[1] : '' }
  card(u) { const v = this.live.get(u.id); return { ns: this.ns(u), pid: u.pid, name: u.name, rp: u.rp || 0, lv: u.lv || 1, ch: u.ch || 0, tt: u.tt || '', w: u.w, l: u.l, on: v ? v.st === 'end' ? 'menu' : v.st : '' } }
  // profile text from a phone: only short plain ids and numbers get through
  okPf(v, G) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null; const id = x => typeof x === 'string' && /^[A-Za-z0-9_]{1,14}$/.test(x) ? x : '', num = x => { x = Math.round(+x); return isFinite(x) ? Math.min(1e9, Math.max(0, x)) : 0 }, o = {};
    for (const k of ['idl', 'scs', 'lb', 'ru', 'sb']) o[k] = id(v[k]); o.o = Math.min(19, num(v.o)); { const c = Math.min(8, num(v.oc)); if (o.o > 9 && o.o < 15 && !(G && G.has(o.o === 10 ? 'my' + c : 'ev' + c + (o.o - 10)))) o.o = 0 } o.ns = G && G.has(id(v.ns)) && /^nm_/.test(v.ns) ? v.ns : ''; o.pp = v.pp ? 1 : 0; if (typeof v.hm === 'string' && /^[0-9.]{41,150}~[A-Za-z0-9 .,'!?*#+()_:-]{1,12}$/.test(v.hm)) o.hm = v.hm; o.tk = (Array.isArray(v.tk) ? v.tk : []).slice(0, 3).map(q => Array.isArray(q) ? [id(q[0]), num(q[1])] : null).filter(q => q && q[0]); o.bd = (Array.isArray(v.bd) ? v.bd : []).slice(0, 3).map(id).filter(Boolean);
    o.st = {}; for (const m of ['on', 'rk']) if (Array.isArray(v.st && v.st[m])) o.st[m] = v.st[m].slice(0, 7).map(num); const s = JSON.stringify(o); return s.length <= 900 ? s : null
  }
  prof(u) { let pf = null; try { pf = JSON.parse(u.pf || 'null') } catch (e) { } return { ...this.card(u), cw: this.one('SELECT COUNT(*) n FROM cups WHERE u=?', u.id).n, ws: u.ws || 0, pf, place: u.w + u.l > 0 ? this.one('SELECT COUNT(*) n FROM users WHERE w+l>0 AND (rp>? OR rp=? AND w>?)', u.rp || 0, u.rp || 0, u.w).n + 1 : 0 } }
  gifts(id, all) { return this.sql.exec("SELECT g.id,g.n,g.k,g.i,g.p,u.ch c FROM gifts g LEFT JOIN users u ON u.id=g.a WHERE g.b=? AND g.got=0" + (all ? '' : " AND g.k<>'adm'") + ' ORDER BY g.t LIMIT 20', id).toArray() }
  // ---------- the owner sends anything to anybody. One box can hold coins, gems, the pass, bags and any items
  seek(me, b) {
    if (!this.adm(me)) return J({ e: 'No' }, 403); const q = String(b.q || '').trim().toLowerCase().slice(0, 20), id = q.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^HV(?=.{8}$)/, ''), o = Math.max(0, Math.min(1e5, Math.floor(+b.o) || 0)), lk = q.replace(/[\\%_]/g, c => '\\' + c);
    const w = "low<>'hvadmin'" + (q ? " AND (low LIKE ? ESCAPE '\\' OR (?<>'' AND pid LIKE ?))" : ''), a = q ? ['%' + lk + '%', id.length > 2 ? id : '', id + '%'] : [];
    const L = this.sql.exec('SELECT * FROM users WHERE ' + w + ' ORDER BY ' + (q ? '(low=?) DESC,(low LIKE ? ESCAPE \'\\\') DESC,' : '') + 'COALESCE(seen,0) DESC,id LIMIT 31 OFFSET ?', ...a, ...(q ? [q, lk + '%'] : []), o).toArray();
    return J({ ok: 1, now: now(), n: this.one('SELECT COUNT(*) n FROM users WHERE ' + w, ...a).n, more: L.length > 30 ? 1 : 0, L: L.slice(0, 30).map(u => ({ ...this.card(u), seen: u.seen || 0 })) })
  }
  hasOf(u) { const s = u.save && this.read(u.save); return new Set([...(s ? s.own : []), ...this.got(u.id)].filter(Boolean)) }
  // ---------- BACKUP. The owner downloads everything that matters, a piece at a time, and can put back what is missing.
  // It asks for the admin password every time, so a borrowed phone is not enough. The game scrambles the file before it is saved
  async backup(me, b) {
    if (!this.adm(me)) return J({ e: 'No' }, 403); if (!this.limit('bk' + me.id, 3000, 36e5)) return J({ e: 'Slow down' }, 429);
    const want = String(this.env.ADMIN_PASS || '').trim(); if (want.length < 8 || !same(await sha('hvadmin:' + want), String(b.k || ''))) return this.limit('bkx' + me.id, 10, 36e5) ? J({ e: 'Wrong admin password' }, 401) : J({ e: 'Too many tries. Wait an hour' }, 429);
    const T = ['users', 'fr', 'buys', 'gems', 'gifts', 'codes', 'cuse', 'cups', 'kv', 'waits', 'warn', 'modlog', 'rep'];
    if (b.a === 'list') return J({ ok: 1, v: 1, t: now(), T: T.map(k => [k, this.one('SELECT COUNT(*) n FROM ' + k).n]) });
    const t = String(b.tb || ''); if (!T.includes(t)) return J({ e: 'No' }, 400);
    if (b.a === 'get') { const o = Math.max(0, Math.floor(+b.o) || 0), L = this.sql.exec('SELECT rowid _r,* FROM ' + t + ' WHERE rowid>? ORDER BY rowid LIMIT 150', o).toArray(); return J({ ok: 1, L: L.map(({ _r, ...q }) => q), o: L.length ? L[L.length - 1]._r : 0, end: L.length < 150 ? 1 : 0 }) }
    // putting back only ever adds what is gone. An account that is here now is never touched
    if (b.a === 'put') {
      let C = []; try { C = this.sql.exec('PRAGMA table_info(' + t + ')').toArray().map(c => c.name) } catch (e) { } if (!C.length) C = [...(this.sql.exec('SELECT * FROM ' + t + ' LIMIT 1').columnNames || [])]; if (!C.length) return J({ e: 'The server could not read its own list. Nothing was changed' }, 500); let er = ''; const cnt = () => this.one('SELECT COUNT(*) n FROM ' + t).n, had = cnt(); let k = 0;
      for (const r of (Array.isArray(b.L) ? b.L : []).slice(0, 150)) {
        if (!r || typeof r !== 'object' || t === 'users' && (r.low === 'hvadmin' || !r.id)) { k++; continue }
        const c = C.filter(x => Object.hasOwn(r, x) && (r[x] === null || ['string', 'number'].includes(typeof r[x]))); if (!c.length) { k++; continue }
        try { this.sql.exec('INSERT OR IGNORE INTO ' + t + '(' + c.map(x => '"' + x + '"').join(',') + ') VALUES(' + c.map(() => '?').join(',') + ')', ...c.map(x => r[x])) } catch (e) { k++; er = String(e.message || e).slice(0, 80) }
      }
      const n = cnt() - had; if (t === 'users' && n) this.modLog(me, 'put back ' + n + ' accounts from a backup', '', me, ''); return J({ ok: 1, n, k, er })
    }
    return J({ e: 'No' }, 400)
  }
  // takes coins or gems back out of an account, never below zero. Coins live in the save, so the saved copy changes now and the phone changes its own the next time it asks
  admTake(me, b, o) {
    const n = v => { v = Math.floor(+v); return v > 0 ? Math.min(v, 1e9) : 0 }, r = /^[a-f0-9]{16}$/.test(b.r || '') ? b.r : ''; if (r) { if (this.kv('at:' + me.id) === r) return J({ ok: 1, had: 1 }); this.kv('at:' + me.id, r) }
    const s = o.save && this.read(o.save), c = Math.min(n(b.c), s ? s.c : 0), g = Math.min(n(b.g), Math.max(0, this.gem(o.id))); if (!c && !g) return J({ e: o.name + ' has nothing to take' }, 400);
    if (g) this.giveGem(o.id, 'adt:' + rnd(8), -g);
    if (c) { const k = (o.tkn || 0) + c; let h = o.chk; try { const q = JSON.parse(o.chk || 'null'); if (q) { q.hw = Math.max(0, (q.hw || 0) - c); h = JSON.stringify(q) } } catch (e) { } this.sql.exec('UPDATE users SET tkn=?,save=?,chk=? WHERE id=?', k, takeOff(o.save, c, k), h, o.id) }
    this.modLog(me, 'took ' + [c && c.toLocaleString('en-US') + ' coins', g && g.toLocaleString('en-US') + ' gems'].filter(Boolean).join(' and '), '', o, String(b.m || '')); this.push(o.id, { k: 'took', c, g }); const z = this.read((this.one('SELECT save FROM users WHERE id=?', o.id) || {}).save || ''); return J({ ok: 1, took: { c, g }, c: z ? z.c : 0, g: this.gem(o.id), on: this.live.has(o.id) ? 1 : 0 })
  }
  admGift(me, b) {
    if (!this.adm(me)) return J({ e: 'No' }, 403); const o = this.one('SELECT * FROM users WHERE pid=?', String(b.pid || '').toUpperCase()); if (!o || this.adm(o)) return J({ e: 'Can not find that player' }, 404);
    if (b.a === 'see') { const s = o.save && this.read(o.save); return J({ ok: 1, own: [...this.hasOf(o)], ps: this.passHas(o) || this.passWait(o.id) ? 1 : 0, c: s ? s.c : 0, g: this.gem(o.id), w: this.one("SELECT COUNT(*) n FROM gifts WHERE b=? AND k='adm' AND got=0", o.id).n, H: this.sql.exec("SELECT i,t,got FROM gifts WHERE b=? AND k='adm' ORDER BY t DESC LIMIT 5", o.id).toArray() }) }
    if (b.a === 'take') return this.admTake(me, b, o);
    const n = (v, m) => { v = Math.floor(+v); return v > 0 ? Math.min(v, m) : 0 }, c = n(b.c, 1e6), g = n(b.g, 1e5), bg = n(b.bg, 50), ps = b.ps ? 1 : 0; let L = (Array.isArray(b.L) ? b.L : []).filter(i => typeof i === 'string' && /^[A-Za-z0-9_]{2,14}$/.test(i) && i !== 'pass').slice(0, 400);
    // an evolved look needs the levels under it
    L = [...new Set(L.flatMap(i => { const m = /^ev([0-8])([2-4])$/.exec(i); return m ? Array.from({ length: +m[2] }, (_, k) => 'ev' + m[1] + (k + 1)) : [i] }))];
    if (!c && !g && !bg && !ps && !L.length) return J({ e: 'The box is empty. Pick something first' }, 400); if (this.gifts(o.id, 1).length >= 20) return J({ e: o.name + ' has 20 gifts to open already' }, 400);
    const id = rnd(8), m = String(b.m || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 80), r = /^[a-f0-9]{16}$/.test(b.r || '') ? b.r : '';
    // sent twice because the answer got lost? Still one gift
    if (r) { if (this.kv('ag:' + me.id) === r) return J({ ok: 1, had: 1 }); this.kv('ag:' + me.id, r) }
    // coins and coin items are real progress, so the cheat check has to know about them
    const p = c + bg * EARN.bag + L.reduce((a, i) => a + (!Object.hasOwn(GCOST, i) && Object.hasOwn(PRICE, i) ? PRICE[i] : 0), 0);
    this.sql.exec("INSERT INTO gifts(id,a,b,n,k,i,p,t) VALUES(?,?,?,'HOMIEVERSE','adm',?,?,?)", id, me.id, o.id, JSON.stringify({ c, g, bg, ps, L, m }), p, now()); this.push(o.id, { k: 'gift2' }); this.tell(o.id, 'soc', { t: 'A GIFT FROM HOMIEVERSE', b: m || 'Something big is waiting for you. Come open it.', u: '', g: 'gift' }); return J({ ok: 1, on: this.live.has(o.id) ? 1 : 0 })
  }
  // opening it can be asked again as often as needed: the answer is written down the first time
  admOpen(me, b) {
    const g = this.one("SELECT * FROM gifts WHERE id=? AND b=? AND k='adm' AND got=0", String(b.id || ''), me.id); if (!g) return J({ e: 'That gift is open already', gone: 1 }, 404); let q = JSON.parse(g.i);
    if (!q.R) { const H = this.hasOf(me), R = { c: q.c, g: q.g, bg: q.bg, ps: 0, L: [], D: [] };
      for (const i of q.L) if (H.has(i)) { R.D.push(i); if (Object.hasOwn(GCOST, i)) R.g += GCOST[i]; else if (Object.hasOwn(PRICE, i)) R.c += PRICE[i] } else { R.L.push(i); if (Object.hasOwn(GCOST, i)) this.giveGem(me.id, 'use:' + i, 0) }
      if (q.ps) { if (this.passHas(me)) { R.g += GCOST.pass; R.D.push('pass') } else { R.ps = 1; this.giveGem(me.id, 'use:pass' + this.passV(), 0) } }
      if (R.g) this.giveGem(me.id, 'ag:' + g.id, R.g); q = { ...q, R }; this.sql.exec('UPDATE gifts SET i=? WHERE id=?', JSON.stringify(q), g.id) }
    return J({ ok: 1, R: q.R, me: this.pub(me) })
  }
  push(id, o) { const v = this.live.get(id); if (!v) return false; try { v.ws.send(JSON.stringify(o)); return true } catch (e) { return false } }
  // does this person have it already?
  owns(u, i) { const s = u.save && this.read(u.save); return !!s && s.own.includes(i) }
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
  about(me, b) { if (b.tos && typeof b.tos === 'object' && b.tos.v > 0 && b.tos.v < 1000 && ['a', 't'].includes(b.tos.b)) { const o = JSON.stringify({ v: b.tos.v | 0, b: b.tos.b, t: Math.min(now(), Math.max(0, Math.floor(+b.tos.t || 0))) }), w = (() => { try { return JSON.parse(me.tos || '{}') } catch (e) { return {} } })(); if (!(w.v >= (b.tos.v | 0) && w.b === b.tos.b)) this.sql.exec('UPDATE users SET tos=? WHERE id=?', o, me.id) } const lv = Math.min(9999, Math.max(1, b.lv | 0)), ch = Math.min(20, Math.max(0, b.ch | 0)), tt = typeof b.tt === 'string' ? b.tt.replace(/[^A-Z0-9 .'!-]/g, '').slice(0, 24) : ''; if (b.lv != null && (lv !== me.lv || ch !== me.ch || tt !== (me.tt || ''))) this.sql.exec('UPDATE users SET lv=?,ch=?,tt=? WHERE id=?', lv, ch, tt, me.id); if (b.pf) { const s = this.okPf(b.pf, this.adm(me) ? { has: () => true } : this.got(me.id)); if (s && s !== me.pf) this.sql.exec('UPDATE users SET pf=? WHERE id=?', s, me.id) } }
  async user(tok) { if (typeof tok !== 'string' || !/^[0-9a-f]{48}$/.test(tok)) return null; const t = this.one('SELECT * FROM tokens WHERE t=?', await sha(tok)); if (!t || t.ex < now()) return null; return this.one('SELECT * FROM users WHERE id=?', t.u) }
  async login(u) { const tok = rnd(24); this.sql.exec('INSERT INTO tokens(t,u,ex) VALUES(?,?,?)', await sha(tok), u.id, now() + 180 * DAY); this.sql.exec('DELETE FROM tokens WHERE ex<?', now()); this.sql.exec('UPDATE users SET seen=? WHERE id=?', now(), u.id); return tok }

  async fetch(req) {
    const u = new URL(req.url), p = u.pathname, ip = req.headers.get('x-hv-ip');
    try {
      if (req.headers.get('upgrade') === 'websocket') { const pair = new WebSocketPair(), [c, s] = [pair[0], pair[1]]; s.accept(); if (p === '/peerjs') this.signal(s, u); else if (p === '/relay') this.relay(s, u); else if (p === '/queue') await this.join(s, u, req); else if (p === '/live') await this.enter(s, u); else s.close(1008, 'no'); return new Response(null, { status: 101, webSocket: c }) }
      if (req.method === 'GET') {
        if (p === '/') return J({ ok: 1, now: now(), verse: verse().n, game: 'HOMIEVERSE', v: 46, store: this.store().on, online: this.live.size, waiting: this.queue.size, fighting: this.matches.size, dc: this.kv('dc'), cup: this.cupPub('') });
        if (p === '/ping') return new Response('1', { headers: { ...CORS, 'cache-control': 'no-store' } });
        if (p === '/bot') return await this.dcSet(u.origin, ip);
        if (p === '/top') return J({ v: 2, top: this.board(), n: this.one('SELECT COUNT(*) n FROM users WHERE w+l>0').n });
        if (p === '/cfg') return J({ ok: 1, now: now(), ...this.cfgPub() });
        if (p === '/song') return this.song(u.searchParams.get('id'));
        if (p === '/shop') return J({ ok: 1, now: now(), ...this.store() });
        return J({ e: 'not found' }, 404);
      }
      if (p === '/report/file') return await this.repFile(req, ip);
      if (p === '/adm/song') return await this.songUp(req, ip);
      const raw = await req.text(); if (raw.length > 20000) return J({ e: 'Too big' }, 413);
      const b = p === '/discord' ? {} : JSON.parse(raw || '{}');
      if (p === '/discord') return await this.dcIn(req, raw);
      if ((p === '/signup' || p === '/login') && String(b.u || '').trim().toLowerCase() === 'hvadmin') { const r = await this.admLog(b, ip, p === '/login'); if (r) return r }
      if (p === '/signup') {
        if (!this.limit('s' + ip, 5, 36e5)) return J({ e: 'Too many new accounts from here. Try later' }, 429);
        const name = String(b.u || '').trim(); if (!/^[A-Za-z0-9_.]{3,12}$/.test(name)) return J({ e: 'Names are 3 to 12 letters, numbers, _ or .' }, 400);
        if (!/^[0-9a-f]{64}$/.test(b.k || '')) return J({ e: 'Bad password' }, 400);
        if (this.one('SELECT id FROM users WHERE low=?', name.toLowerCase())) return J({ e: 'That name is taken' }, 409);
        const sv = this.okSave(b.save) ? this.read(b.save) : null; if (sv && !this.fresh(sv)) return J({ e: 'Suspicious activity detected. This progress can not be put on an account' }, 400);
        const dv = /^[a-f0-9]{32}$/.test(b.d || '') ? b.d : '', full = () => dv && this.one('SELECT COUNT(*) n FROM users WHERE dv=?', dv).n >= 2; if (full()) return J({ e: 'This device already has 2 accounts. Log in to one of them, or delete one first' }, 403);
        if (dv && this.one('SELECT COUNT(*) n FROM mkd WHERE d=? AND t>?', dv, now() - 30 * DAY).n >= 8) return J({ e: 'Too many new accounts on this device. Try again next month' }, 403);
        const salt = rnd(16), id = rnd(8), pass = await sha(salt + b.k); if (full()) return J({ e: 'This device already has 2 accounts' }, 403);
        // checked again because hashing gave other requests a turn
        if (this.one('SELECT id FROM users WHERE low=?', name.toLowerCase())) return J({ e: 'That name is taken' }, 409);
        this.sql.exec('INSERT INTO users(id,name,low,salt,pass,save,rev,made,seen) VALUES(?,?,?,?,?,?,1,?,?)', id, name, name.toLowerCase(), salt, pass, sv ? b.save : null, now(), now());
        if (dv) { this.sql.exec('UPDATE users SET dv=? WHERE id=?', dv, id); this.sql.exec('INSERT INTO mkd(d,t) VALUES(?,?)', dv, now()); this.sql.exec('DELETE FROM mkd WHERE t<?', now() - 31 * DAY) }
        const x = this.one('SELECT * FROM users WHERE id=?', id); if (sv) this.sql.exec('UPDATE users SET chk=? WHERE id=?', JSON.stringify(this.base(x, sv)), id); if (sv) this.passGems(x, sv); return J({ ok: 1, now: now(), t: await this.login(x), me: this.pub(x), rev: 1 });
      }
      if (p === '/login') {
        const low = String(b.u || '').trim().toLowerCase().slice(0, 12); if (!this.limit('l' + ip, 12, 9e5) || !this.limit('n' + low, 12, 9e5)) return J({ e: 'Too many tries. Wait 15 minutes' }, 429);
        const x = this.one('SELECT * FROM users WHERE low=?', low), h = await sha((x ? x.salt : 'none') + String(b.k || '')); if (!x || !same(h, x.pass)) return J({ e: 'Wrong name or password' }, 401);
        return J({ ok: 1, now: now(), t: await this.login(x), me: this.pub(x), save: x.save, rev: x.rev });
      }
      if (p === '/hi') return await this.hi(b, ip);
      if (p === '/sub') return await this.sub(b, ip);
      if (p === '/bug') return await this.bug(b, ip);
      if (p === '/ice') return await this.ice(ip);
      if (p === '/minor') return await this.minor(b, ip);
      if (p === '/reset') {
        const low = String(b.u || '').trim().toLowerCase().slice(0, 12), c = this.code(b.c); if (!this.limit('l' + ip, 12, 9e5) || !this.limit('r' + low, 12, 9e5)) return J({ e: 'Too many tries. Wait 15 minutes' }, 429);
        if (!/^[0-9a-f]{64}$/.test(b.k || '')) return J({ e: 'Bad password' }, 400); const id = (this.one("SELECT id FROM users WHERE low=? AND low<>'hvadmin'", low) || {}).id || 'none', h = await sha('rc:' + id + ':' + c), salt = rnd(16), pass = await sha(salt + b.k), nc = this.mkRc(), nh = await sha('rc:' + id + ':' + nc);
        // looked up again here, so the same code can never be used twice
        const x = this.one('SELECT * FROM users WHERE id=?', id), good = x && c.length === 12 && (x.rc && same(h, x.rc) || x.tc && x.tx > now() && same(h, x.tc)); if (!good) return J({ e: 'That name and code do not go together, or the code ran out' }, 401);
        this.sql.exec("UPDATE users SET salt=?,pass=?,rc=?,tc='',tx=0 WHERE id=?", salt, pass, nh, id); this.sql.exec('DELETE FROM tokens WHERE u=?', id); const v = this.live.get(id); if (v) try { v.ws.close(1000, 'moved') } catch (e) { }
        return J({ ok: 1, now: now(), t: await this.login(x), me: this.pub(x), save: x.save, rev: x.rev, rc: nc });
      }
      const me = await this.user(b.t); if (!me) return J({ e: 'Log in again', out: 1 }, 401);
      if (p === '/me') { await this.settleBuys(me); this.about(me, b); this.setPid(me, b.pid); this.clock(me, b); this.ptTell(this.ptOf(me.id)); if (me.ban > now()) return J(this.banned(me, { ok: 1, v: 31, me: this.pub(me), gifts: [] })); return J({ ok: 1, v: 31, now: now(), q: this.lines(), me: this.pub(me), gifts: this.gifts(me.id, b.gv), wn: this.warned(me.id), rq: this.adm(me) ? this.repN() : undefined, save: b.rev === me.rev ? undefined : me.save, rev: me.rev }) }
      // a locked account can still pay, log out or be deleted, nothing else
      if (me.ban > now() && !['/buy/sync', '/logout', '/delete', '/result', '/rank', '/profile', '/friends', '/party/leave'].includes(p)) return J(this.banned(me), 403);
      if (p === '/save') {
        let s = this.okSave(b.save) ? this.read(b.save) : null; if (!s) return J({ e: 'Bad save' }, 400); if (!this.limit('v' + me.id, 150, 36e5)) return J({ e: 'Slow down' }, 429);
        if (b.rev !== me.rev && !b.force) return J({ e: 'newer', save: me.save, rev: me.rev }, 409); // another device saved first
        await this.settleBuys(me); const z = this.one('SELECT * FROM users WHERE id=?', me.id); if (!z) return J({ e: 'Log in again', out: 1 }, 401); if (z.rev !== me.rev && !b.force) return J({ e: 'newer', save: z.save, rev: z.rev }, 409);
        // this phone has not heard yet that coins were taken: take them out of what it sends
        { const d = (z.tkn || 0) - s.tkn; if (d > 0) { b.save = takeOff(b.save, d, z.tkn); s = this.read(b.save) } }
        const c = this.adm(z) ? this.base(z, s) : this.judge(z, s); if (!c) { z.ban = now() + EARN.ban; z.bw = ''; this.sql.exec("UPDATE users SET ban=?,bw='',flags=flags+1 WHERE id=?", z.ban, z.id); const q = this.queue.get(z.id); if (q) { this.queue.delete(z.id); q.send({ e: 'Your account is locked' }); try { q.ws.close(1000, 'locked') } catch (e) { } } return J(this.banned(z), 403) }
        this.sql.exec('UPDATE users SET save=?,rev=rev+1,seen=?,chk=? WHERE id=?', b.save, now(), JSON.stringify(c), z.id); this.passGems(z, s); return J({ ok: 1, now: now(), rev: z.rev + 1, gm: this.gem(z.id), tkn: z.tkn || 0 });
      }
      // your own recovery code. Asking again makes a new one and the old one stops working
      if (p === '/recover') {
        if (this.adm(me)) {
          const o = this.one("SELECT * FROM users WHERE low=? AND low<>'hvadmin'", String(b.name || '').trim().toLowerCase()); if (!o) return J({ e: 'Nobody has that name' }, 404); const f = { name: o.name, lv: o.lv || 1, rp: o.rp || 0, made: o.made || 0, seen: o.seen || 0 }; if (b.a !== 'make') return J({ ok: 1, o: f });
          const c = this.mkRc(), h = await sha('rc:' + o.id + ':' + c); this.sql.exec('UPDATE users SET tc=?,tx=? WHERE id=?', h, now() + DAY, o.id); return J({ ok: 1, o: f, rc: c })
        }
        if (!this.limit('rc' + me.id, 10, 36e5)) return J({ e: 'Too many new codes. Try later' }, 429); const c = this.mkRc(), h = await sha('rc:' + me.id + ':' + c); this.sql.exec('UPDATE users SET rc=? WHERE id=?', h, me.id); return J({ ok: 1, rc: c })
      }
      if (p === '/cup') return this.cupReq(me, b, ip);
      if (p === '/dc') return this.dcLink(me, b);
      if (p === '/code') return this.redeem(me, b, ip);
      if (p === '/codes') return this.codeAdm(me, b);
      if (p === '/push') return this.pushAdm(me, b);
      if (p === '/stats') return this.stats(me);
      if (p === '/adm/find') return this.seek(me, b);
      if (p === '/adm/cfg') return this.cfgSet(me, b);
      if (p === '/adm/watch') return this.watch(me, b);
      if (p === '/adm/gift') return this.admGift(me, b);
      if (p === '/adm/bak') return await this.backup(me, b);
      if (p === '/gift/open') return this.admOpen(me, b);
      if (p === '/gifts') return J({ ok: 1, gifts: this.gifts(me.id, 1) });
      if (p === '/report') return await this.report(me, b, ip);
      if (p === '/warn/ok') { this.sql.exec('UPDATE warn SET seen=? WHERE u=? AND id=?', now(), me.id, String(b.id || '')); return J({ ok: 1, wn: this.warned(me.id) }) }
      if (p === '/adm/rep') return await this.admRep(me, b);
      if (p === '/bugs') { if (!this.adm(me)) return J({ e: 'No' }, 403); if (b.a === 'del') this.sql.exec('DELETE FROM bugs WHERE id=?', String(b.id || '')); return J({ ok: 1, now: now(), L: this.sql.exec('SELECT * FROM bugs ORDER BY t DESC LIMIT 60').toArray() }) }
      if (p === '/gems') return this.spend(me, b);
      if (p === '/buy') return this.buy(me, b, req.headers.get('origin') || '');
      if (p === '/buy/sync') { if (!this.limit('y' + me.id, 200, 6e5)) return J({ e: 'Slow down' }, 429); await this.settleBuys(me); return J({ ok: 1, cb: this.bought(me.id), pp: this.hasPass(me.id), gm: this.gem(me.id), ...this.store() }) }
      if (p === '/profile') { if (!this.limit('p' + me.id, 120, 6e5)) return J({ e: 'Slow down a little' }, 429); const o = /^[A-Z0-9]{8}$/.test(b.pid || '') ? this.one('SELECT * FROM users WHERE pid=?', b.pid) : null; return o ? J({ ok: 1, c: this.prof(o) }) : J({ e: 'No profile yet' }, 404) }
      if (p === '/gift/ok') { let ps = 0; for (const g of (Array.isArray(b.ids) ? b.ids : []).slice(0, 20)) if (typeof g === 'string') { const r = this.one('SELECT id,a,k FROM gifts WHERE id=? AND b=? AND got=0', g, me.id); if (!r) continue; this.sql.exec('UPDATE gifts SET got=1 WHERE id=? AND b=?', g, me.id); if (r.k === 'pass') { if (this.passHas(me)) { ps = 2; this.passBack(r); continue } ps = 1; this.giveGem(me.id, 'use:pass' + this.passV(), 0) } this.push(r.a, { k: 'gop', n: me.name }) } return J(ps ? { ok: 1, ps, me: this.pub(me) } : { ok: 1 }) }
      if (p === '/gift/has') { if (!this.limit('gh' + me.id, 60, 6e5)) return J({ e: 'Slow down a little' }, 429); const i = String(b.i || ''), L = this.friends(me.id); if (i === 'pass') return J({ ok: 1, left: this.passLeft(me.id), has: L.filter(f => this.passHas(f)).map(f => f.pid), sent: L.filter(f => this.passWait(f.id)).map(f => f.pid) }); return J({ ok: 1, has: L.filter(f => this.owns(f, i)).map(f => f.pid), sent: L.filter(f => this.one('SELECT id FROM gifts WHERE b=? AND i=? AND got=0', f.id, i)).map(f => f.pid) }) }
      if (p === '/logout') { this.sql.exec('DELETE FROM tokens WHERE t=?', await sha(b.t)); return J({ ok: 1 }) }
      if (p === '/delete') { const h = await sha(me.salt + String(b.k || '')); if (!this.limit('d' + me.id, 6, 36e5) || !same(h, me.pass)) return J({ e: 'Wrong password' }, 401); this.erase(me); return J({ ok: 1 }) }
      if (p === '/result') return this.result(me, b);
      if (p === '/bag') return this.bagGems(me);
      if (p === '/daily') return this.dayGems(me, b);
      if (p === '/goals') return this.goals(me, b);
      if (p === '/tower') return this.towerGems(me, b);
      if (p === '/rank') return J({ ok: 1, q: this.lines(), top: this.board(), me: this.pub(me), place: this.one('SELECT COUNT(*) n FROM users WHERE w+l>0 AND (rp>? OR rp=? AND w>?)', me.rp || 0, me.rp || 0, me.w).n + 1, n: this.one('SELECT COUNT(*) n FROM users WHERE w+l>0').n });
      // ---------- party: up to 4 homies who stay together between fights
      if (/^\/party\/(invite|join|leave|kick|go|ready|stop)$/.test(p)) return this.party(me, b, p.slice(7));
      // ---------- custom rooms: up to 16 homies, your own rules
      if (p === '/room') return this.room(me, b);
      // ---------- friends
      if (p === '/friends') { this.setPid(me, b.pid); return J({ ok: 1, ...this.book(me.id) }) }
      if (/^\/friend\/(find|add|yes|no|del|invite|gift)$/.test(p)) {
        const want = String(b.pid || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^HV(?=.{8}$)/, ''), o = /^[A-Z0-9]{8}$/.test(want) ? this.one('SELECT * FROM users WHERE pid=?', want) : null, act = p.slice(8);
        if (!this.limit('f' + me.id, 90, 6e5)) return J({ e: 'Slow down a little' }, 429); if (!o) return J({ e: 'Nobody has that player ID. They need an account first' }, 404); if (o.id === me.id) return J({ e: 'That one is yours' }, 400);
        const mine = this.one('SELECT st FROM fr WHERE a=? AND b=?', me.id, o.id), theirs = this.one('SELECT st FROM fr WHERE a=? AND b=?', o.id, me.id), rel = mine && mine.st ? 'friend' : theirs ? 'asked' : mine ? 'sent' : '';
        if (act === 'find') return J({ ok: 1, c: this.card(o), rel });
        const both = () => { this.sql.exec('INSERT OR REPLACE INTO fr(a,b,st,t) VALUES(?,?,1,?)', me.id, o.id, now()); this.sql.exec('INSERT OR REPLACE INTO fr(a,b,st,t) VALUES(?,?,1,?)', o.id, me.id, now()); this.push(o.id, { k: 'yes', c: this.card(me) }) };
        if (act === 'gift') {
          if (this.adm(me)) return J({ e: 'The admin account can not send gifts' }, 403);
          if (rel !== 'friend') return J({ e: 'You can only gift friends' }, 400); if (this.sameDv(me.id, o.id)) return J({ e: 'You can not gift another account on the same device' }, 400); if (b.k === 'pass') return this.passGift(me, o); if (!/^(fit|ult|ko|tr|win|em|en|idl|scs|lb|ld|sb|wb|wg|wn|wc|hg)$/.test(b.k || '') || !/^[A-Za-z0-9_]{2,14}$/.test(b.i || '')) return J({ e: 'That can not be gifted' }, 400);
          if (this.one('SELECT COUNT(*) n FROM gifts WHERE a=? AND t>?', me.id, now() - DAY).n >= 10) return J({ e: '10 gifts a day is the most. Try tomorrow' }, 429); if (this.gifts(o.id).some(g => g.k === b.k && g.i === b.i)) return J({ e: 'Somebody already sent them that one' }, 400); if (this.owns(o, b.i)) return J({ e: o.name + ' already has that one' }, 400);
          const cost = Object.hasOwn(PRICE, b.i) ? PRICE[b.i] : 0, sv = me.save && this.read(me.save); if (!cost || /^ch\d$|^(ruby|emerald|gold|iced)$/.test(b.i)) return J({ e: 'That can not be gifted' }, 400); if (now() - (me.made || 0) < DAY) return J({ e: 'New accounts can send gifts after 1 day' }, 400);
          let c; try { c = JSON.parse(me.chk || 'null') } catch (e) { } if (sv && !c) c = this.base(me, sv); if (!sv || sv.c - (c.gave || 0) < cost) return J({ e: 'Your coins are still saving. Try again in a few seconds' }, 400);
          c.gave = (c.gave || 0) + cost; c.hw = Math.max(0, c.hw - cost); this.sql.exec('UPDATE users SET chk=? WHERE id=?', JSON.stringify(c), me.id);
          this.sql.exec('INSERT INTO gifts(id,a,b,n,k,i,p,t) VALUES(?,?,?,?,?,?,?,?)', rnd(8), me.id, o.id, me.name, b.k, b.i, cost, now()); this.push(o.id, { k: 'gift', l: this.gifts(o.id) }); this.gifted(o, me); return J({ ok: 1 });
        }
        if (act === 'add') {
          if (rel === 'friend') return J({ e: 'You are already friends' }, 400); if (this.friends(me.id).length >= 100) return J({ e: 'Your friends list is full' }, 400);
          if (rel === 'asked') both(); else if (!mine) { if (this.one('SELECT COUNT(*) n FROM fr WHERE b=? AND st=0', o.id).n >= 30) return J({ e: 'They have too many requests right now' }, 400); this.setPid(me); this.sql.exec('INSERT INTO fr(a,b,st,t) VALUES(?,?,0,?)', me.id, o.id, now()); this.push(o.id, { k: 'ask', c: this.card(me) }); this.tell(o.id, 'soc', { t: me.name + ' wants to be homies', b: 'Open HOMIEVERSE and say yes.', u: '', g: 'ask' + me.pid }) }
        } else if (act === 'yes') { if (!theirs) return J({ e: 'That request is gone' }, 404); both() }
        else if (act === 'no') this.sql.exec('DELETE FROM fr WHERE a=? AND b=? AND st=0', o.id, me.id);
        else if (act === 'del') this.sql.exec('DELETE FROM fr WHERE (a=? AND b=?) OR (a=? AND b=?)', me.id, o.id, o.id, me.id);
        else if (act === 'invite') {
          if (rel !== 'friend') return J({ e: 'You can only invite friends' }, 400); if (!/^[A-Z0-9]{5}$/.test(b.code || '')) return J({ e: 'Bad code' }, 400); if (!this.limit('i' + me.id + o.id, 8, 6e4)) return J({ e: 'Give them a second' }, 429);
          return this.push(o.id, { k: 'inv', c: this.card(me), code: b.code, g: ['team', 'room'].includes(b.g) ? b.g : 'duel' }) ? J({ ok: 1 }) : this.rooms.has(b.code) && this.inRoom.get(me.id) === b.code && this.limit('pi' + me.id + o.id, 1, 18e4) && this.tell(o.id, 'inv', { t: me.name + ' wants to fight', b: 'Tap to jump in their room.', u: '?j=' + b.code, g: 'inv' }) ? J({ ok: 1, pn: 1 }) : J({ e: o.name + ' is not online right now' }, 400);
        }
        if (act !== 'invite') this.tellBook(o.id); return J({ ok: 1, ...this.book(me.id) });
      }
      return J({ e: 'not found' }, 404);
    } catch (e) { return J({ e: e instanceof SyntaxError ? 'Bad request' : 'Server error' }, e instanceof SyntaxError ? 400 : 500) }
  }
  // ---------- is this progress possible? Coins and everything owned count as one number, so buying and saving look the same
  read(s) {
    try {
      const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); if (!Array.isArray(a) || a[0] !== 1) return null;
      const n = v => { v = Math.floor(+v); return isFinite(v) && v > 0 ? Math.min(v, 1e9) : 0 }, L = v => Array.isArray(v) ? v : [], st = L(a[10]), x = L(a[14]), y = L(a[15]), z = L(a[16]);
      const w = L(a[18]), vn = Math.max(1, Math.min(verse().n, n(w[0]) || 1)); return { vn, mp: Math.min(PSMAX, n(w[7])), mc: Math.min(50, n(w[8])), c: n(a[3]), own: [...new Set(String(a[8] || '').split('.'))].slice(0, 400), m: n(st[7]), hm: L(a[12]).slice(0, 9).map(n), tkn: n(a[24]), x: n(a[4]), lvc: Math.min(250, n(a[27])), mb: n(a[28]) & 511, ps: Math.min(PSMAX, vn > 1 ? n(w[2]) : n(x[3])), tro: String(x[4] || ''), bags: Math.min(50, n(y[2])), rk: Math.min(RANK.length - 1, n(y[3])), cg: n(y[4]), pp: z[7] ? 1 : 0, pc: Math.min(50, vn > 1 ? n(w[3]) : n(z[8])) }
    } catch (e) { return null }
  }
  hs(s) { return s.hm.reduce((a, v) => a + v, 0) }
  worth(s, paid, most = s.m * 170 + 1500, go = null) {
    const real = this.hs(s) <= most; let w = s.c + (s.pp && !paid ? PASS_COST : 0);
    // outfits you get for free by playing a homie a lot are worth nothing here
    for (const k of s.own) { if (go && go.has(k)) continue; const o = /^o([0-8])([123])$/.exec(k); if (o && real && (s.hm[+o[1]] || 0) >= [0, 200, 800, 2160][+o[2]]) continue; if (Object.hasOwn(PRICE, k)) w += this.floor(k) }
    return w
  }
  // rewards that can be claimed one time only
  once(me, s, c) {
    let p = 0; for (let i = 0; i < TROPHY.length; i++) if (s.tro[i] === '1' && c.tro[i] !== '1') p += TROPHY[i];
    const sum = (L, a, b) => { let t = 0; for (let i = a + 1; i <= b; i++) t += L[i] || 0; return t }, paid = this.hasPass(me.id), rk = Math.min(s.rk, RANK.reduce((b, r, i) => (me.rp || 0) >= r[0] ? i : b, 0)), cg = Math.min(s.cg, this.bought(me.id));
    const nw = s.vn > (c.vn || 1), c0 = nw ? 1 : c.ps, c1 = nw ? 1 : c.pc; if (nw) { p += sum(FREE, c.ps, Math.max(c.ps, s.mp)); if (s.pp || paid || s.mc > 1) p += sum(PREM, c.pc, Math.max(c.pc, s.mc)) }
    p += sum(FREE, c0, s.ps); if (s.pp || paid) p += sum(PREM, c1, s.pc); for (let i = c.rk + 1; i <= rk; i++) p += RANK[i][1]; p += Math.max(0, cg - c.cg);
    const g = this.one('SELECT COALESCE(SUM(p),0) n FROM gifts WHERE b=?', me.id).n; p += Math.max(0, g - c.gs);
    return { p, c: { ...c, tro: Array.from({ length: TROPHY.length }, (_, i) => s.tro[i] === '1' || c.tro[i] === '1' ? '1' : '0').join(''), vn: Math.max(c.vn || 1, s.vn), ps: nw ? s.ps : Math.max(c.ps, s.ps), pc: s.pp || paid ? (nw ? s.pc : Math.max(c.pc, s.pc)) : c1, rk: Math.max(c.rk, rk), cg: Math.max(c.cg, cg), gs: g } }
  }
  // accounts from before this existed start from whatever they have now
  base(me, s) { const o = this.once(me, s, { tro: '', ps: 1, pc: 1, rk: 0, cg: 0, gs: 0 }).c; o.gs = this.one('SELECT COALESCE(SUM(p),0) n FROM gifts WHERE b=? AND got=1', me.id).n; return { ...o, h7: 1, mb: mbN(s), lb: Math.min(s.lvc, lvReal(s.x, s.m)), hw: this.worth(s, this.hasPass(me.id), 1e12, this.got(me.id)), m: s.m, hs: this.hs(s), bags: s.bags, pot: 0, t: now(), M: EARN.keep, H: EARN.start, D: EARN.daily, gave: 0 } }
  // returns the new notes for this account, or null when the jump is impossible
  judge(me, s) {
    let c; try { c = JSON.parse(me.chk || 'null') } catch (e) { } if (!c) return this.base(me, s);
    const t = now(), dt = Math.max(0, t - c.t), o = this.once(me, s, c), dm = Math.max(0, Math.min(s.m - c.m, Math.floor(dt / 1000 / EARN.secs) + 3)), n = o.c;
    const M = Math.min(EARN.keep, c.M + dt / DAY * EARN.day) + dm * EARN.fight * this.payMax(), h = Math.min(EARN.hourMax, c.H + dt / HOUR * EARN.hour), d = Math.min(EARN.dailyMax * (this.payMax() > 1 ? 2 : 1), c.D + dt / DAY * EARN.daily * this.payMax());
    let pot = c.pot + o.p, bags = Math.min(s.bags, c.bags + Math.ceil(dm * .4) + 1); if (s.bags < c.bags) pot += (c.bags - s.bags) * EARN.bag;
    const lb = Math.max(c.lb | 0, Math.min(s.lvc, lvReal(s.x, c.m + dm))), mb = (c.mb | 0) | mbN(s), lg = lvBag(c.lb | 0, lb) + 3 * (pop9(mb) - pop9(c.mb | 0)); bags = Math.min(s.bags, bags + lg); { const left = c.bags + lg - s.bags; if (lg && left > 0) pot += Math.min(lg, left) * EARN.bag }
    const hs = c.hs + dm * 165 + 400 + (c.h7 ? 0 : (s.hm[5] || 0) + (s.hm[6] || 0)), w = this.worth(s, this.hasPass(me.id), hs, this.got(me.id)); let up = Math.max(0, w - c.hw); const use = Math.min(up, pot); up -= use; pot -= use; if (up > Math.min(M, h, d)) return null;
    return { ...n, h7: 1, lb, mb, hw: Math.max(c.hw, w), m: Math.max(c.m, s.m), hs: Math.max(c.hs, Math.min(hs, this.hs(s))), bags, pot: Math.round(pot), t, M: Math.round(Math.min(EARN.keep, M - up)), H: Math.round(h - up), D: Math.round(d - up), gave: 0 }
  }
  // brand new account that brings progress along: could that many fights have earned it?
  fresh(s) {
    let p = 0; for (let i = 0; i < TROPHY.length; i++) if (s.tro[i] === '1') p += TROPHY[i]; for (let i = 2; i <= s.ps; i++) p += FREE[i] || 0; if (s.vn > 1) for (let i = 2; i <= s.mp; i++) p += FREE[i] || 0; if (s.pp) for (let i = 2; i <= s.pc; i++) p += PREM[i] || 0; p += (lvBag(0, Math.min(s.lvc, lvReal(s.x, s.m))) + 3 * pop9(mbN(s))) * EARN.bag;
    return this.worth(s, 0) <= 6000 + p + s.m * EARN.fight
  }
  banned(me, x) { if (me.bw && me.ban > now()) return { e: me.ban >= REP.ever ? 'This account is banned' : 'This account is suspended', ban: me.ban, bw: me.bw, now: now(), rev: me.rev, ...x }; return { e: 'Suspicious activity detected. Your account is locked for now', ban: me.ban, now: now(), save: me.save, rev: me.rev, ...x } }
  // a phone whose date is wrong by over an hour can not play ranked until 6 hours after it is fixed
  clock(me, b) { const t = now(); if (typeof b.clk !== 'number' || Math.abs(b.clk - t) < HOUR) return; const k = Math.max(t, me.ban || 0) + EARN.lock; if (k - (me.rlk || 0) > 6e4) { this.sql.exec('UPDATE users SET rlk=? WHERE id=?', k, me.id); me.rlk = k } }
  okSave(s) { return typeof s === 'string' && s.length < 16000 && /^HV1\.[\w-]+\.[0-9A-Z]+$/.test(s) }

  board() { return this.sql.exec('SELECT name,rp,w,l,lv,ch,ws,pid,pf FROM users WHERE w+l>0 ORDER BY rp DESC,w DESC,l LIMIT 50').toArray().map(({ pf, ...u }) => ({ ...u, ns: this.ns({ pf }) })) }
  // ---------- who is around: one quiet connection for each player with the game open
  async enter(ws, u) {
    const me = await this.user(u.searchParams.get('t')); if (!me) return ws.close(1008, 'login'); const old = this.live.get(me.id), v = { ws, st: 'menu', n: 0, t: now() }; this.live.set(me.id, v); if (old) try { old.ws.close(1000, 'moved') } catch (e) { }
    this.push(me.id, { k: 'book', ...this.book(me.id) }); if (!old) this.tellOn(me.id); { const y = this.ptOf(me.id); if (y) { delete y.gone[me.id]; this.ptTell(y) } else this.push(me.id, { k: 'pty', p: null }) }
    if (!old) this.crowd(me); if (!this.al) this.wake();
    if (!this.cupOn()) this.cupTick(); if (this.cupOn()) this.push(me.id, { k: 'cup', c: this.cupPub(me.id) }); { const r = this.roomOf(me.id); if (r) { delete r.gone[me.id]; this.roomTell(r) } }
    ws.addEventListener('message', e => {
      if (typeof e.data === 'string' && e.data.startsWith('{"wf":')) { const W = this.W; if (!W || W.id !== me.id || e.data.length > 60000 || now() - (W.f || 0) < 80) return; W.f = now(); if (now() - W.t > 9e5) return this.watchOff(); const a = this.live.get(W.a); if (!a) return this.watchOff(); try { a.ws.send('{"k":"wf",' + e.data.slice(1)) } catch (x) { this.watchOff() } return }
      if (typeof e.data === 'string' && e.data.startsWith('{"vc":')) {
        if (e.data.length > 12000) return; if (now() - (v.vt || 0) > 6e4) { v.vt = now(); v.vn = 0 } if (++v.vn > 200) return; let m; try { m = JSON.parse(e.data) } catch (x) { return }
        const y = this.ptOf(me.id), o = y && typeof m.vc === 'string' && /^[A-Z0-9]{8}$/.test(m.vc) && m.d && typeof m.d === 'object' ? this.one('SELECT id FROM users WHERE pid=?', m.vc) : null; if (!o || o.id === me.id || !y.m.includes(o.id)) return;
        if (!v.pid) v.pid = (this.one('SELECT pid FROM users WHERE id=?', me.id) || {}).pid; if (typeof m.d.d === 'string') m.d.d = sdpFix(m.d.d); this.push(o.id, { k: 'vc', p: v.pid, d: m.d }); return
      }
      if (typeof e.data !== 'string' || e.data.length > 400) return; if (now() - v.t > 6e4) { v.t = now(); v.n = 0 } if (++v.n > 60) return ws.close(1008, 'slow down'); let m; try { m = JSON.parse(e.data) } catch (x) { return }
      if (m && typeof m.pg === 'number' && m.pg > 0) v.pg = Math.min(2000, Math.round(m.pg));
      if (m && ['menu', 'fight', 'room', 'end'].includes(m.st) && m.st !== v.st) { v.st = m.st; this.tellOn(me.id); this.ptTell(this.ptOf(me.id)) }
      if (m && m.no && typeof m.no === 'string') { const o = this.one('SELECT * FROM users WHERE pid=?', m.no); if (o && this.one('SELECT 1 x FROM fr WHERE a=? AND b=? AND st=1', me.id, o.id)) this.push(o.id, { k: 'no', c: this.card(me) }) }
    });
    const bye = () => { if (this.live.get(me.id) === v) { this.live.delete(me.id); this.tellOn(me.id); const y = this.ptOf(me.id); if (y) { const at = y.gone[me.id] = now(); this.ptTell(y); setTimeout(() => { if (y.gone[me.id] === at && !this.live.has(me.id)) this.ptOut(y, me.id) }, 9e4) } } }; ws.addEventListener('close', bye); ws.addEventListener('error', bye);
  }

  // ---------- custom rooms. Up to 16 homies, one host, any rules. START puts everybody in a fight at the same time, or runs a bracket. They pay no gems, so nobody can make a 1 life room to print them
  static ROOM = { max: 16, rest: 9000, set: { m: ['solos', 'duos', 'ffa'], gm: ['std', 'crown', 'block', 'bomb', 'goals', 'glass'], tn: [0, 1], st: [1, 2, 3, 4, 5, 7], time: [60, 90, 120, 180, 240, 300, 480], pw: [.5, 1, 1.5, 2, 3], sd: [0, 50, 100, 160], kb: [.5, .7, 1, 1.35, 1.8, 2.5], sp: [1, 1.25, 1.5], ult: [0, .5, 1, 2, 4], drop: [0, 1, 2, 3, 4], wpn: [0, 1, 2, 3, 4], hz: [0, 1], map: [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] }, def: { m: 'solos', gm: 'std', tn: 0, st: 3, time: 180, pw: 1, sd: 0, kb: 1, sp: 1, ult: 1, drop: 2, wpn: 0, hz: 0, map: -1 } };
  roomOf(id) { return this.rooms.get(this.inRoom.get(id)) || null }
  roomSet(o, w) { const S = Hub.ROOM.set, r = { ...o }; for (const k in S) if (w && Object.hasOwn(w, k) && S[k].includes(w[k])) r[k] = w[k]; if (r.gm === 'goals' && r.m === 'ffa') w && w.m === 'ffa' ? r.gm = 'std' : r.m = 'solos'; return r }
  roomPub(r, id) {
    const c = r.C, W = i => { const u = this.one('SELECT pid,name,ch FROM users WHERE id=?', i); return u ? { pid: u.pid, name: u.name, ch: u.ch || 0, on: this.live.has(i) ? 1 : 0, w: r.won[i] || 0, t: r.cups[i] || 0, r: r.rdy && r.rdy[i] ? 1 : 0 } : null }, B = c || r.last, tm = u => (B.U[u] || []).map(i => B.P[i].pid);
    const o = { code: r.code, host: (this.one('SELECT pid FROM users WHERE id=?', r.host) || {}).pid || '', set: r.set, pub: r.pub ? 1 : 0, run: c ? 1 : 0, next: c ? c.next : 0, now: now(), rd: c ? c.rd : 0, m: r.m.map(W).filter(Boolean) };
    if (B) Object.assign(o, { tn: B.tn, bm: B.m, nm: Object.fromEntries(Object.values(B.P).map(p => [p.pid, [p.name, p.ch]])), B: B.BR.map(L => L.map(q => ({ s: q.s.map(tm), w: q.w.map(u => q.s.indexOf(u)), d: q.d ? 1 : 0, l: q.l ? 1 : 0 }))), ch: B.champ ? tm(B.champ) : null, bid: B.id });
    if (c && c.P[id] && !c.P[id].quit) { const my = this.cupUnit(c, id), g = c.G.find(g => !g.done && g.S.includes(my) && !g.rep[id]); if (g && g.code) o.go = this.cupRoom(c, g) } return o
  }
  roomTell(r) { for (const i of r.m) this.push(i, { k: 'room', r: this.roomPub(r, i) }); if (!this.roomT) this.roomT = setInterval(() => this.roomTick(), 1000) }
  roomOut(r, id, why) {
    const i = r.m.indexOf(id); if (i < 0) return; r.m.splice(i, 1); this.inRoom.delete(id); delete r.gone[id]; if (r.rdy) delete r.rdy[id]; if (r.C && r.C.P[id]) r.C.P[id].quit = 1; this.push(id, { k: 'room', r: null, w: why || '' });
    if (!r.m.length) { this.rooms.delete(r.code); return } if (r.host === id) r.host = r.m.find(i => this.live.has(i)) || r.m[0]; this.roomTell(r)
  }
  roomTick() {
    const t = now(); if (!this.rooms.size) { clearInterval(this.roomT); this.roomT = null; return }
    for (const r of [...this.rooms.values()]) {
      for (const i of r.m.slice()) if (this.live.has(i)) delete r.gone[i]; else if (!r.gone[i]) { r.gone[i] = t; this.roomTell(r) } else if (t - r.gone[i] > 9e4) this.roomOut(r, i);
      const c = r.C; if (!c || !this.rooms.has(r.code)) continue; for (const i in c.P) if (this.live.has(i)) c.P[i].seen = t;
      if (c.next) { if (t >= c.next) { c.next = 0; this.roomRound(r) } continue }
      let ch = 0; for (const g of c.G) if (!g.done && this.cupJudge(c, g)) ch = 1; for (const g of c.G) if (g.done && !g.box.d) { this.roomBox(r, g); ch = 1 }
      if (c.G.every(g => g.done)) { const L = c.BR[c.rd - 1]; if (!c.tn || L.length === 1) { this.roomEnd(r); continue } c.next = t + Hub.ROOM.rest; ch = 1 } if (ch) this.roomTell(r)
    }
  }
  // who moves on. One winner, except when two free for alls are left: then the best two of each make the final
  roomBox(r, g) {
    const c = r.C, b = g.box; b.d = 1; b.l = 0; const L = b.s.filter(u => u !== g.w).sort((x, y) => (c.R[x] ? c.R[x][1] : 9) - (c.R[y] ? c.R[y][1] : 9)); b.w = g.w ? [g.w] : []; if (c.tn && c.m === 'ffa' && c.BR[c.rd - 1].length === 2 && L.length && g.w) { const u = L.find(u => c.U[u].some(i => !c.P[i].quit)); if (u) { b.w.push(u); delete c.R[u] } }
    if (!c.tn && g.w) for (const i of c.U[g.w]) r.won[i] = (r.won[i] || 0) + 1
  }
  roomGo(r) {
    const S = r.set, here = r.m.filter(i => this.live.has(i)); if (here.length < 2) return 'You need at least 2 homies in the room'; const busy = here.find(i => (this.live.get(i) || {}).st === 'fight'); if (busy) return this.one('SELECT name FROM users WHERE id=?', busy).name + ' is still fighting';
    const c = r.C = { id: 'r' + rnd(5), room: 1, m: S.m, tn: S.tn, rl: { ...S }, max: (S.time + 200) * 1000, P: {}, U: {}, R: {}, rd: 0, G: [], next: 0, BR: [], st: 'run', champ: '' }; r.last = null; r.rdy = {}; let ids = here;
    // one too many for 1v1: whoever has played the most sits this one out
    if (!S.tn && S.m === 'solos' && ids.length % 2) { const mx = Math.max(...ids.map(i => r.pl[i] || 0)), out = this.cupMix(ids.filter(i => (r.pl[i] || 0) === mx))[0]; ids = ids.filter(i => i !== out) }
    for (const i of ids) { const u = this.one('SELECT * FROM users WHERE id=?', i); this.setPid(u); c.P[i] = { pid: u.pid, name: u.name, ch: u.ch || 0, seen: now() }; r.pl[i] = (r.pl[i] || 0) + 1 }
    let T; if (S.m === 'duos') { const M = this.cupMix(ids), n = S.tn ? Math.ceil(M.length / 2) : 2 * Math.ceil(M.length / 4); T = Array.from({ length: n }, () => []);
      // two people in the same party stay together
      const two = []; for (const i of M) { const y = this.ptOf(i), o = y && y.m.length === 2 && y.m.find(j => j !== i); if (o && M.includes(o) && !two.flat().includes(i)) two.push([i, o]) } const lone = M.filter(i => !two.flat().includes(i)); for (const p of two) { const e = T.find(q => !q.length); if (e) e.push(...p); else lone.push(...p) } for (const i of lone) T.slice().sort((a, b) => a.length - b.length)[0].push(i); T = T.filter(q => q.length) } else T = this.cupMix(ids).map(i => [i]);
    T.forEach((L, k) => { const u = c.m === 'duos' ? 'T' + k : L[0]; c.U[u] = L; for (const i of L) c.P[i].u = u }); const L = this.cupMix(Object.keys(c.U)), box = s => ({ s, w: [], d: 0, l: 0 });
    if (S.m === 'ffa' || !S.tn) { const n = Math.ceil(L.length / CUP.room[S.m]), G = Array.from({ length: n }, () => []); L.forEach((u, k) => G[k % n].push(u)); c.BR.push(G.map(box)) }
    else { let z = 1; while (z < L.length) z *= 2; let o = [0]; while (o.length < z) { const n = o.length * 2; o = o.flatMap(v => [v, n - 1 - v]) } c.BR.push(Array.from({ length: z / 2 }, (_, k) => box([L[o[k * 2]], L[o[k * 2 + 1]]].filter(Boolean)))); while (c.BR.at(-1).length > 1) c.BR.push(Array.from({ length: c.BR.at(-1).length / 2 }, () => box([]))) }
    this.roomRound(r); return ''
  }
  roomRound(r) {
    const c = r.C; if (c.rd) { const P = c.BR[c.rd - 1]; if (c.m === 'ffa') { const L = P.flatMap(q => q.w); if (L.length < 2) { c.top = L[0] || ''; return this.roomEnd(r) } const n = Math.ceil(L.length / 4), G = Array.from({ length: n }, () => []); L.forEach((u, k) => G[k % n].push(u)); c.BR.push(G.map(s => ({ s, w: [], d: 0, l: 0 }))) } else P.forEach((q, k) => { if (q.w[0]) c.BR[c.rd][k >> 1].s.push(q.w[0]) }) }
    c.rd++; c.G = []; for (const q of c.BR[c.rd - 1]) { const g = { S0: q.s.slice(), S: q.s.slice(), tr: -1, done: 0, w: '', rep: {}, br: {}, Q: [], box: q }; c.G.push(g); if (q.s.length > 1) { q.l = 1; this.cupStart(c, g) } else { g.done = 1; g.w = q.s[0] || ''; q.d = 1; q.w = q.s.slice(0, 1) } } this.roomTell(r)
  }
  roomEnd(r, stop) {
    const c = r.C; r.C = null; if (!c) return; for (const L of c.BR) for (const q of L) q.l = 0; const f = c.BR.at(-1)[0]; if (!stop && c.tn && (c.top || f && f.w[0])) { c.champ = c.top || f.w[0]; for (const i of c.U[c.champ]) r.cups[i] = (r.cups[i] || 0) + 1 }
    r.last = stop ? null : { id: c.id, m: c.m, tn: c.tn, P: c.P, U: c.U, BR: c.BR, champ: c.champ }; this.roomTell(r)
  }
  room(me, b) {
    if (!this.limit('rm' + me.id, 500, 6e5)) return J({ e: 'Slow down a little' }, 429); let r = this.roomOf(me.id); const ok = () => J({ ok: 1, r: this.roomOf(me.id) ? this.roomPub(this.roomOf(me.id), me.id) : null }), no = (e, c = 400) => J({ e }, c);
    if (b.a === 'new' || b.a === 'join') {
      if (!this.live.has(me.id)) return no('Still connecting. Try again in a second'); if (!(+b.v >= 25)) return no('Refresh the game first'); const z = b.a === 'join' ? this.rooms.get(String(b.code || '').toUpperCase()) : null; if (b.a === 'join' && !z) return J({ e: 'No room with that code', none: 1 }, 404); if (z && z.m.includes(me.id)) return ok(); if (z && z.kick[me.id]) return no('The host took you out of that room'); if (z && z.m.length >= Hub.ROOM.max) return no('That room is full. 16 is the most'); if (!z && this.rooms.size >= 500) return no('Too many rooms are open right now. Try again in a minute');
      if (r) this.roomOut(r, me.id); this.setPid(me); if (z) { z.m.push(me.id); this.inRoom.set(me.id, z.code); this.roomTell(z) } else { let code; do code = mkCode(); while (this.rooms.has(code)); r = { code, host: me.id, m: [me.id], set: this.roomSet(Hub.ROOM.def, b.set), gone: {}, won: {}, cups: {}, pl: {}, kick: {}, rdy: {}, pub: 0, C: null, last: null }; this.rooms.set(code, r); this.inRoom.set(me.id, code); this.roomTell(r); const y = this.ptOf(me.id); if (y) for (const i of y.m) if (i !== me.id) this.push(i, { k: 'inv', c: this.card(me), code, g: 'room' }) } return ok()
    }
    // open rooms anybody can walk into. The ones waiting for people come first
    if (b.a === 'list') {
      const L = []; for (const z of this.rooms.values()) { if (!z.pub || z.kick[me.id] || !this.live.has(z.host)) continue; const h = this.one('SELECT name,ch,pid FROM users WHERE id=?', z.host); if (h) L.push({ code: z.code, name: h.name, ch: h.ch || 0, n: z.m.length, max: Hub.ROOM.max, run: z.C ? 1 : 0, set: z.set, me: z.m.includes(me.id) ? 1 : 0 }) }
      L.sort((x, y) => (x.n >= x.max) - (y.n >= y.max) || x.run - y.run || y.n - x.n); return J({ ok: 1, L: L.slice(0, 40), n: L.length })
    }
    if (!r) return J({ ok: 1, r: null }); if (b.a === 'rdy') { if (r.C) return no('They are still fighting'); r.rdy = r.rdy || {}; if (b.on) r.rdy[me.id] = 1; else delete r.rdy[me.id]; this.roomTell(r); return ok() } if (b.a === 'leave') { this.roomOut(r, me.id); return ok() }
    if (b.a === 'r') {
      const c = r.C, g = c && c.G.find(g => g.mid === b.m && g.Q.includes(me.id)); if (!g || g.done || g.rep[me.id]) return ok(); const my = this.cupUnit(c, me.id), un = p => { const i = g.Q.find(i => i && c.P[i].pid === p); return i ? this.cupUnit(c, i) : '' };
      if (b.left) { g.rep[me.id] = { left: 1 }; if (c.tn) c.P[me.id].quit = 1 } else if (b.br) g.br[me.id] = 1; else { const w = b.won ? my : un(b.w) || (g.S.length === 2 ? g.S.find(u => u !== my) : ''); if (w) g.rep[me.id] = { w, o: g.Q[0] === me.id && Array.isArray(b.o) ? [...new Set(b.o.slice(0, 4).map(un).filter(Boolean))] : undefined } } return ok()
    }
    if (b.a === 'me') { this.roomTell(r); return ok() }
    if (['set', 'go', 'stop', 'kick', 'pub'].includes(b.a) && r.host !== me.id) return no('Only the host can do that', 403);
    if (b.a === 'set') { if (r.C) return no('Wait for this one to end'); const was = JSON.stringify(r.set); r.set = this.roomSet(r.set, b.set && typeof b.set === 'object' ? b.set : null); if (JSON.stringify(r.set) !== was) r.rdy = {}; this.roomTell(r) }
    if (b.a === 'pub') { r.pub = b.on ? 1 : 0; this.roomTell(r) }
    if (b.a === 'go') { if (r.C) return no('They are still fighting'); const e = this.roomGo(r); if (e) return no(e) }
    if (b.a === 'stop') { if (r.C) this.roomEnd(r, 1) }
    if (b.a === 'kick') { const o = this.one('SELECT id FROM users WHERE pid=?', String(b.pid || '')); if (o && o.id !== me.id && r.m.includes(o.id)) { r.kick[o.id] = 1; this.roomOut(r, o.id, 'kick') } }
    return ok()
  }

  // ---------- parties live in memory. Everybody in one hears about every change
  ptOf(id) { return this.parties.get(this.inParty.get(id)) || null }
  ptTell(y, why) {
    if (!y) return; const m = y.m.map(id => { const u = this.one('SELECT * FROM users WHERE id=?', id); if (!u) return null; let o = {}; try { o = JSON.parse(u.pf || '{}') || {} } catch (e) { } return { ...this.card(u), o: o.o || 0, idl: o.idl || '', hm: o.hm || '' } }).filter(Boolean), lead = this.one('SELECT pid FROM users WHERE id=?', y.m[0]);
    const s = JSON.stringify([m, lead]); for (const id of y.m) this.push(id, { k: 'pty', p: { id: y.id, lead: lead ? lead.pid : '', m, rq: this.ptAsk(y) }, x: why || undefined }); y.last = s
  }
  static READY = 30000;
  ptAsk(y) { const q = y.rq; return q ? { id: q.id, g: q.g, map: q.map, ms: Math.max(0, q.end - now()), ok: y.m.filter(i => q.ok.has(i)).map(i => (this.one('SELECT pid FROM users WHERE id=?', i) || {}).pid) } : null }
  // anything that changes who is in the party calls the pick off, because the teams are different now
  ptDrop(y) { if (y.rq) { clearTimeout(y.rq.tm); y.rq = null } }
  ptOut(y, id, why) {
    const i = y.m.indexOf(id); if (i < 0) return; this.ptDrop(y); y.m.splice(i, 1); delete y.gone[id]; this.inParty.delete(id); this.push(id, { k: 'pty', p: null, w: why || '' });
    if (y.m.length < 2 && !y.inv.size || !y.m.length) { for (const q of y.m) { this.inParty.delete(q); this.push(q, { k: 'pty', p: null }) } this.parties.delete(y.id) } else this.ptTell(y)
  }
  party(me, b, act) {
    if (!this.limit(act === 'ready' ? 'gr' + me.id : 'g' + me.id, act === 'ready' ? 300 : 80, 6e5)) return J({ e: 'Slow down a little' }, 429); let y = this.ptOf(me.id); const who = v => /^[A-Z0-9]{8}$/.test(v || '') ? this.one('SELECT * FROM users WHERE pid=?', v) : null;
    if (act === 'invite') {
      const o = who(b.pid); if (!o || o.id === me.id) return J({ e: 'Nobody has that player ID' }, 404); if (!this.one('SELECT 1 x FROM fr WHERE a=? AND b=? AND st=1', me.id, o.id)) return J({ e: 'You can only invite friends' }, 400);
      if (!this.live.has(o.id)) return J({ e: o.name + ' is not online right now' }, 400); if (y && y.m.includes(o.id)) return J({ e: o.name + ' is already in your party' }, 400); if (y && y.m.length >= 4) return J({ e: 'Your party is full' }, 400); if (!this.limit('i' + me.id + o.id, 8, 6e4)) return J({ e: 'Give them a second' }, 429);
      if (!y) { y = { id: rnd(8), m: [me.id], inv: new Map(), gone: {}, last: '' }; this.parties.set(y.id, y); this.inParty.set(me.id, y.id) }
      y.inv.set(o.id, now()); this.push(o.id, { k: 'pinv', c: this.card(me), id: y.id, n: y.m.length }); this.ptTell(y); return J({ ok: 1 })
    }
    if (act === 'join') {
      const z = typeof b.id === 'string' ? this.parties.get(b.id) : null; if (!z || !z.inv.has(me.id) || now() - z.inv.get(me.id) > 18e4) return J({ e: 'That party is gone. Ask for a new invite' }, 404); if (z.m.includes(me.id)) return J({ ok: 1 }); if (z.m.length >= 4) return J({ e: 'That party is full' }, 400);
      if (!this.live.has(me.id)) return J({ e: 'Still connecting. Try again in a second' }, 400); z.inv.delete(me.id); if (y) this.ptOut(y, me.id); this.ptDrop(z); z.m.push(me.id); this.inParty.set(me.id, z.id); this.ptTell(z); return J({ ok: 1 })
    }
    if (!y) { this.push(me.id, { k: 'pty', p: null }); return J({ e: 'You are not in a party' }, 400) }
    if (act === 'leave') { this.ptOut(y, me.id); return J({ ok: 1 }) }
    // ready, or not yet. The leader is ready the moment they pick
    if (act === 'ready') { const q = y.rq; if (!q || b.id !== q.id) return J({ e: 'That one is over', gone: 1 }, 400); if (me.id !== y.m[0]) { if (b.r === 0) q.ok.delete(me.id); else q.ok.add(me.id) } if (y.m.every(i => q.ok.has(i))) return this.ptRun(y); this.ptTell(y); return J({ ok: 1 }) }
    if (y.m[0] !== me.id) return J({ e: 'Only the party leader can do that' }, 403);
    if (act === 'stop') { this.ptDrop(y); this.ptTell(y); return J({ ok: 1 }) }
    if (act === 'kick') { const o = who(b.pid); if (!o || o.id === me.id || !y.m.includes(o.id)) return J({ e: 'They are not in your party' }, 400); y.inv.delete(o.id); this.ptOut(y, o.id, 'kick'); return J({ ok: 1 }) }
    const g = b.g, n = y.m.length; if (!['duel', 'team', 'four', 'rank2'].includes(g) || (g === 'four' ? n < 3 : n !== 2)) return J({ e: g === 'four' ? 'You need at least 3 homies for that' : 'That one is for 2 homies' }, 400);
    const bad = this.ptBad(y, g); if (bad) return J({ e: bad }, 400); this.ptDrop(y);
    const q = y.rq = { id: rnd(6), g, map: Number.isInteger(b.map) && b.map >= 0 && b.map < 40 ? b.map : -1, s: (Array.isArray(b.s) ? b.s : []).slice(0, 4).map(v => typeof v === 'string' ? v : ''), end: now() + Hub.READY, ok: new Set([me.id]) };
    q.tm = setTimeout(() => { if (y.rq === q && this.parties.get(y.id) === y) this.ptRun(y) }, Hub.READY); this.ptTell(y); return J({ ok: 1, rq: 1 })
  }
  // can everybody play this right now?
  ptBad(y, g) {
    for (const id of y.m) { const u = this.one('SELECT id,name,ban,rlk FROM users WHERE id=?', id), v = u && this.live.get(u.id); if (!v) return (u ? u.name : 'Somebody') + ' lost connection'; if (v.st === 'fight') return u.name + ' is still fighting'; if (g === 'rank2' && (u.ban > now() || u.rlk > now() || this.adm(this.one('SELECT * FROM users WHERE id=?', id)))) return u.name + ' can not play ranked right now' } return ''
  }
  // go: everybody's phone starts at the same time. Seats 0 and 3 are one team, 1 and 2 the other, and the leader always sits in 0
  ptRun(y) {
    const q = y.rq; if (!q) return J({ ok: 1 }); this.ptDrop(y); const bad = this.ptBad(y, q.g); if (bad) { this.ptTell(y, bad); return J({ ok: 1, e: bad }) }
    // 2v2 ranked: the leader's phone looks for a match for both of them
    if (q.g === 'rank2') { this.ptTell(y); this.push(y.m[0], { k: 'prk' }); return J({ ok: 1 }) }
    const g = q.g, n = y.m.length, L = y.m.map(id => this.one('SELECT id,pid,name FROM users WHERE id=?', id)); let s = q.s.map(v => L.some(u => u.pid === v) ? v : ''); const seen = new Set(s.filter(Boolean)); if (g !== 'four') s = L.map(u => u.pid); else if (s.length !== 4 || s[0] !== L[0].pid || seen.size !== n || s.filter(Boolean).length !== n) { s = [L[0].pid, L[1].pid, L[2].pid, L[3] ? L[3].pid : ''] }
    const code = mkCode(), gid = rnd(8); this.open(gid, L.map(u => u.id), L.map(u => g === 'team' ? 0 : g === 'duel' ? L.indexOf(u) : [0, 3].includes(s.indexOf(u.pid)) ? 0 : 1)); this.ptTell(y); for (const u of L) this.push(u.id, { k: 'pgo', g, code, s, map: q.map, gm: gid }); return J({ ok: 1 })
  }

  // ---------- about how long a match takes: the middle of what people really waited lately. Under 3 waits it says nothing
  eta(g) {
    const c = this.etaC[g], t = now(); if (c && t - c.t < 15000) return c.v; const L = this.sql.exec('SELECT w FROM waits WHERE g=? AND t>? ORDER BY t DESC LIMIT 30', g, t - 3 * DAY).toArray().map(q => q.w).sort((a, b) => a - b);
    const v = L.length < 3 ? 0 : Math.max(5, L[Math.floor(L.length * .6)]); this.etaC[g] = { t, v }; return v
  }
  waited(g, ms) { const s = Math.round(ms / 1000); if (s < 0 || s > 3600) return; this.sql.exec('INSERT INTO waits(g,t,w) VALUES(?,?,?)', g, now(), s); if (Math.random() < .05) this.sql.exec('DELETE FROM waits WHERE t<?', now() - 7 * DAY); delete this.etaC[g] }
  lines() { const o = {}; for (const g of ['ranked', 'rank2', 'quick', 'team']) o[g] = [this.count(g), this.eta(g)]; o.on = this.live.size; return o }

  // ---------- friend codes and connecting two phones (same messages the game already speaks)
  signal(ws, u) {
    const id = u.searchParams.get('id') || '', tok = u.searchParams.get('token') || ''; const send = (w, o) => { try { w.send(JSON.stringify(o)) } catch (e) { } };
    if (!/^homieverse-v1-[A-Za-z0-9]{5,20}$/.test(id)) { ws.close(1008, 'bad id'); return }
    const old = this.peers.get(id); if (old && old.tok !== tok) { send(ws, { type: 'ID-TAKEN' }); ws.close(1000, 'taken'); return } if (old) try { old.ws.close(1000, 'moved') } catch (e) { }
    const me = { ws, tok, n: 0, t: now() }; this.peers.set(id, me); send(ws, { type: 'OPEN' });
    ws.addEventListener('message', e => {
      if (typeof e.data !== 'string' || e.data.length > 30000) return; let m; try { m = JSON.parse(e.data) } catch (x) { return } if (!m || m.type === 'HEARTBEAT') return;
      if (now() - me.t > 6e4) { me.t = now(); me.n = 0 } if (++me.n > 400) return ws.close(1008, 'slow down');
      if (!['OFFER', 'ANSWER', 'CANDIDATE', 'LEAVE'].includes(m.type)) return; const pl = sigFix(m.type, m.payload); if (pl === null) return; const to = this.peers.get(m.dst);
      if (to) send(to.ws, { type: m.type, src: id, dst: m.dst, payload: pl }); else if (m.type === 'OFFER') send(ws, { type: 'EXPIRE', src: m.dst, dst: id })
    });
    const bye = () => { if (this.peers.get(id) === me) this.peers.delete(id) }; ws.addEventListener('close', bye); ws.addEventListener('error', bye);
  }

  // ---------- the second road: two phones that can not reach each other (or just lost each other) talk through here. The key is random and only those two know it.
  // Nothing is kept and nothing is read, every message goes straight to the other one
  relay(ws, u) {
    const k = u.searchParams.get('k') || '', s = u.searchParams.get('s') === '1' ? 1 : 0; if (!/^[A-Z0-9]{20,40}$/.test(k) || this.roads.size > 3000) return ws.close(1008, 'no');
    const r = this.roads.get(k) || [null, null], put = (w, d) => { try { w.send(d) } catch (e) { } }, old = r[s]; r[s] = ws; this.roads.set(k, r); if (old) try { old.close(1000, 'moved') } catch (e) { } let n = 0, t = now();
    if (r[0] && r[1]) { put(r[0], '+'); put(r[1], '+') }
    ws.addEventListener('message', e => { if (r[s] !== ws || typeof e.data !== 'string' || e.data.length > 30000) return; const z = now(); if (z - t > 1e4) { t = z; n = 0 } if (++n > 1800) return ws.close(1008, 'slow down'); const o = r[1 - s]; if (o) put(o, e.data.includes('a=candidate:') ? roadFix(e.data) : e.data) });
    const bye = () => { if (r[s] !== ws) return; r[s] = null; if (r[1 - s]) put(r[1 - s], '-'); else if (this.roads.get(k) === r) this.roads.delete(k) }; ws.addEventListener('close', bye); ws.addEventListener('error', bye)
  }

  static seal = pushSeal;
  // ---------- finding somebody to fight
  async join(ws, u, req) {
    const g = u.searchParams.get('g'), send = o => { try { ws.send(JSON.stringify(o)) } catch (e) { } }; if (!['ranked', 'rank2', 'quick', 'team'].includes(g)) return ws.close(1008, 'no');
    const rk = g === 'ranked' || g === 'rank2', tok = u.searchParams.get('t'), me = tok ? await this.user(tok) : null; if (rk && !me) { send({ e: 'Log in to play ranked' }); return ws.close(1000, 'login') }
    if (soonOn() && !this.adm(me)) { send({ e: 'A new season is on the way' }); return ws.close(1000, 'login') }
    if (me && me.ban > now()) { send({ e: 'Your account is locked' }); return ws.close(1000, 'locked') } if (rk && this.adm(me)) { send({ e: 'The admin account can not play ranked' }); return ws.close(1000, 'login') } if (rk && me.rlk > now()) { send({ e: 'Ranked is locked because the date on your phone was changed' }); return ws.close(1000, 'locked') }
    if (rk && !this.rkOk(me)) { send({ e: 'Ranked opens at level 10' }); return ws.close(1000, 'login') }
    // 2v2 ranked: the party leader looks for a match for both of them
    let two = null; if (g === 'rank2') { const y = this.ptOf(me.id); const no = !y || y.m.length !== 2 ? '2v2 ranked needs a party of 2' : y.m[0] !== me.id ? 'Only the party leader can start it' : ''; const o = no ? null : this.one('SELECT * FROM users WHERE id=?', y.m[1]), bad = no || (!o || !this.live.has(o.id) ? 'Your partner lost connection' : o.ban > now() || o.rlk > now() || this.adm(o) ? o.name + ' can not play ranked right now' : (this.live.get(o.id) || {}).st === 'fight' ? o.name + ' is still fighting' : ''); if (bad || !this.rkOk(o)) { send({ e: bad || o.name + ' is not level 10 yet' }); return ws.close(1000, 'party') } two = [me, o] }
    const num = v => v === '' || v == null || !isFinite(+v) ? null : +v, key = me ? me.id : rnd(8), prev = this.queue.get(key); if (prev) { this.queue.delete(key); try { prev.ws.close(1000, 'moved') } catch (e) { } }
    const q = { pg: Math.min(2000, Math.max(0, +u.searchParams.get('pg') || 150)), ws, send, g, key, me, two, v: u.searchParams.get('v') || '', r: two ? Math.round((two[0].r + two[1].r) / 2) : me ? me.r : 1000, lv: Math.min(200, Math.max(1, +u.searchParams.get('lv') || 1)), lat: num(req.headers.get('x-hv-lat')), lon: num(req.headers.get('x-hv-lon')), reg: req.headers.get('x-hv-reg') || '', t: now(), last: '' };
    this.queue.set(key, q); const say = () => send({ s: 'wait', n: this.count(g), eta: this.eta(g), on: this.live.size }); say(); q.say = say; q.said = now(); const bye = () => { if (this.queue.get(key) === q) { this.queue.delete(key); if (now() - q.t > 25000) this.waited(g, now() - q.t); if (two) this.push(two[1].id, { k: 'pq', on: 0 }) } }; if (two) this.push(two[1].id, { k: 'pq', on: 1 }); ws.addEventListener('close', bye); ws.addEventListener('error', bye); ws.addEventListener('message', () => { });
    if (!this.tick) this.tick = setInterval(() => this.pair(), 1000); this.pair();
  }
  // the saved game decides, and only as many levels as that many matches can give
  rkOk(u) { const s = u.save && this.read(u.save); let c; try { c = JSON.parse(u.chk || 'null') } catch (e) { } return !!s && lvlOf(Math.min(s.x, (c ? Math.min(s.m, c.m) : 0) * 400)) >= 10 }
  count(g) { let n = 0; for (const q of this.queue.values()) if (q.g === g) n++; return n }
  km(a, b) { if (a.lat == null || b.lat == null) return a.reg && a.reg === b.reg ? 1500 : 6000; const R = Math.PI / 180, x = Math.sin((b.lat - a.lat) * R / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin((b.lon - a.lon) * R / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(x))) }
  // lower is better: close in skill, close in level, close on the map. Ranked cares about skill the most
  gap(a, b) { return Math.abs(a.r - b.r) * (/^rank/.test(a.g) ? 1 : .5) + Math.abs(a.lv - b.lv) * (/^rank/.test(a.g) ? 2 : 8) + this.km(a, b) / 18 }
  pair() {
    const t = now(), pt = q => { const y = this.ptOf(q.key); return !q.two || !!y && y.m.length === 2 && y.m[0] === q.key && y.m[1] === q.two[1].id && this.live.has(q.two[1].id) };
    for (const q of [...this.queue.values()]) if (!pt(q)) { this.queue.delete(q.key); q.send({ e: 'Your party changed, so the search stopped' }); this.push(q.two[1].id, { k: 'pq', on: 0 }); try { q.ws.close(1000, 'party') } catch (e) { } }
    const L = [...this.queue.values()].sort((a, b) => a.t - b.t), used = new Set();
    for (const a of L) {
      if (used.has(a)) continue; let best = null, bs = 1e9; for (const b of L) { if (b === a || used.has(b) || b.g !== a.g || b.v !== a.v || a.last === b.key || this.sameDv(a.key, b.key)) continue; const s = this.gap(a, b); if (s < bs) { bs = s; best = b } }
      // the longer you wait, the wider it looks
      if (best && bs <= 110 + Math.max(t - a.t, t - best.t) / 1000 * 22) { used.add(a); used.add(best); this.start(a, best) }
    }
    for (const q of this.queue.values()) if (t - q.said > 4000) { q.said = t; q.say() }
    if (!this.queue.size) { clearInterval(this.tick); this.tick = null }
    for (const [k, m] of this.matches) if (m.u) { if (m.close && t > m.close) this.settleU(k, m); if (t - m.t > 9e5 && (!m.last || t - m.last > 9e5)) this.matches.delete(k) } else if (t - m.t > 9e5 || m.close && t > m.close) { this.settle(k, m); this.matches.delete(k) }
    if (!this.tick && [...this.matches.values()].some(m => !m.u || m.close)) this.tick = setInterval(() => this.pair(), 1000);
  }
  // four phones: seats 0 and 3 are one team, 1 and 2 the other
  start2(a, b) {
    const mid = rnd(8), code = mkCode(), S = [a.two[0], b.two[0], b.two[1], a.two[1]].map(u => this.one('SELECT * FROM users WHERE id=?', u.id)); for (const q of [a, b]) { this.waited(q.g, now() - q.t); this.queue.delete(q.key) } if (S.some(u => !u)) return;
    this.matches.set(mid, { A: [S[0].id, S[3].id], B: [S[1].id, S[2].id], t: now(), rep: {} }); const nm = S.map(u => ({ pid: u.pid, name: u.name, rp: u.rp || 0 }));
    for (const q of [a, b]) q.send({ s: 'go2' }); for (const u of S) this.push(u.id, { k: 'pgo', g: 'four', code, s: S.map(u => u.pid), nm, rk: mid, map: -1 }); setTimeout(() => { for (const q of [a, b]) try { q.ws.close(1000, 'matched') } catch (e) { } }, 1500)
  }
  start(a, b) {
    if (b.pg + 40 < a.pg) [a, b] = [b, a]; if (a.two) return this.start2(a, b);
    const mid = rnd(8), code = mkCode(), P = q => ({ name: q.me ? q.me.name : '', r: q.me ? q.me.r : 0, rp: q.me ? q.me.rp || 0 : 0, lv: q.lv });
    for (const q of [a, b]) this.waited(q.g, now() - q.t); this.queue.delete(a.key); this.queue.delete(b.key); if (a.g === 'ranked') this.matches.set(mid, { a: a.me.id, b: b.me.id, t: now(), rep: {} }); else if (a.me || b.me) this.open(mid, [a.me ? a.me.id : null, b.me ? b.me.id : null], a.g === 'team' ? [0, 0] : [0, 1]);
    a.send({ s: 'go', role: 'h', code, mid, g: a.g, o: P(b) }); b.send({ s: 'go', role: 'g', code, mid, g: a.g, o: P(a) }); setTimeout(() => { for (const q of [a, b]) try { q.ws.close(1000, 'matched') } catch (e) { } }, 1500);
  }

  // ---------- ranked. Both phones report who won; it only counts when they agree
  // the same two people only pay each other so many times a day
  samePay(a, b) { const k = [a || 'guest', b || 'guest'].sort().join('|'), t = now(); if (this.same.size > 4000) for (const [i, v] of this.same) if (v.t < t) this.same.delete(i); const v = this.same.get(k); if (!v || v.t < t) { this.same.set(k, { n: 1, t: t + DAY }); return true } return ++v.n <= GSAME }
  payR(mid, m, d) {
    const L = m.A ? [...m.A, ...m.B] : [m.a, m.b]; if ((m.end || now()) - m.t < GMIN || !this.samePay(m.A ? m.A[0] : m.a, m.A ? m.B[0] : m.b)) return;
    for (const id of L) { const r = m.rep[id], won = d[id] > 0; if (won || r && !r.left) this.giveGem(id, (won ? 'win:' : 'loss:') + mid, GPAY.ranked[won ? 0 : 1]) }
  }
  // offline ways to earn. The server can not see an offline fight, so both are small: a bag has gems about 1 time in 25 and only the first 30 a day count,
  // and the three daily challenges pay once a day
  bagGems(me) { let n = 0; if (this.limit('bag' + me.id, 30, DAY) && Math.random() < .04) { n = 15; this.giveGem(me.id, 'bag:' + rnd(6), n) } return J({ ok: 1, n, me: this.pub(me) }) }
  // days go by the clock where the player is. z is how far that is from UTC, in minutes
  gday(b) { const z = Math.max(-840, Math.min(840, Number.isFinite(b.z) ? Math.round(b.z) : -420)); return { z, d: Math.floor((now() + z * 6e4) / DAY) } }
  gcount(id, k) { return this.one('SELECT COUNT(*) n FROM gems WHERE u=? AND k LIKE ?', id, k + '%').n }
  towerGems(me, b) {
    const { d } = this.gday(b), n = this.gcount(me.id, 'tow:' + d + ':'), last = this.one("SELECT COALESCE(MAX(t),0) t FROM gems WHERE u=? AND k LIKE 'tow:%'", me.id).t; if (now() - last < 12e4) return J({ ok: 1, n: 0, wait: 1, k: n });
    const p = SOLO.boss[n] || 0; if (p) this.giveGem(me.id, 'tow:' + d + ':' + n, p); return J({ ok: 1, n: p, k: p ? n + 1 : n, me: this.pub(me) })
  }
  dayGems(me, b) { const { d } = this.gday(b), g = this.gem(me.id); for (let i = 0; i < 3; i++) this.giveGem(me.id, 'day:' + d + ':' + i, SOLO.day); return J({ ok: 1, n: this.gem(me.id) - g, me: this.pub(me) }) }
  // how many days this week (Monday to Sunday) somebody earned gems by playing
  weekDays(id, z, d) { const w = Math.floor((d + 3) / 7), t0 = (w * 7 - 3) * DAY - z * 6e4; return { w, n: this.one("SELECT COUNT(DISTINCT CAST((t+?)/86400000 AS INTEGER)) n FROM gems WHERE u=? AND t>=? AND n>0 AND (k LIKE 'day:%' OR k LIKE 'tow:%' OR k LIKE 'cpu:%' OR k LIKE 'win:%' OR k LIKE 'loss:%')", z * 6e4, id, t0).n } }
  // one call for all of it: the game says what got done, the server pays what has not been paid yet and says how far along everything is
  goals(me, b) {
    if (this.adm(me)) return J({ ok: 1, adm: 1, me: this.pub(me) }); if (!this.limit('gl' + me.id, 60, 6e5)) return J({ e: 'Slow down' }, 429); const { z, d } = this.gday(b), g0 = this.gem(me.id), P = {}, put = (k, id, n) => { if (this.one('SELECT 1 y FROM gems WHERE u=? AND k=?', me.id, id)) return; this.giveGem(me.id, id, n); P[k] = (P[k] || 0) + n };
    for (let i = 0; i < Math.min(3, b.d | 0); i++) put('day', 'day:' + d + ':' + i, SOLO.day);
    { let c = this.gcount(me.id, 'cpu:' + d + ':'); for (let i = 0; i < Math.min(SOLO.cpus, b.c | 0) && c < SOLO.cpus; i++) put('cpu', 'cpu:' + d + ':' + c++, SOLO.cpu) }
    for (const i of (Array.isArray(b.s) ? b.s : []).slice(0, 12)) if (typeof i === 'string' && Object.hasOwn(SOLO.st, i)) put('st', 'st:' + i, SOLO.st[i]);
    if (b.l >= 30) { const s = me.save && this.read(me.save); let c; try { c = JSON.parse(me.chk || 'null') } catch (e) { } if (s) { const n = Math.min(b.l | 0, lvReal(s.x, c ? Math.min(s.m, c.m) : 0)); for (const l in LVG) if (+l <= n) put('lv', 'lvl:' + l, LVG[l]) } }
    const W = this.weekDays(me.id, z, d); if (W.n >= SOLO.days) put('week', 'wk:' + W.w, SOLO.week);
    return J({ ok: 1, n: this.gem(me.id) - g0, P, day: this.gcount(me.id, 'day:' + d + ':'), cpu: this.gcount(me.id, 'cpu:' + d + ':'), tow: this.gcount(me.id, 'tow:' + d + ':'), wk: W.n, st: this.sql.exec("SELECT k FROM gems WHERE u=? AND k LIKE 'st:%'", me.id).toArray().map(q => q.k.slice(3)), me: this.pub(me) })
  }
  // ---------- regular online matches: no points, only gems. `T` is who is on which side (0 and 1), a pair against CPUs is all on one side. Each rematch is a new round
  open(mid, L, T) { this.matches.set(mid, { u: 1, L, T, t: now(), r: 1, rep: {} }) }
  resultU(me, b, mid, m) {
    const r = Math.min(500, Math.max(1, b.r | 0 || 1)); if (r < m.r || r === m.r && m.paid) return J({ ok: 1, u: 1, me: this.pub(me) }); if (r > m.r) { if (!m.paid) this.settleU(mid, m); Object.assign(m, { r, rep: {}, t: m.last || m.t, end: 0, close: 0, paid: 0 }) }
    if (!m.rep[me.id]) m.rep[me.id] = { w: b.w ? 1 : 0, left: b.left ? 1 : 0 }; if (!m.end) m.end = now();
    if (m.L.every(i => !i || m.rep[i])) { this.settleU(mid, m); return J({ ok: 1, u: 1, n: (m.got || {})[me.id] || 0, me: this.pub(me) }) }
    if (!m.close) m.close = now() + 12000; if (!this.tick) this.tick = setInterval(() => this.pair(), 1000); return J({ ok: 1, u: 1, wait: 1, me: this.pub(me) })
  }
  settleU(mid, m) {
    if (m.paid) return; m.paid = 1; m.close = 0; m.got = {}; const long = (m.end || now()) - m.t >= GMIN; m.last = now(); const R = m.L.map((id, i) => ({ id, T: m.T[i], r: id && m.rep[id] })).filter(q => q.r && !q.r.left); if (!R.length || !long) return;
    const S = [0, 1].map(t => R.filter(q => q.T === t)), side = S.map(q => q.length ? q.filter(z => z.r.w).length * 2 >= q.length ? 1 : 0 : -1), odd = side[0] >= 0 && side[0] === side[1]; if (!this.samePay(m.L[0], m.L[1])) return;
    for (const q of R) { const won = !odd && side[q.T]; m.got[q.id] = GPAY.online[won ? 0 : 1]; this.giveGem(q.id, (won ? 'win:' : 'loss:') + mid + ':' + m.r, m.got[q.id]) }
    for (const q of R) this.push(q.id, { k: 'gems', m: mid, r: m.r, n: m.got[q.id], gm: this.gem(q.id) })
  }
  result(me, b) {
    const m = this.matches.get(b.m); if (m && m.u && m.L.includes(me.id)) return this.resultU(me, b, b.m, m); if (m && m.u) return J({ e: 'No such match', gone: 1 }, 404); if (m && m.A && [...m.A, ...m.B].includes(me.id)) return this.result2(me, b, m); if (!m || m.A || (me.id !== m.a && me.id !== m.b)) return J({ e: 'No such match', gone: 1 }, 404); if (now() - m.t < 12000 && !b.left) return J({ e: 'Too fast' }, 400);
    m.end = m.end || now(); m.rep[me.id] = { w: b.w ? 1 : 0, left: b.left ? 1 : 0 }; const o = me.id === m.a ? m.b : m.a;
    if (m.rep[o]) { const d = this.settle(b.m, m); this.matches.delete(b.m); return J({ ok: 1, ...this.after(me.id, d) }) }
    m.close = now() + 12000; if (!this.tick) this.tick = setInterval(() => this.pair(), 1000); return J({ ok: 1, wait: 1, me: this.pub(me) });
  }
  result2(me, b, m) {
    if (now() - m.t < 12000 && !b.left && !b.off) return J({ e: 'Too fast' }, 400); if (b.off) { if (!Object.keys(m.rep).length) this.matches.delete(b.m); return J({ ok: 1, void: 1, me: this.pub(me) }) }
    m.end = m.end || now(); if (!m.rep[me.id]) m.rep[me.id] = { w: b.w ? 1 : 0, left: b.left ? 1 : 0 }; const all = [...m.A, ...m.B]; if (all.every(i => m.rep[i])) { const d = this.settle(b.m, m); this.matches.delete(b.m); return J({ ok: 1, ...this.after(me.id, d) }) }
    if (Object.values(m.rep).some(r => !r.left) && !m.close) m.close = now() + 12000; if (!this.tick) this.tick = setInterval(() => this.pair(), 1000); return J({ ok: 1, wait: 1, me: this.pub(me) })
  }
  after(id, d) { return { me: this.pub(this.one('SELECT * FROM users WHERE id=?', id)), d: d ? d[id] : 0, void: d ? 0 : 1 } }
  // win: 30 points, more on a streak or against somebody ranked higher. You never fall out of a rank you reached
  static win(rp, ws, orp) { return 30 + Math.min(5, ws) * 5 + Math.min(20, Math.max(0, Math.floor((orp - rp) / 100) * 4)) }
  static loss(rp) { const d = rp < 300 ? 0 : rp < 900 ? 12 : rp < 1500 ? 18 : 24; return Math.min(d, rp - Math.floor(Math.min(rp, 1800) / 300) * 300) }
  settle(mid, m) {
    if (m.done) return null; m.done = 1; if (m.A) return this.settle2(mid, m); const A = m.rep[m.a], B = m.rep[m.b]; if (!A && !B) return null; let win;
    if (A && B) { if (A.w === B.w) { this.sql.exec('UPDATE users SET flags=flags+1 WHERE id IN(?,?)', m.a, m.b); return null } win = A.w ? m.a : m.b }
    else { const r = A || B, who = A ? m.a : m.b; win = r.w ? who : who === m.a ? m.b : m.a } // the other phone vanished
    const lose = win === m.a ? m.b : m.a, d = this.score(mid, win, lose, null, null); if (!d) return null; this.payR(mid, m, d);
    for (const id of [win, lose]) this.push(id, { k: 'rank', m: mid, ...this.after(id, d) }); return d;
  }
  // most phones decide. A tie means somebody is not telling the truth, so nothing counts. Whoever quit early takes the loss alone
  settle2(mid, m) {
    let a = 0, b = 0; for (const [T, s] of [[m.A, 1], [m.B, 0]]) for (const i of T) { const r = m.rep[i]; if (r && !r.left) (r.w ? s : 1 - s) ? a++ : b++ }
    const all = [...m.A, ...m.B]; if (!a && !b) { const q = all.filter(i => m.rep[i] && m.rep[i].left); if (!q.length) return null; const A = m.A.filter(i => q.includes(i)).length; if (A === q.length - A) return null; A > q.length - A ? b++ : a++ }
    if (a === b) { for (const i of all) this.sql.exec('UPDATE users SET flags=flags+1 WHERE id=?', i); return null }
    const W = a > b ? m.A : m.B, L = a > b ? m.B : m.A, U = i => this.one('SELECT * FROM users WHERE id=?', i), avg = (T, k, z) => { const q = T.map(U).filter(Boolean); return q.length ? Math.round(q.reduce((s, u) => s + (u[k] || z), 0) / q.length) : z }, wr = [avg(W, 'r', 1000), avg(W, 'rp', 0)], lr = [avg(L, 'r', 1000), avg(L, 'rp', 0)], d = {};
    for (const i of all) { const quit = m.rep[i] && m.rep[i].left, won = W.includes(i) && !quit; Object.assign(d, won ? this.score(mid, i, null, null, W.includes(i) ? lr : wr) : this.score(mid, null, i, W.includes(i) ? lr : wr, null)) }
    this.payR(mid, m, d); for (const id of all) this.push(id, { k: 'rank', m: mid, ...this.after(id, d) }); return d
  }
  // moves the points for one winner and one loser. In 2v2 the other side is the average of that team
  score(mid, win, lose, wa, la) {
    const g = i => i && this.one('SELECT * FROM users WHERE id=?', i), w = win ? g(win) : { r: wa[0], rp: wa[1], w: 9, l: 9, ws: 0 }, l = lose ? g(lose) : { r: la[0], rp: la[1], w: 9, l: 9 }; if (!w || !l) return null;
    const ex = 1 / (1 + 10 ** ((l.r - w.r) / 400)), K = u => u.w + u.l < 8 ? 56 : u.r > 1700 ? 22 : 32, up = Math.max(4, Math.round(K(w) * (1 - ex))), dn = Math.min(l.r - 100, Math.max(3, Math.round(K(l) * (1 - ex))));
    const d = {};
    if (win) {
      const gain = Hub.win(w.rp || 0, w.ws || 0, l.rp || 0), rp = (w.rp || 0) + gain; this.sql.exec('UPDATE users SET r=r+?,peak=MAX(peak,r+?),w=w+1,rp=?,ws=COALESCE(ws,0)+1 WHERE id=?', up, up, rp, win); d[win] = gain;
      // a gem bonus the first time a rank is reached
      for (let i = 1; i <= Math.min(6, Math.floor(rp / 300)); i++) this.giveGem(win, 'rank:' + i, GRANK)
    }
    if (lose) { const drop = Hub.loss(l.rp || 0); this.sql.exec('UPDATE users SET r=r-?,l=l+1,rp=COALESCE(rp,0)-?,ws=0 WHERE id=?', dn, drop, lose); d[lose] = -drop }
    return d
  }
}
