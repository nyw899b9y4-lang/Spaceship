// Schach zu zweit – Züge, Bild und Ton laufen direkt zwischen zwei Geräten (WebRTC).
// Der öffentliche PeerJS-Vermittler bringt die Geräte nur zusammen.
import { Chess } from './vendor/chess-1.4.0.js';
import { Head, STYLES, load as loadHeads } from './kopf.js?v=24';
import { advise, judge } from './rat.js?v=30';
import { PIECE, SCENE, WORLDS } from './welten.js?v=32';
import { FRAGEN, stufe } from './fragen.js?v=33';
import { JOKES, LINES, TIPS, ART, ARRIVE } from './sprueche.js?v=32';

const $ = id => document.getElementById(id);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('schach:' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('schach:' + k, JSON.stringify(v)); } catch { /* privater Modus */ } },
};
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'abcdefghijkmnpqrstuvwxyz23456789'[b & 31]).join('');

// ---------- Figuren ----------
const BASE = '<path d="M11 39h23v-3.5c0-1.5-1.5-2.5-3-2.5H14c-1.5 0-3 1-3 2.5z"/>';
const SHAPE = {
  p: '<path d="M16 33c3-4 4-7 4-11h5c0 4 1 7 4 11z"/><rect x="16" y="20" width="13" height="3" rx="1.5"/><circle cx="22.5" cy="14" r="6"/>',
  r: '<path d="M15 33l1.5-15h12L30 33z"/><path d="M12 8h5v3h3.5V8h4v3H28V8h5v8.5c0 1-.8 1.5-2 1.5H14c-1.2 0-2-.5-2-1.5z"/>',
  n: '<path d="M13 33c0-7 7-9 7-14-2 1-4 3-6.5 3.5-2 .4-3.500-1.500-3-3.500.6-2.500 4-6 6-8.500.5-1.500 1-3 2-5l3 3c8 .5 12.500 8 11 24.500z"/><circle cx="19" cy="13.500" r=".9"/>',
  b: '<path d="M15 33c3-3 4-5 4-8h7c0 3 1 5 4 8z"/><path d="M22.500 8c5 4 7.500 7.500 7.500 10.500 0 3-2 4.500-4 4.500h-7c-2 0-4-1.500-4-4.500C15 15.500 17.500 12 22.500 8z"/><rect x="15" y="23" width="15" height="3" rx="1.500"/><circle cx="22.500" cy="6.500" r="2.300"/><path d="M25.500 13l-3 4.500"/>',
  q: '<path d="M15 33c0-4-2.500-12-5-18l6.500 6L17.500 11l5 9 5-9L28.500 21l6.500-6c-2.500 6-5 14-5 18z"/><circle cx="9.500" cy="13.500" r="2.200"/><circle cx="17.500" cy="9.500" r="2.200"/><circle cx="27.500" cy="9.500" r="2.200"/><circle cx="35.500" cy="13.500" r="2.200"/>',
  k: '<path d="M21 3.500h3v3h3v3h-3V14h-3V9.500h-3v-3h3z"/><path d="M22.500 23c-4-5-4-8 0-11 4 3 4 6 0 11z"/><path d="M15 33c-7-6-8-13-2-15 4-1.300 7.500 1 9.500 5 2-4 5.500-6.300 9.500-5 6 2 5 9-2 15z"/>',
};
let world = 'klassik';
const piece = (t, c) => PIECE[world]?.(t, c) || `<svg class="pc ${c}" viewBox="0 0 45 45" aria-hidden="true">${SHAPE[t]}${BASE}</svg>`;
const NAME = { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' };
const DE = { N: 'S', B: 'L', R: 'T', Q: 'D', K: 'K' };
const san = s => s.replace(/[NBRQK]/g, x => DE[x]);

// ---------- Partie ----------
// Zwei Plätze a und b. b hat Weiß, wenn flip gesetzt ist (Farbwechsel bei neuer Partie).
const fresh = () => ({ v: 0, n: 1, flip: false, m: [], end: null, ask: null });
let room = null, seat = 'a', S = fresh(), G = new Chess(), sel = null;
let me = { name: store.get('name') || '' }, you = null;
const other = s => (s === 'a' ? 'b' : 'a');
const colorOf = s => ((s === 'a') !== S.flip ? 'w' : 'b');
const mine = () => colorOf(seat);
const youName = () => you?.name || (room && store.get('you:' + room)) || 'Gegenüber';

function replay(m) {
  const g = new Chess();
  for (const u of m) g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  return g;
}
function valid(s) {
  try {
    if (!s || !Number.isInteger(s.v) || !Number.isInteger(s.n) || !Array.isArray(s.m) || s.m.length > 1200) return null;
    if (!s.m.every(u => /^[a-h][1-8][a-h][1-8][nbrq]?$/.test(u))) return null;
    const seatOk = x => x === 'a' || x === 'b';
    const end = s.end && ['resign', 'draw'].includes(s.end.why) ? { why: s.end.why, win: seatOk(s.end.win) ? s.end.win : null } : null;
    const ask = s.ask && seatOk(s.ask.by) && ['undo', 'draw', 'new'].includes(s.ask.kind) ? { by: s.ask.by, kind: s.ask.kind } : null;
    return { s: { v: s.v, n: s.n, flip: !!s.flip, m: [...s.m], end, ask }, g: replay(s.m) };
  } catch { return null; }
}
function change(patch) {
  const old = S;
  S = { ...S, ...patch, v: S.v + 1 };
  G = replay(S.m); sel = null; newPos(); comment(old);
  store.set('p:' + room, S);
  send({ t: 'state', s: S }); relaySend('stand', { t: 'state', s: S }, true);
  draw();
}
function receive(raw, quiet) {
  const r = valid(raw);
  if (!r) return;
  const a = JSON.stringify(r.s), b = JSON.stringify(S);
  if (r.s.v < S.v || (r.s.v === S.v && a < b)) return quiet ? undefined : send({ t: 'state', s: S });
  if (a === b) return;
  const old = S;
  S = r.s; G = r.g; sel = null; newPos(); comment(old);
  store.set('p:' + room, S);
  draw();
}
const over = () => !!S.end || G.isGameOver();
let seated = false; // erst nach dem Betreten spielbar
const canMove = () => seated && !over() && G.turn() === mine();

async function tryMove(from, to) {
  const opts = G.moves({ square: from, verbose: true }).filter(x => x.to === to);
  if (!opts.length) return false;
  let promo = '';
  if (opts[0].promotion) { promo = await pickPromo(); if (!promo || !canMove()) { sel = null; draw(); return true; } }
  change({ m: [...S.m, from + to + promo], ask: null });
  return true;
}
function pickPromo() {
  return new Promise(res => {
    const d = $('promo');
    $('promoRow').innerHTML = ['q', 'r', 'b', 'n'].map(t => `<button data-t="${t}" aria-label="${NAME[t]}" style="position:relative">${piece(t, mine())}</button>`).join('');
    let v = '';
    $('promoRow').onclick = e => { const b = e.target.closest('button'); if (b) { v = b.dataset.t; d.close(); } };
    d.onclose = () => res(v);
    d.showModal();
  });
}

// ---------- Zeichnen ----------
function newPos() { hint = null; if (tipOpen) { tipOpen = false; hush(); } turnAt = Date.now(); }
let turnAt = Date.now(), offered = -1;
let hint = null; // von Bruno gezeigter Zug, gilt nur für diese Stellung
const heads = { me: new Head(), you: new Head() };
$('board').innerHTML = Array.from({ length: 64 }, () => '<button type="button" class="sq"></button>').join('');
const cells = [...$('board').children];
cells.forEach((c, i) => c.style.setProperty('--d', `${-((i % 8) * .15 + (i >> 3) * .6)}s`)); // Welle von links nach rechts
const viewFlip = () => (room ? mine() === 'b' : false);
const nameAt = i => { const f = i % 8, r = i >> 3; return viewFlip() ? 'hgfedcba'[f] + (r + 1) : 'abcdefgh'[f] + (8 - r); };

function draw() {
  const fl = viewFlip(), last = S.m.at(-1), chk = G.inCheck();
  const targets = sel ? G.moves({ square: sel, verbose: true }).map(x => x.to) : [];
  $('files').innerHTML = [...(fl ? 'hgfedcba' : 'abcdefgh')].map(x => `<span>${x}</span>`).join('');
  $('ranks').innerHTML = [...(fl ? '12345678' : '87654321')].map(x => `<span>${x}</span>`).join('');
  cells.forEach((c, i) => {
    const q = nameAt(i), p = G.get(q);
    c.dataset.q = q; c.dataset.c = p ? p.color : '';
    c.className = 'sq' + (((i % 8) + (i >> 3)) % 2 ? ' d' : '')
      + (last && (last.slice(0, 2) === q || last.slice(2, 4) === q) ? ' last' : '')
      + (chk && p?.type === 'k' && p.color === G.turn() ? ' chk' : '')
      + (hint?.v === S.v && (hint.from === q || hint.to === q) ? ' rat' : '') + (sel === q ? ' sel' : '') + (targets.includes(q) ? ' to' + (p ? ' cap' : '') : '');
    const hd = p?.type === 'k' && seated ? heads[p.color === mine() ? 'me' : 'you'] : null;
    const key = p ? p.type + p.color + (hd?.on ? (hd === heads.me ? 'M' : 'Y') : '') : '';
    if (c.dataset.p !== key) { c.dataset.p = key; if (hd?.on) c.replaceChildren(hd.canvas); else c.innerHTML = p ? piece(p.type, p.color) : ''; }
    if (p?.type === 'k' && seated) { const st = STYLES[colors[colorOf('a') === p.color ? 'a' : 'b']]; if (hd) hd.style = st || null; c.style.setProperty('--farbe', st ? st.light : ''); c.dataset.farbe = st ? 1 : ''; } else c.dataset.farbe = '';
    c.setAttribute('aria-label', q + (p ? ` ${NAME[p.type]} ${p.color === 'w' ? 'weiß' : 'schwarz'}` : ''));
  });
  arrow();
  if (!seated) return;

  let t;
  if (S.end?.why === 'resign') t = S.end.win === seat ? `${youName()} gibt auf. Du gewinnst.` : `Du hast aufgegeben. ${youName()} gewinnt.`;
  else if (S.end) t = 'Remis vereinbart.';
  else if (G.isCheckmate()) t = G.turn() === mine() ? `Schachmatt. ${youName()} gewinnt.` : 'Schachmatt. Du gewinnst.';
  else if (G.isStalemate()) t = 'Patt. Die Partie endet remis.';
  else if (G.isGameOver()) t = 'Remis.';
  else t = (G.turn() === mine() ? 'Du bist am Zug' : `${youName()} ist am Zug`) + (chk ? ', Schach!' : '');
  $('turn').textContent = t.replaceAll('_', '_\u200b'); // lange Namen am Unterstrich umbrechen
  document.title = !over() && G.turn() === mine() ? '● Du bist am Zug' : 'Schach zu zweit';

  const h = G.history();
  $('moves').innerHTML = $('movesAll').innerHTML = h.map((x, i) => (i % 2 ? '' : `<i>${i / 2 + 1}.</i>`) + `<span>${san(x)}</span>`).join('');
  $('moves').scrollTop = $('movesAll').scrollTop = 1e6;
  $('taken').innerHTML = G.history({ verbose: true }).filter(x => x.captured)
    .map(x => piece(x.captured, x.color === 'w' ? 'b' : 'w')).join('');

  const iAsk = S.ask?.by === seat, askMe = S.ask && !iAsk;
  $('ask').hidden = !askMe;
  if (askMe) $('askTxt').textContent = youName() + { undo: ' möchte einen Zug zurücknehmen.', draw: ' bietet Remis an.', new: ' möchte neu beginnen.' }[S.ask.kind];
  const myMoves = S.m.length > (mine() === 'w' ? 0 : 1);
  $('undo').disabled = over() || !myMoves || !!S.ask;
  $('draw').disabled = $('resign').disabled = over() || !S.m.length || !!S.ask;
  $('again').disabled = !S.m.length || !!S.ask;
  $('undo').textContent = iAsk && S.ask.kind === 'undo' ? 'Anfrage läuft' : 'Zug zurück';
  $('draw').textContent = iAsk && S.ask.kind === 'draw' ? 'Remis angeboten' : 'Remis anbieten';
  $('again').textContent = iAsk && S.ask.kind === 'new' ? 'Anfrage läuft' : 'Neue Partie';
  drawNet();
}

// Pfeil für Brunos Vorschlag
$('board').insertAdjacentHTML('beforeend', '<svg id="pfeil" viewBox="0 0 80 80" aria-hidden="true"><defs><marker id="spitze" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0L10 5L0 10z"/></marker></defs><path id="strich" marker-end="url(#spitze)"/></svg>');
function arrow() {
  const on = hint && hint.v === S.v; $('pfeil').style.display = on ? '' : 'none'; if (!on) return;
  const at = q => { const i = cells.findIndex(c => c.dataset.q === q); return [(i % 8) * 10 + 5, (i >> 3) * 10 + 5]; }, [a, b] = at(hint.from), [c, d] = at(hint.to), n = Math.hypot(c - a, d - b), k = 3 / n;
  $('strich').setAttribute('d', `M${a + (c - a) * k} ${b + (d - b) * k}L${c - (c - a) / n * 2} ${d - (d - b) / n * 2}`);
}

// Tippen oder ziehen
let drag = null, skipClick = false;
const pick = q => { const p = G.get(q); return canMove() && p && p.color === mine(); };
$('board').addEventListener('pointerdown', e => {
  const c = e.target.closest('.sq'); skipClick = false;
  if (!c || e.button) return;
  if (pick(c.dataset.q)) { drag = { q: c.dataset.q, x: e.clientX, y: e.clientY, el: c, g: null }; }
});
addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.g) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
    sel = drag.q; draw();
    const g = drag.g = document.createElement('div'), p = G.get(drag.q);
    if (!p) { drag = null; return; }
    g.id = 'ghost'; g.innerHTML = piece(p.type, p.color);
    const hc = drag.el.querySelector('canvas');
    if (hc) { const k = document.createElement('canvas'); k.width = hc.width; k.height = hc.height; k.getContext('2d').drawImage(hc, 0, 0); k.style.width = '100%'; g.replaceChildren(k); }
    g.style.width = g.style.height = drag.el.clientWidth * 1.15 + 'px';
    drag.el.firstChild.style.opacity = .3; document.body.append(g);
  }
  drag.g.style.left = e.clientX + 'px'; drag.g.style.top = e.clientY + 'px';
});
const dropDrag = () => { const d = drag; drag = null; if (d?.g) { d.g.remove(); if (d.el.firstChild) d.el.firstChild.style.opacity = ''; } return d; };
addEventListener('pointerup', async e => {
  const d = dropDrag();
  if (!d?.g) return;
  skipClick = true; setTimeout(() => { skipClick = false; }, 50);
  const q = document.elementFromPoint(e.clientX, e.clientY)?.closest('.sq')?.dataset.q;
  if (!(q && canMove() && await tryMove(d.q, q))) { sel = null; draw(); }
});
addEventListener('pointercancel', dropDrag);
$('board').addEventListener('click', async e => {
  const c = e.target.closest('.sq');
  if (!c || skipClick) return;
  const q = c.dataset.q;
  if (sel && canMove() && sel !== q && await tryMove(sel, q)) return;
  sel = pick(q) && sel !== q ? q : null; draw();
});

// ---------- Rückfragen und Knöpfe ----------
function confirmBox(text, yes, no) {
  return new Promise(res => {
    const d = $('dlg'); if (d.open) d.close();
    $('dlgTxt').textContent = text; $('dlgYes').textContent = yes; $('dlgNo').textContent = no;
    let v = false;
    $('dlgYes').onclick = () => { v = true; d.close(); };
    $('dlgNo').onclick = () => d.close();
    d.onclose = () => { d.onclose = null; res(v); };
    d.showModal();
  });
}
$('menu').onclick = () => { $('name2').value = me.name; $('nice').textContent = `Kompliment für ${youName()}`; $('more').showModal(); };
$('name2').onchange = () => { const n = $('name2').value.trim(); if (!n) { $('name2').value = me.name; return; } me.name = $('name').value = n; store.set('name', n); status(); };
$('brunoB').onclick = () => { $('more').close(); $('brunoD').showModal(); };
$('brunoX').onclick = () => $('brunoD').close();
$('close').onclick = () => $('more').close();
for (const id of ['draw', 'resign', 'again', 'own']) $(id).addEventListener('click', () => $('more').close());
const newGame = () => ({ n: S.n + 1, flip: !S.flip, m: [], end: null, ask: null });
$('undo').onclick = () => change({ ask: { by: seat, kind: 'undo' } });
$('draw').onclick = () => change({ ask: { by: seat, kind: 'draw' } });
$('again').onclick = () => (over() ? change(newGame()) : change({ ask: { by: seat, kind: 'new' } }));
$('resign').onclick = async () => { if (await confirmBox('Partie aufgeben?', 'Aufgeben', 'Weiterspielen') && !over()) change({ end: { why: 'resign', win: other(seat) }, ask: null }); };
$('no').onclick = () => change({ ask: null });
$('yes').onclick = () => {
  const a = S.ask; if (!a) return;
  if (a.kind === 'draw') change({ end: { why: 'draw', win: null }, ask: null });
  if (a.kind === 'new') change(newGame());
  if (a.kind === 'undo') change({ m: S.m.slice(0, S.m.length - (G.turn() === colorOf(a.by) ? 2 : 1)), ask: null });
};

const linkFor = s => location.href.split('#')[0] + '#' + room + '-' + s;
async function copy(btn, url) {
  const old = btn.dataset.l ||= btn.textContent;
  try { await navigator.clipboard.writeText(url); btn.textContent = 'Kopiert'; }
  catch { await confirmBox(url, 'Fertig', 'Schließen'); }
  setTimeout(() => { btn.textContent = old; }, 2000);
}
$('copy').onclick = () => copy($('copy'), linkFor(other(seat)));
$('share').onclick = async () => {
  const url = linkFor(other(seat));
  if (!navigator.share) return copy($('share'), url);
  try { await navigator.share({ title: 'Schach zu zweit', text: 'Spielst du eine Partie Schach mit mir?', url }); } catch { /* abgebrochen */ }
};
$('own').onclick = () => {
  const q = qrcode(0, 'M'); q.addData(linkFor(seat)); q.make();
  $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
  $('phone').showModal();
};
$('ownCopy').onclick = () => copy($('ownCopy'), linkFor(seat));
$('stay').onclick = () => $('phone').close();
$('gone').onclick = () => { conn?.close(); relays.forEach(c => c.end(true)); peer?.destroy(); location.replace(location.href.split('#')[0].split('?')[0] + '?neu=' + Date.now()); };
$('swap').onclick = () => { location.hash = room + '-' + other(seat); };

// ---------- Verbindung ----------
let peer = null, conn = null, dials = [], slot = 0, heard = 0, netErr = '';
const pid = (s, i) => `schachzuzweit-${room}-${s}${i}`;
const token = store.get('token') || rnd(20); store.set('token', token);
const direct = () => !!conn?.open; // Gerät zu Gerät
const linked = () => direct() || relayUp(); // oder über den Ersatzweg
function send(x) { if (direct()) { try { conn.send(x); } catch { /* wird neu verbunden */ } } else relaySend('live', x); }
const status = () => send({ t: 'hi', name: me.name, cam: !!cam, mic: !!mic, w: world, r: !!tune, vis: !document.hidden, v: S.v });

function openPeer() {
  peer?.destroy();
  const p = peer = new Peer(pid(seat, slot), { token, debug: 0, ...(window.SCHACH_PEER || {}) });
  p.on('open', () => { netErr = ''; if (seat === 'b') dial(); drawNet(); });
  p.on('connection', c => p === peer && wire(c));
  p.on('error', e => {
    if (p !== peer || e.type === 'peer-unavailable') return;
    if (e.type === 'unavailable-id') { slot = (slot + 1) % 3; setTimeout(() => p === peer && openPeer(), 600); return; }
    netErr = e.type; drawNet();
  });
}
function dial() { // nur Platz b wählt, damit es genau eine Verbindung gibt
  if (!peer?.open || direct()) return;
  dials.forEach(c => c.close());
  dials = [0, 1, 2].map(i => peer.connect(pid('a', i), { reliable: true, serialization: 'json' })).filter(Boolean);
  dials.forEach(wire);
}
function wire(c) {
  const ready = () => {
    if (conn && conn !== c && direct() && conn.peer !== c.peer && Date.now() - heard < 9000) { c.close(); return; }
    if (conn && conn !== c) conn.close();
    conn = c; heard = Date.now(); dials.filter(x => x !== c).forEach(x => x.close()); dials = [];
    endMedia(); status(); send({ t: 'state', s: S }); chatSync(); draw(); drawCams();
  };
  if (c.open) ready(); else c.on('open', ready);
  c.on('data', d => { if (c === conn) { heard = Date.now(); onData(d); } });
  c.on('close', () => { if (c === conn) lost(); });
}
function lost() { const c = conn; conn = null; you = you && { ...you, cam: false, mic: false }; c?.close(); endMedia(); drawNet(); drawCams(); }

function onData(d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'state') receive(d.s);
  else if (d.t === 'hi') {
    you = { name: String(d.name || '').slice(0, 24), cam: !!d.cam, mic: !!d.mic, r: !!d.r, vis: d.vis !== false };
    if (you.name) store.set('you:' + room, you.name);
    if (seat === 'b' && !beaming && Object.hasOwn(WORLDS, d.w) && d.w !== world && Date.now() - beamedAt > 9000) setWorld(d.w); // nach Neuladen gleiche Welt
    if (!you.cam) stillUrl('');
    if (d.v !== S.v) send({ t: 'state', s: S });
    chat.filter(m => m.by === seat && !m.ok && Date.now() - m.at > 5000).forEach(chatSend); // unterwegs Verlorenes noch einmal
    draw(); drawCams(); media();
  } else if (d.t === 'rtc') signal(d);
  else if (d.t === 'still') { if (typeof d.u === 'string' && d.u.length < 60000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.u) && you?.cam) { stillUrl(d.u); stillKing(d.u); drawCams(); } }
  else if (d.t === 'chat') chatIn(d);
  else if (d.t === 'got') { const m = chat.find(x => x.id === d.id); if (m && !m.ok) { m.ok = true; chatSave(); chatDraw(); } }
  else if (d.t === 'chatlog') chat.slice(-60).forEach(m => send({ t: 'chat', id: m.id, x: m.x, by: m.by, at: m.at, old: 1 }));
  else if (d.t === 'tip' && Object.hasOwn(TIPS, d.k) && Number.isInteger(d.i)) showTip(d.k, d.i, d.x);
  else if (d.t === 'keep') mayTurn = false;
  else if (d.t === 'rat') say(`${youName()} hat mich gerade um Rat gefragt. Du darfst mich auch fragen, ich bin käuflich. Mit Kuchen.`, 'nod');
  else if (d.t === 'lage' && Number.isFinite(d.cp)) sayLage(d.cp, Number.isInteger(d.mate) ? d.mate : null);
  else if (d.t === 'joke' && Number.isInteger(d.i) && JOKES[d.i]) joke(d.i);
  else if (d.t === 'please' && !cam) {
    confirmBox(`${youName()} möchte dich beim Spielen sehen. Dein Kopf erscheint dann auch als Comic-König auf dem Brett. Kamera einschalten?`, 'Einschalten', 'Nein').then(ok => (ok ? camera(true) : send({ t: 'nocam' })));
  } else if (d.t === 'nocam') { $('youTxt').textContent = `${youName()} möchte die Kamera gerade nicht einschalten`; }
}
setInterval(() => {
  if (!seated || document.hidden) return;
  if (conn && Date.now() - heard > 10000) lost();
  status(); relayWatch();
  if (direct()) { fails = 0; return; }
  if (!peer || peer.destroyed) openPeer();
  else if (peer.disconnected) { try { peer.reconnect(); } catch { openPeer(); } }
  else if (seat === 'b' && tick++ % (fails > 5 ? 10 : 2) === 0) { fails++; dial(); } // später seltener: schont den Akku
}, 4000);
let tick = 1, fails = 0;

// ---------- Ersatzweg für Zug, Mobilfunk und strenge Netze ----------
// Geht über zwei öffentliche MQTT-Vermittler. Alles ist mit einem Schlüssel aus dem Partie-Link verschlüsselt (AES-GCM).
// Der letzte Spielstand bleibt dort verschlüsselt liegen, damit man auch nacheinander ziehen kann.
const RELAYS = window.SCHACH_RELAYS || ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
const myId = rnd(10), seenIds = new Set();
let relays = [], rKey = null, rTopic = '', rHeard = 0, rWas = false, outQ = Promise.resolve(), inQ = Promise.resolve();
const relayUp = () => Date.now() - rHeard < 14000;
async function relayOpen() {
  if (relays.length || !window.mqtt) return;
  const enc = new TextEncoder(), h = x => crypto.subtle.digest('SHA-256', enc.encode(x));
  rKey = await crypto.subtle.importKey('raw', await h('schach-schluessel:' + room), 'AES-GCM', false, ['encrypt', 'decrypt']);
  rTopic = 'sz2/' + [...new Uint8Array(await h('schach-thema:' + room))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
  relays = RELAYS.map((url, i) => {
    const c = mqtt.connect(url, { clientId: 'sz' + myId + i, clean: true, keepalive: 30, reconnectPeriod: 3000, connectTimeout: 9000, queueQoSZero: false });
    c.on('connect', () => {
      c.subscribe([`${rTopic}/${other(seat)}/live`, `${rTopic}/${other(seat)}/stand`, `${rTopic}/${seat}/stand`], () => { status(); if (S.v) relaySend('stand', { t: 'state', s: S }, true); });
      drawNet();
    });
    c.on('message', (topic, buf, pk) => { inQ = inQ.then(() => relayIn(topic, buf, pk.retain)).catch(() => {}); });
    c.on('error', () => {});
    return c;
  });
}
function relaySend(kind, x, retain = false) {
  if (!relays.some(c => c.connected)) return;
  const text = JSON.stringify({ i: rnd(12), f: myId, x });
  outQ = outQ.then(async () => {
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, rKey, new TextEncoder().encode(text)));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
    for (const c of relays) if (c.connected) c.publish(`${rTopic}/${seat}/${kind}`, out, { qos: 0, retain });
  }).catch(e => console.warn(e));
}
async function relayIn(topic, buf, retained) {
  const b = new Uint8Array(buf), m = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, rKey, b.slice(12))));
  if (m.f === myId || seenIds.has(m.i)) return;
  seenIds.add(m.i); if (seenIds.size > 500) seenIds.delete(seenIds.values().next().value);
  if (topic.endsWith('/stand')) { if (m.x?.t === 'state') receive(m.x.s, true); return; } // liegt evtl. schon länger: kein Lebenszeichen
  if (retained) return;
  const was = linked(); rHeard = Date.now();
  if (!was) { rWas = true; status(); chatSync(); }
  onData(m.x);
}
function relayWatch() { if (rWas && !relayUp()) { rWas = false; if (!direct()) { you = you && { ...you, cam: false, mic: false }; stillUrl(''); drawNet(); drawCams(); } } }

// Ohne Direktverbindung kein Video: dann alle paar Sekunden ein kleines, verschlüsseltes Standbild
const stillC = document.createElement('canvas'), stillIn = document.createElement('canvas');
function stillKing(u) { // Standbild auch als Vorlage für den Comic-König
  const i = new Image(); i.onload = () => { if (!i.width) return; stillIn.width = stillIn.videoWidth = i.width; stillIn.height = stillIn.videoHeight = i.height; stillIn.getContext('2d').drawImage(i, 0, 0); stillIn.fresh = true; }; i.src = u;
}
function stillUrl(u) { const i = $('stillYou'); if (u) i.src = u; else i.removeAttribute('src'); i.hidden = !u; }
setInterval(() => {
  if (direct()) { if (!$('stillYou').hidden && pc?.connectionState === 'connected') stillUrl(''); return; }
  if (!seated || document.hidden || !cam || !relayUp() || you?.vis === false) return;
  const v = $('vMe'); if (!v.videoWidth) return;
  stillC.width = 320; stillC.height = Math.round(320 * v.videoHeight / v.videoWidth);
  stillC.getContext('2d').drawImage(v, 0, 0, stillC.width, stillC.height);
  send({ t: 'still', u: stillC.toDataURL('image/jpeg', .5) });
}, 2500);

function drawNet() {
  if (!seated) return;
  const on = linked();
  $('net').textContent = on ? (you?.vis === false ? 'Schaut gerade woanders hin' : `Verbunden mit ${youName()}${direct() ? '' : ' (Mobilnetz-Weg)'}`)
    : !navigator.onLine ? 'Kein Internet. Deine Partie bleibt gespeichert.'
      : netErr && !peer?.open && !relays.some(c => c.connected) ? 'Verbindungsdienst nicht erreichbar. Neuer Versuch läuft.'
        : you ? `${youName()} ist nicht verbunden. Die Partie bleibt gespeichert.` : `Warte auf ${store.get('you:' + room) || 'dein Gegenüber'}`;
  $('invite').hidden = on || !!you;
  $('twice').hidden = on || !(slot > 0 && peer?.open);
}

// ---------- Chat ----------
// Läuft über dieselbe direkte Verbindung. Ohne Verbindung wartet die Nachricht und geht später raus.
let chat = [], unread = 0, peekT = 0;
const chatOpen = () => !$('chat').hidden;
function chatSave() { chat = chat.slice(-200); store.set('c:' + room, chat); }
function chatDraw() {
  $('msgs').replaceChildren(...(chat.length ? chat.map(m => {
    const p = document.createElement('p'); p.textContent = m.by === 'frage' ? m.x.replace(' || ', '\n') : m.x;
    p.className = m.by === 'frage' ? 'frage' : m.by === seat ? 'me' + (m.ok ? '' : ' wait') : '';
    if (m.by === seat && !m.ok) p.title = 'Wird zugestellt, sobald ihr verbunden seid';
    return p;
  }) : [Object.assign(document.createElement('p'), { className: 'none', textContent: 'Noch keine Nachrichten' })]));
  $('msgs').scrollTop = 1e6;
  $('unread').hidden = !unread; $('unread').textContent = unread > 9 ? '9+' : unread;
  $('chatBtn').setAttribute('aria-label', unread ? `Chat, ${unread} neu` : 'Chat');
}
function chatToggle(on) {
  $('chat').hidden = !on; $('chatBtn').setAttribute('aria-expanded', on); $('peek').hidden = true;
  if (on) { unread = 0; $('chatI').focus({ preventScroll: true }); } else $('chatI').blur();
  chatDraw();
}
const chatSend = m => send({ t: 'chat', id: m.id, x: m.x, by: m.by, at: m.at });
function chatIn(d) {
  if (typeof d.x !== 'string' || typeof d.id !== 'string' || d.id.length > 20 || !['a', 'b'].includes(d.by)) return;
  send({ t: 'got', id: d.id });
  if (chat.some(m => m.id === d.id)) return;
  chat.push({ id: d.id, x: d.x.slice(0, 500), by: d.by, at: Number.isFinite(d.at) ? Math.min(d.at, Date.now()) : Date.now(), ok: true });
  chat.sort((a, b) => (a.at || 0) - (b.at || 0)); chatSave();
  if (d.by !== seat && !d.old && !chatOpen()) {
    unread++; $('peek').textContent = `${youName()}: ${d.x.slice(0, 120)}`; $('peek').hidden = false;
    clearTimeout(peekT); peekT = setTimeout(() => { $('peek').hidden = true; }, 5000);
  }
  chatDraw();
}
function chatSync() { // nach jedem Verbinden: Liegengebliebenes senden, auf neuem Gerät den Verlauf holen
  chat.filter(m => m.by === seat && !m.ok).forEach(chatSend);
  if (!chat.length) send({ t: 'chatlog' });
}
addEventListener('resize', () => { $('msgs').scrollTop = 1e6; });
$('chatBtn').onclick = () => chatToggle(!chatOpen());
$('chatX').onclick = () => chatToggle(false);
$('peek').onclick = () => chatToggle(true);
$('chatI').onblur = () => setTimeout(() => scrollTo(0, 0), 60); // iPhone: nach der Tastatur zurückrücken
$('chatF').onsubmit = e => {
  e.preventDefault(); const x = $('chatI').value.trim(); if (!x) return;
  const m = { id: rnd(12), x, by: seat, at: Date.now(), ok: false }; chat.push(m); chatSave(); $('chatI').value = ''; chatSend(m); chatDraw();
};

// ---------- Kamera und Mikrofon ----------
let cam = null, mic = null, wantCam = false, wantMic = false, pc = null, pcId = '', pcAt = 0, senders = {};
const VIDEO = { video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 }, frameRate: { ideal: 24 } } };
const why = e => (e?.name === 'NotAllowedError' ? 'Zugriff im Browser nicht erlaubt' : e?.name === 'NotFoundError' ? 'Keine Kamera gefunden' : e?.name === 'NotReadableError' ? 'Kamera wird schon benutzt' : 'Kamera nicht verfügbar');

let camBusy = false;
async function camera(on) {
  wantCam = on;
  if (camBusy) return;
  camBusy = true;
  try {
    if (on && !cam) {
      const st = await navigator.mediaDevices.getUserMedia(VIDEO), t = st.getVideoTracks()[0];
      cam = t; t.onended = () => { if (cam === t) { cam = null; wantCam = false; push(); } };
      $('meTxt').textContent = 'Deine Kamera ist aus';
    }
  } catch (e) { wantCam = false; $('meTxt').textContent = why(e); }
  camBusy = false;
  if (cam && (!wantCam || document.hidden)) { const t = cam; cam = null; t.stop(); }
  push();
}
async function micro(on) {
  wantMic = on;
  try {
    if (on && !mic) mic = (await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })).getAudioTracks()[0];
  } catch { wantMic = false; $('net').textContent = 'Mikrofon nicht verfügbar oder nicht erlaubt'; }
  if (mic && (!wantMic || document.hidden)) { mic.stop(); mic = null; }
  push();
}
function push() { // eigene Spuren in die Verbindung legen
  senders.video?.replaceTrack(cam).catch(() => {});
  senders.audio?.replaceTrack(mic).catch(() => {});
  status(); drawCams(); media();
}
$('camOn').onclick = () => camera(true);
$('camOff').onclick = () => camera(false);
$('mic').onclick = () => micro(!mic);
$('askCam').onclick = () => { send({ t: 'please' }); $('youTxt').textContent = 'Anfrage gesendet'; $('askCam').disabled = true; setTimeout(() => { $('askCam').disabled = false; }, 8000); };

function endMedia() { if (pc) { pc.onconnectionstatechange = null; pc.close(); pc.quit(); } pc = null; pcId = ''; senders = {}; $('vYou').srcObject = null; }
function makePc(id) {
  endMedia();
  const p = pc = new RTCPeerConnection(peer.options.config); pcId = id; pcAt = Date.now();
  p.gone = new Promise(r => { p.quit = r; }); // Vorgänge auf einer geschlossenen Verbindung enden nie: damit nicht darauf warten
  const st = new MediaStream(); $('vYou').srcObject = st;
  // Netzwerkwege erst nach Angebot/Antwort schicken, sonst verwirft sie die Gegenseite
  let held = [];
  const ice = c => send({ t: 'rtc', id, ice: c });
  p.onicecandidate = e => { if (e.candidate) held ? held.push(e.candidate.toJSON()) : ice(e.candidate.toJSON()); };
  p.sendSdp = () => { send({ t: 'rtc', id, sdp: { type: p.localDescription.type, sdp: p.localDescription.sdp } }); const h = held || []; held = null; h.forEach(ice); };
  p.ontrack = e => { st.addTrack(e.track); play(); };
  p.onconnectionstatechange = () => { if (p === pc) { if (p.connectionState === 'failed') { endMedia(); if (seat === 'b') send({ t: 'rtc', redo: 1 }); media(); } drawCams(); } };
  return p;
}
// Platz a baut die Bildverbindung auf, sobald eine Seite Kamera oder Mikrofon einschaltet
async function media() {
  if (seat !== 'a' || !direct()) return;
  if (!(cam || mic || you?.cam || you?.mic)) return;
  if (pc && (pc.connectionState === 'connected' || Date.now() - pcAt < (pc.signalingState === 'have-local-offer' ? 3500 : 15000))) return; // unbeantwortet: bald neu anbieten
  const id = rnd(8), p = makePc(id);
  try {
    senders = { video: p.addTransceiver('video', { direction: 'sendrecv' }).sender, audio: p.addTransceiver('audio', { direction: 'sendrecv' }).sender };
    await Promise.all([senders.video.replaceTrack(cam), senders.audio.replaceTrack(mic)]);
    await p.setLocalDescription(await p.createOffer());
    if (p === pc) p.sendSdp();
  } catch (e) { console.warn(e); }
}
let queue = Promise.resolve();
function signal(d) { queue = queue.then(() => doSignal(d)).catch(e => console.warn(e)); }
async function doSignal(d) {
  if (d.redo) { endMedia(); return media(); }
  if (d.sdp?.type === 'offer' && seat === 'b') {
    const p = makePc(d.id);
    await Promise.race([p.gone, (async () => {
      await p.setRemoteDescription(d.sdp);
      for (const t of p.getTransceivers()) { t.direction = 'sendrecv'; senders[t.receiver.track.kind] = t.sender; }
      await Promise.all([senders.video?.replaceTrack(cam), senders.audio?.replaceTrack(mic)]);
      await p.setLocalDescription(await p.createAnswer());
      if (p === pc) p.sendSdp();
    })()]);
  } else if (pc && d.id === pcId) {
    if (d.sdp?.type === 'answer') await Promise.race([pc.gone, pc.setRemoteDescription(d.sdp)]);
    else if (d.ice) await Promise.race([pc.gone, pc.addIceCandidate(d.ice)]);
  }
}
async function play() {
  const v = $('vYou');
  try { await v.play(); drawCams(); }
  catch (e) { if (e.name === 'NotAllowedError') { v.muted = true; drawCams(); v.play().catch(() => {}); } }
}
$('unmute').onclick = () => { $('vYou').muted = false; play(); };

let shown = '';
function drawCams() {
  const v = $('vMe');
  if (v.srcObject?.getTracks()[0] !== (cam || undefined)) v.srcObject = cam ? new MediaStream([cam]) : null;
  v.hidden = $('camOff').hidden = !cam; $('meOff').hidden = !!cam;
  $('mic').textContent = mic ? 'Mikro aus' : 'Mikro an';
  const still = linked() && you?.cam && !$('stillYou').hidden, see = still || (direct() && you?.cam && pc?.connectionState === 'connected');
  // nicht "hidden": der Ton soll auch ohne Bild laufen
  $('vYou').style.opacity = see ? 1 : 0; $('youOff').hidden = !!see;
  $('youTag').textContent = linked() && (see || you?.mic) ? youName() + (you?.mic ? ', Ton an' : '') : '';
  $('unmute').hidden = !($('vYou').muted && you?.mic && direct()); // nur zeigen, wenn es etwas zu hören gibt
  $('askCam').hidden = !linked() || !!you?.cam || you?.vis === false;
  const txt = !linked() ? (you ? `${youName()} ist gerade nicht verbunden` : 'Lade dein Gegenüber ein') : you?.vis === false ? `${youName()} ist gerade nicht am Brett` : you?.cam ? 'Bild kommt gleich' : `Kamera von ${youName()} ist aus`;
  if (txt !== shown) { shown = txt; $('youTxt').textContent = txt; }
}

// ---------- Bruno, das Faultier ----------
const pickI = l => Math.floor(Math.random() * l.length);
const fresh1 = { nice: (store.get('nett') || []).filter(i => TIPS.nice[i]) }; // auch Vorschläge und Komplimente nicht gleich wiederholen
function pickNew(k, l) { let f = (fresh1[k] ||= []); if (f.length >= l.length) f = fresh1[k] = f.slice(-Math.ceil(l.length / 4)); const left = l.map((_, i) => i).filter(i => !f.includes(i)), i = left.length ? left[pickI(left)] : 0; f.push(i); return i; }
// Sprüche ergeben sich aus dem Spielstand, darum hören beide dasselbe.
let tipOpen = false; // Sprechblase gehört zu einem Schachtipp und verschwindet mit dem nächsten Zug
let okta = null, oktaMode = store.get('okta') === 'aus' ? 'aus' : 'an', sayTimer = 0, lastTalk = Date.now();
const MODES = { an: 'Bruno: an', aus: 'Bruno: aus' }; // Bruno schreibt nur, er spricht nicht
function oktaUi() {
  $('oktaMode').textContent = MODES[oktaMode]; $('okta').hidden = oktaMode === 'aus';
  if (oktaMode === 'aus') hush();
  okta?.run(seated && oktaMode !== 'aus' && !document.hidden);
}
$('oktaMode').onclick = () => { oktaMode = oktaMode === 'an' ? 'aus' : 'an'; store.set('okta', oktaMode); oktaUi(); };
function hush() { clearTimeout(sayTimer); $('say').hidden = true; okta?.hush(); }
function say(text, act, btn) { // btn: { label, run } für Vorschläge
  lastTalk = Date.now();
  if (oktaMode === 'aus' || !seated || document.hidden) return;
  hush(); const [main, sub = ''] = text.split(' || '); $('sayT').textContent = main; $('sayD').textContent = sub; $('sayD').hidden = !sub; $('say').hidden = false;
  tipOpen = false; const alt = btn?.alt; $('sayC').hidden = !alt; if (alt) { $('sayC').textContent = alt.label; $('sayC').onclick = () => { hush(); alt.run(); }; }
  $('sayB').hidden = !btn; if (btn) { $('sayB').textContent = btn.label; $('sayB').onclick = () => { hush(); btn.run(); }; }
  $('say').style.transform = ''; // hochkant: lange Texte weder ins Kamerabild noch aus dem Bild ragen lassen
  if (!matchMedia('(min-aspect-ratio:5/4)').matches) { const over = $('cams').getBoundingClientRect().bottom + 2 - $('say').getBoundingClientRect().top; if (over > 0) $('say').style.transform = `translateY(${over}px)`; }
  const ms = btn?.ms || Math.max(btn ? 13000 : 4500, text.length * 105);
  okta?.play(act); okta?.talk(Math.max(3600, text.length * 76)); sayTimer = setTimeout(hush, ms + 600);
}
const nameOf = s => (s === seat ? me.name || (seat === 'a' ? 'Spieler eins' : 'Spieler zwei') : you?.name || store.get('you:' + room) || (seat === 'a' ? 'Spieler zwei' : 'Spieler eins'));
function line(kind, by, act) {
  const l = LINES[kind], i = (S.m.length * 7 + S.n * 3 + kind.length) % l.length;
  say(l[i].replaceAll('{a}', () => nameOf(by)).replaceAll('{b}', () => nameOf(other(by))), act);
}
function comment(old) {
  if (!seated) return;
  if (S.n === old.n && S.m.length === old.m.length + 1) askCard();
  if (S.n !== old.n) return line('start', seat, 'toast');
  if (S.end && !old.end) return S.end.why === 'draw' ? line('draw', seat, 'nod') : line('resign', seat, 'doze');
  if (S.m.length < old.m.length) return line('undo', seat, 'toast');
  if (S.m.length !== old.m.length + 1) return;
  const x = G.history({ verbose: true }).at(-1), by = colorOf('a') === x.color ? 'a' : 'b';
  if (G.isCheckmate()) return line('mate', by, 'nod');
  if (G.isGameOver()) return line('draw', by, 'nod');
  const worth = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const lead = G.board().flat().reduce((v, p) => v + (p ? worth[p.type] * (p.color === colorOf('a') ? 1 : -1) : 0), 0);
  const weak = Math.abs(lead) >= 3 ? (lead > 0 ? 'b' : 'a') : null, big = x.captured && x.captured !== 'p';
  if (weak && by === weak && (G.inCheck() || big || x.promotion)) return line('cheer', weak, 'toast');
  if (weak && by !== weak && big) return line('console', weak, 'wave');
  if (G.inCheck()) return line('check', by, 'wow');
  if (x.promotion) return line('promo', by, 'nod');
  if (big || (x.captured && (S.m.length + S.n) % 2)) return line(x.captured, by, x.captured === 'q' ? 'wow' : 'nod');
  if (x.flags.includes('k') || x.flags.includes('q')) return line('castle', by, 'nod');
  if ((S.m.length + S.n) % 4 === 0) return weak ? line('under', weak, 'wave') : line(S.m.length % 24 === 0 ? 'even' : 'quiet', by, 'nod');
}
// Fragekarten: aus Spielstand und Partie-Link berechnet, darum bekommen beide dieselbe
let cards = store.get('karten') !== false, cardT = 0;
const cardsUi = () => { $('karten').textContent = cards ? 'Fragekarten: an' : 'Fragekarten: aus'; };
$('karten').onclick = () => { cards = !cards; store.set('karten', cards); cardsUi(); if (!cards) clearTimeout(cardT); };
cardsUi();
function askCard() {
  if (!cards) return;
  const hist = G.history({ verbose: true }), x = hist.at(-1); if (!x?.captured || G.isGameOver()) return;
  const lv = stufe(x.captured), deck = FRAGEN[lv], nr = hist.filter(y => y.captured && stufe(y.captured) === lv).length - 1;
  const text = deck[(nr + S.n * 5 + [...room].reduce((v, c) => v + c.charCodeAt(0), 0)) % deck.length], id = `f${S.n}-${S.m.length}`;
  if (chat.some(m => m.id === id && m.x === text)) return; // nach „Zug zurück“ nicht noch einmal
  chat = chat.filter(m => m.id !== id).concat({ id, x: text, by: 'frage', at: Date.now(), ok: true }); chatSave(); chatDraw();
  clearTimeout(cardT); let tries = 0;
  const show = () => { // nach Brunos Kommentar, nicht mitten in einer Vorstellung
    if (!cards || tries++ > 20) return;
    if (walking || dancing || beaming || thinking || tipOpen || document.querySelector('dialog[open]')) { cardT = setTimeout(show, 3000); return; }
    say('Für euch beide: ' + text, 'nod', { label: 'Antworten', ms: 45000, run: () => chatToggle(true), alt: { label: 'Weglegen', run() {} } });
  };
  cardT = setTimeout(show, 5500);
}
// Jeder Witz kommt nur einmal, bis alle dran waren. Beide Geräte merken sich dieselben. Jeder vierte ist spanisch.
let told = (store.get('witze') || []).filter(i => JOKES[i]);
function joke(i) { told = told.filter(x => x !== i).concat(i); store.set('witze', told); say(JOKES[i], ['toast', 'spin', 'wave', 'spin', 'doze'][i % 5]); }
function tellJoke() {
  if (told.length >= JOKES.length) told = told.slice(-12); // von vorn, aber die letzten noch nicht wieder
  const left = JOKES.map((_, i) => i).filter(i => !told.includes(i)), es = left.filter(i => JOKES[i].includes(' || ')), de = left.filter(i => !es.includes(i));
  const pool = (told.length % 4 === 1 && es.length) || !de.length ? es : de, i = pool[pickI(pool)];
  send({ t: 'joke', i }); joke(i);
}
$('okta').onclick = tellJoke;
$('say').onclick = e => { if (e.target.tagName !== 'BUTTON') { hush(); if (hint) { hint = null; draw(); } } }; // antippen schließt die Sprechblase
setInterval(() => { // lange nichts passiert: Platz a lässt Bruno für beide etwas erzählen
  if (seated && seat === 'a' && linked() && !document.hidden && !over() && !document.querySelector('dialog[open]') && Date.now() - lastTalk > 180000) tellJoke();
}, 5000);
// Bruno schlägt etwas vor, dreht am Radio oder achtet auf die Haltung.
// Platz a gibt den Takt vor, beide sehen dasselbe. Der Knopf wirkt nur auf dem eigenen Gerät.
const born = Date.now(), done = {};
let radioSince = 0, tipAt = 0, mayTurn = true, poseWho = 'a', niceWho = 'b';
const tipFree = () => !beaming && !thinking && !walking && !dancing && seated && oktaMode !== 'aus' && !document.hidden && !over() && $('say').hidden && !document.querySelector('dialog[open]');
function showTip(k, i, x) {
  const now = Date.now(), text = TIPS[k]?.[i]; if (!text) return;
  done[k] = tipAt = lastTalk = now;
  if (k === 'on') return say(text, 'wave', tune ? null : { label: 'Jazz an', run: () => radioOn('jazz') });
  if (k === 'swap') {
    if (!STATIONS[x]) return; radioSince = now;
    const t = text.replace('{s}', STATIONS[x].name), old = station;
    if (!tune) return say(t, 'toast', { label: `${STATIONS[x].name} einschalten`, run: () => radioOn(x) });
    if (old !== x) radioOn(x);
    return say(t, 'toast', { label: `Zurück zu ${STATIONS[old === x ? 'jazz' : old].name}`, run: () => { mayTurn = false; send({ t: 'keep' }); radioOn(old === x ? 'jazz' : old); } });
  }
  if (k === 'cam') return say(text, 'wave', cam ? null : { label: 'Kamera einschalten', run: () => camera(true) });
  if (k === 'chat') return say(text, 'nod', { label: 'Chat öffnen', run: () => chatToggle(true) });
  if (k === 'walk') return stroll(x, text);
  if (k === 'dance') return ball(text);
  if (k === 'bruna') return flirt(text, x);
  if (k === 'beam') return beam(text, x, i);
  if (k === 'paint') return paint(text, String(x).split('-'), i);
  if (k === 'nice' && (x === 'a' || x === 'b')) {
    niceWho = other(x); fresh1.nice = fresh1.nice.filter(n => n !== i).concat(i); store.set('nett', fresh1.nice); // beide Geräte merken sich, was schon dran war
    return say(text.replaceAll('{a}', () => nameOf(x)), 'wave'); }
  if (k === 'pose' && (x === 'a' || x === 'b')) { poseWho = other(x); say(text.replaceAll('{a}', () => nameOf(x)), 'wave'); }
}
function giveTip(k, x) { const i = pickNew(k, TIPS[k]); send({ t: 'tip', k, i, x }); showTip(k, i, x); }
function tip() {
  const now = Date.now(), min = (now - born) / 60000, music = !!tune || !!(linked() && you?.r);
  if (!music) radioSince = 0; else if (!radioSince) radioSince = now;
  if (!tipFree() || now - lastTalk < 15000 || now - tipAt < 90000) return;
  if (slouch && now - (done.pose || 0) > 8 * 60000) { slouch = false; return giveTip('pose', seat); } // selbst an der Kamera erkannt
  if (linked() && seat === 'b') return;
  if (!music && min > 1 && now - (done.on || 0) > 12 * 60000) return giveTip('on');
  if (music && mayTurn && now - radioSince > 8 * 60000) { const ids = Object.keys(STATIONS); return giveTip('swap', ids[(ids.indexOf(station) + 1) % ids.length]); }
  if (music && now - radioSince > 25000 && now - (done.dance || 0) > 6 * 60000) return giveTip('dance');
  if (min > 8 && now - (done.bruna || 0) > 11 * 60000) { const q = freeCell(); if (q) return giveTip('bruna', q); }
  if (min > 6 && now - (done.paint || 0) > 9 * 60000) return giveTip('paint', newColors());
  if (min > 4 && now - (done.walk || 0) > 7 * 60000 && !walking) { const q = walkTarget(); if (q) return giveTip('walk', q); }
  if (linked() && min > 3 && !done.cam && !(cam && you?.cam)) return giveTip('cam');
  if (linked() && min > 5 && !done.chat && !chat.length) return giveTip('chat');
  if (linked() && min > 6 && now - (done.nice || 0) > 9 * 60000) return giveTip('nice', niceWho);
  if (min > 10 && now - (done.pose || born) > 15 * 60000) giveTip('pose', linked() ? poseWho : seat);
}
// Bruno steht auf, watschelt übers Brett und rempelt eine Figur um. Nur Schau: am Spielstand ändert sich nichts.
let walking = false;
function walkTarget() { // am liebsten eine Figur dessen, der vorn liegt; nie der König
  const w = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, all = G.board().flat().filter(Boolean), sum = c => all.reduce((v, p) => v + (p.color === c ? w[p.type] : 0), 0);
  const d = sum('w') - sum('b'), c = d > 0 ? 'w' : d < 0 ? 'b' : null, l = all.filter(p => p.type !== 'k' && (!c || p.color === c));
  return l.length ? l[pickI(l)].square : null;
}
let dancing = false;
async function ball(text) { // Tanz in Wellen: Schwarz, Weiß, Schwarz, Weiß, alle. Züge bleiben jederzeit möglich.
  if (dancing || walking) return;
  dancing = true; const b = $('board');
  try {
    say(text, '', tune ? null : { label: `${STATIONS[station].name} dazu einschalten`, run: () => radioOn(station) });
    if (okta) okta.conduct = true;
    await nap(1500);
    for (const w of ['b', 'w', 'b', 'w', 'bw']) { b.dataset.tanz = w; await nap(4800); }
  } finally { delete b.dataset.tanz; if (okta) { okta.conduct = false; okta.play('nod'); } dancing = false; }
}
const nap = ms => new Promise(r => setTimeout(r, ms));
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// Ein Ausflug: aufstehen, zu Feldern laufen, dort etwas tun, zurück in den Sitzsack
async function trip(work, slow = 1) {
  const cv = $('oktaC'), btn = $('okta'); let at = 'none', here = { x: 0, y: 0 };
  walking = true;
  const go = async (to, pos, dir) => {
    const ms = Math.min(7000, Math.max(1300, Math.hypot(pos.x - here.x, pos.y - here.y) * 11)) * slow;
    okta.dir = dir; okta.gait = true;
    const an = cv.animate([{ transform: at }, { transform: to }], { duration: ms, easing: 'linear', fill: 'forwards' });
    await Promise.race([an.finished, nap(ms + 400)]); okta.gait = false; at = to; here = pos;
  };
  const visit = async (cell, gap, part = 1) => { // part < 1: nur ein Stück des Weges // stellt sich neben das Feld; liefert die Seite, von der er kommt
    const h = btn.getBoundingClientRect(), c = cell.getBoundingClientRect(), side = h.left + h.width / 2 + here.x < c.left + c.width / 2 ? -1 : 1;
    let x = c.left + c.width / 2 + side * (gap ? h.width * gap : c.width * .3 + h.width * .3) - (h.left + h.width / 2), y = c.bottom - 2 - (h.top + h.height * okta.footAt());
    if (part < 1) { x = here.x + (x - here.x) * part; y = here.y + (y - here.y) * part; }
    await go(`translate(${x}px,${y}px)`, { x, y }, x < here.x ? -1 : 1); okta.dir = -side; await nap(350); return side;
  };
  try {
    btn.style.backgroundImage = `url(${okta.emptySeat()})`; btn.classList.add('away');
    okta.step = 1; await nap(900); await work(visit);
    await go('translate(0px,0px)', { x: 0, y: 0 }, here.x > 0 ? -1 : 1);
  } catch (e) { console.warn(e); }
  cv.getAnimations().forEach(x => x.cancel());
  okta.dir = okta.step = 0; okta.gait = okta.bump = okta.conduct = okta.artist = okta.neck = okta.blush = false; btn.classList.remove('away'); btn.style.backgroundImage = ''; walking = false;
}
const cellOf = q => cells.find(c => c.dataset.q === q);
async function stroll(q, text) {
  const cell = cellOf(q);
  if (walking || dancing || beaming || !cell || !okta || $('okta').hidden) return;
  if (still()) return say(text, 'wave');
  await trip(async visit => {
    const side = await visit(cell); okta.bump = true; await nap(420);
    const pc = cell.firstElementChild, fall = -side * 90; // kippt von ihm weg
    if (pc) { pc.style.transformOrigin = '50% 62%'; cell.style.zIndex = 3; }
    const an = pc?.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${fall}deg)`, offset: .55 }, { transform: `rotate(${fall * .86}deg)`, offset: .75 }, { transform: `rotate(${fall}deg)` }], { duration: 650, easing: 'ease-in', fill: 'forwards' });
    await nap(500); okta.bump = false; say(text, 'wow'); await nap(2600);
    okta.play('nod'); await nap(500);
    if (an) { an.reverse(); await nap(800); an.cancel(); }
    cell.style.zIndex = ''; await nap(400);
  });
  cell.style.zIndex = '';
}
// Bruno als Maler: jeder König bekommt eine eigene Farbwelt
let colors = {};
function newColors() { const l = Object.keys(STYLES).slice(1).filter(x => x !== colors.a && x !== colors.b), a = l.splice(pickI(l), 1)[0]; return a + '-' + l[pickI(l)]; }
function setColor(st, name) { if (!Object.hasOwn(STYLES, name)) return; colors = { ...colors, [st]: name }; store.set('farben:' + room, colors); stillIn.fresh = true; draw(); }
async function paint(text, names, n) {
  if (walking || dancing || !okta || $('okta').hidden || !names.every(x => ART[x])) return;
  const note = (st, name) => ART[name][n % ART[name].length].replaceAll('{a}', () => nameOf(st));
  if (still()) { setColor('a', names[0]); setColor('b', names[1]); return say(text, ''); }
  say(text, '');
  await trip(async visit => {
    okta.artist = true;
    for (const [j, st] of ['a', 'b'].entries()) {
      const name = names[j], cell = cells.find(c => c.dataset.p?.startsWith('k' + colorOf(st))); if (!cell) continue;
      okta.tip.color.set(STYLES[name].strong); await visit(cell);
      okta.conduct = true; const dots = document.createElement('i'); dots.className = 'klecks'; dots.style.setProperty('--k', STYLES[name].strong); dots.style.setProperty('--l', STYLES[name].light); cell.append(dots);
      await nap(2200); setColor(st, name); okta.conduct = false; say(note(st, name), ''); await nap(700); dots.remove(); await nap(3400);
    }
  });
}
// Bruna klettert aus einem leeren Feld und flirtet mit Bruno
let bruna = null;
function freeCell() { const l = []; for (const f of 'cdef') for (const n of '3456') if (!G.get(f + n)) l.push(f + n); return l.length ? l[pickI(l)] : null; }
async function flirt(talk, q) {
  const cell = cellOf(q), btn = $('okta');
  if (walking || dancing || !cell || !okta || btn.hidden || !Array.isArray(talk)) return;
  const speak = (j, ms) => { say(talk[j].replace(/^/, j % 2 ? '' : 'Bruna: '), ''); if (j % 2 === 0) { okta.hush(); bruna?.talk(ms); } else bruna?.hush(); };
  if (still()) { for (const j of [0, 1]) { speak(j, 0); await nap(4500); } return; }
  const box = $('bruna'), cv = $('brunaC'), hole = document.createElement('i'); hole.className = 'loch';
  const place = () => { const h = btn.getBoundingClientRect(), c = cell.getBoundingClientRect(), ft = h.height * bruna.footAt(); Object.assign(box.style, { width: h.width + 'px', height: ft + 'px', left: c.left + c.width / 2 - h.width / 2 + 'px', top: c.bottom - c.height * .12 - ft + 'px' }); Object.assign(cv.style, { width: h.width + 'px', height: h.height + 'px' }); return h; };
  const climb = (a, b, ms) => { const an = cv.animate([{ transform: `translateY(${a})` }, { transform: `translateY(${(parseFloat(a) * .45 + parseFloat(b) * .55)}%)`, offset: .45 }, { transform: `translateY(${(parseFloat(a) * .5 + parseFloat(b) * .5)}%)`, offset: .6 }, { transform: `translateY(${b})` }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' }); return Promise.race([an.finished, nap(ms + 400)]); };
  try {
    if (!bruna) { const { Bruno } = await import('./bruno.js?v=31'); bruna = new Bruno(cv, { fur: 0xc99a6b, deep: 0x9a6a45, light: 0xfff0dc, patch: 0x74492f, text: ['¡hola!'], flower: true, slim: true, standing: true }); }
    box.hidden = false; const h = btn.getBoundingClientRect(); bruna.size(h.width, h.height); place();
    cv.style.transform = 'translateY(105%)'; bruna.run(true); cell.append(hole); await nap(700);
    walking = true; // ab hier gehört die Bühne den beiden
    await climb('105%', '0%', 2600); okta.play('wow'); bruna.play('wave'); await nap(900);
    const read = j => nap(Math.max(3800, talk[j].length * 62));
    speak(0, 2600); okta.blush = true; await read(0); // sie spricht ihn quer übers Brett an, er wird rot
    okta.neck = true; await nap(1300); speak(1, 0); okta.talk(2200); await read(1); // Kopfhörer runter, Antwort noch vom Sessel aus
    await trip(async visit => {
      okta.neck = okta.blush = true;
      await visit(cell, .95, .3); okta.dir = 0; await nap(900); bruna.play('wave'); await nap(1100); // ein Stück, stehen bleiben, verlegen gucken
      await visit(cell, .95, .45); okta.dir = 0; okta.play('nod'); await nap(1500);
      const side = await visit(cell, .95); bruna.dir = side * .7; await nap(700);
      for (let j = 2; j < talk.length; j++) { speak(j, 2600); if (j % 2) okta.talk(2400); if (j === 2) bruna.play('nod'); if (j === 3) { okta.play('wave'); setTimeout(() => { okta.bump = true; setTimeout(() => { okta.bump = false; }, 1000); }, 900); hearts(cell, side); } await read(j); }
      bruna.dir = 0; bruna.play('wave'); await nap(1400); climb('0%', '105%', 2400); await nap(1500); okta.play('wave'); await nap(1100);
    }, 1.5);
  } catch (e) { console.warn(e); }
  hole.remove(); walking = okta.neck = okta.blush = false; box.hidden = true; bruna?.run(false); if (bruna) bruna.dir = 0; cv.getAnimations().forEach(x => x.cancel());
}
function hearts(cell, side) {
  const c = cell.getBoundingClientRect(), h = $('okta').getBoundingClientRect();
  for (let i = 0; i < 9; i++) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('viewBox', '0 0 24 22'); e.innerHTML = '<path d="M12 21C3 14 1 10 1 6.500 1 3 3.500 1 6.500 1 9 1 11 2.500 12 4.500 13 2.500 15 1 17.500 1 20.500 1 23 3 23 6.500c0 3.500-2 7.500-11 14.500z"/>'; e.classList.add('herz');
    e.style.left = c.left + c.width / 2 + side * h.width * .47 - 9 + 'px'; e.style.top = c.bottom - h.height * .62 + 'px'; document.body.append(e);
    e.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: `translate(${(Math.random() - .5) * 40}px,-26px) scale(1)`, opacity: 1, offset: .25 }, { transform: `translate(${(Math.random() - .5) * 90}px,${-80 - Math.random() * 50}px) scale(.8)`, opacity: 0 }], { duration: 2300, delay: i * 230, fill: 'both' }).finished.finally(() => e.remove());
  }
}
$('date').onclick = () => { $('brunoD').close(); const q = freeCell(); if (q && !walking && !dancing) giveTip('bruna', q); };
// Schachrat. Der Tipp erscheint nur beim Fragenden, das Gegenüber erfährt aber, dass gefragt wurde.
let thinking = false;
async function rat() {
  for (const d of ['more', 'brunoD']) $(d).close();
  if (thinking || !seated) return;
  if (over()) return say('Die Partie ist vorbei. Mein Rat: Tee.', 'nod', { label: 'Alles klar', ms: 6000, run() {} });
  if (G.turn() !== mine()) return say(`Gerade ist ${youName()} am Zug. Frag mich, sobald du dran bist, dann schaue ich genau hin.`, 'nod', { label: 'Alles klar', ms: 7000, run() {} });
  thinking = true; const v = S.v; say('Moment. Ich denke. Das dauert bei mir immer etwas.', 'doze', { label: 'Psst', ms: 20000, run() {} });
  try {
    const a = await advise(G.fen(), youName()); if (S.v !== v) return hush();
    send({ t: 'rat' });
    hint = { v, from: a.from, to: a.to }; draw(); // gleich aufs Brett zeichnen
    const no = () => { hint = null; draw(); };
    say(a.full, 'nod', { label: 'Zug annehmen', ms: 90000, run: () => { if (S.v !== v || !canMove()) return no(); hint = null; change({ m: [...S.m, a.from + a.to + a.promo], ask: null }); }, alt: { label: 'Nein, danke', run: no } });
    tipOpen = true;
  } catch (e) { console.warn(e); say('Mein Kopf streikt gerade. Frag mich gleich noch einmal.', 'doze'); } finally { thinking = false; }
}
function sayLage(cp, mate) { // cp aus Sicht von Weiß; beide lesen dasselbe
  const w = nameOf(colorOf('a') === 'w' ? 'a' : 'b'), b = nameOf(colorOf('a') === 'w' ? 'b' : 'a'), x = cp > 0 ? w : b, y = cp > 0 ? b : w, n = Math.abs(cp);
  say(mate ? `${x} kann in ${Math.abs(mate)} ${Math.abs(mate) === 1 ? 'Zug' : 'Zügen'} mattsetzen. ${y}, jetzt sehr genau hinschauen.` : n <= 80 ? 'Völlig ausgeglichen. Keiner von euch darf jetzt einschlafen. Ich schon.' : n <= 250 ? `${x} steht etwas besser. ${y}, das holst du locker auf.` : n <= 600 ? `${x} steht klar besser. ${y}, ich bin bei dir. Eine gute Idee reicht.` : `${x} steht auf Gewinn. ${y}, jeder macht mal Fehler, auch ${x}. Dranbleiben!`, 'nod', { label: 'Aha', ms: 12000, run() {} });
}
async function wieStehts() {
  $('brunoD').close(); if (thinking || over()) return; thinking = true;
  try { const r = await judge(G.fen()); send({ t: 'lage', cp: r.cp, mate: r.mate }); sayLage(r.cp, r.mate); } catch (e) { console.warn(e); } finally { thinking = false; }
}
// Bruno fragt von selbst, wenn man eine Weile überlegt: einmal pro Zug, nur auf dem eigenen Gerät
setInterval(() => {
  if (!canMove() || offered === S.v || Date.now() - turnAt < 20000 || !tipFree() || hint || sel || drag) return;
  offered = S.v; say(['Tipp?', 'Möchtest du einen Tipp?', 'Soll ich mal schauen?', 'Kleiner Tipp gefällig?'][S.v % 4], 'wave', { label: 'Tipp', ms: 20000, run: rat }); tipOpen = true;
}, 2000);
$('rat').onclick = $('rat2').onclick = rat; $('wie').onclick = wieStehts;
// Zauberer Bruno beamt euch samt Brett in eine andere Welt
let beaming = false, beamedAt = 0;
function setWorld(w) {
  if (!Object.hasOwn(WORLDS, w)) return; world = w; store.set('welt:' + room, w);
  document.documentElement.dataset.welt = w; $('szene').innerHTML = SCENE[w]; document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  cells.forEach(c => { delete c.dataset.p; }); draw();
  for (const b of $('welten').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.w === w);
}
async function beam(text, w, n) {
  if (beaming || walking || dancing || !Object.hasOwn(WORLDS, w)) return;
  const hi = () => say(ARRIVE[w][n % ARRIVE[w].length], 'wave');
  beaming = true; beamedAt = Date.now();
  if (still() || !okta) { setWorld(w); hi(); beaming = false; return; }
  const fx = $('beam'), bb = $('boardBox');
  try {
    say(text, ''); okta.wiz = okta.conduct = true; await nap(2600);
    const c = $('board').getBoundingClientRect(); fx.style.setProperty('--x', c.left + c.width / 2 + 'px'); fx.style.setProperty('--y', c.top + c.height / 2 + 'px'); fx.hidden = false;
    const out = bb.animate([{ transform: 'none', filter: 'none' }, { transform: 'scale(1.03) rotate(-3deg)', filter: 'brightness(1.3)', offset: .3 }, { transform: 'scale(.05) rotate(420deg)', filter: 'brightness(3)' }], { duration: 1500, easing: 'ease-in', fill: 'forwards' });
    await Promise.race([out.finished, nap(1900)]); setWorld(w);
    const back = bb.animate([{ transform: 'scale(.05) rotate(-420deg)', filter: 'brightness(3)' }, { transform: 'scale(1.04) rotate(3deg)', filter: 'brightness(1.2)', offset: .75 }, { transform: 'none', filter: 'none' }], { duration: 1500, easing: 'ease-out' }); out.cancel();
    await Promise.race([back.finished, nap(1900)]);
  } finally { fx.hidden = true; beaming = false; beamedAt = Date.now(); }
  hi(); await nap(3500); okta.wiz = okta.conduct = false;
}
$('welten').append(...Object.entries(WORLDS).map(([w, name]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.w = w; b.textContent = name; b.onclick = () => { $('brunoD').close(); if (w !== world && !beaming && !walking && !dancing) giveTip('beam', w); }; return b; }));
$('mal').onclick = () => { $('brunoD').close(); if (!walking && !dancing) giveTip('paint', newColors()); };
$('nice').onclick = () => { $('brunoD').close(); giveTip('nice', other(seat)); };
$('ball').onclick = () => { $('brunoD').close(); if (dancing || walking) return; if (!tune) radioOn(station); giveTip('dance'); };
$('stroll').onclick = () => { $('brunoD').close(); const q = walkTarget(); if (q && !walking && !dancing) giveTip('walk', q); };
// Haltung: Vergleich mit der eigenen Sitzposition der ersten Sekunden. Bleibt auf dem Gerät.
let base = null, badSince = 0, slouch = false;
function posture(h, v) {
  if (!h.on || !h.box) { badSince = 0; return; }
  const y = h.box.y / v.videoHeight, z = h.box.h / v.videoHeight, now = Date.now();
  if (!base) base = { y, z, n: 0 };
  if (base.n < 60) { base.n++; base.y += (y - base.y) / base.n; base.z += (z - base.z) / base.n; return; }
  const bad = y - base.y > base.z * .4 || z > base.z * 1.35; // Kopf abgesackt oder weit zum Bildschirm gebeugt
  if (!bad) { badSince = 0; slouch = false; base.y += (y - base.y) * .001; base.z += (z - base.z) * .001; } else if (!badSince) badSince = now; else if (now - badSince > 12000) slouch = true;
}
setInterval(tip, 5000);
async function wakeOkta() {
  oktaUi();
  try { const { Bruno } = await import('./bruno.js?v=31'); okta = new Bruno($('oktaC')); } catch (e) { console.warn(e); $('okta').hidden = true; return; }
  oktaUi(); okta.dancing = !!tune;
  setTimeout(() => { if (!S.m.length) line('hello', seat, 'wave'); }, 900);
}

// ---------- Comic-Köpfe auf den Königsfeldern ----------
let kings = store.get('kings') !== false, kingsBad = false;
const kingsUi = () => { $('kings').textContent = kings ? 'Gesichter als Könige: an' : 'Gesichter als Könige: aus'; };
$('kings').onclick = () => { kings = !kings; store.set('kings', kings); kingsUi(); };
kingsUi();
const source = { me: () => cam && $('vMe'), you: () => linked() && you?.cam && (direct() && pc?.connectionState === 'connected' ? $('vYou') : !$('stillYou').hidden && stillIn.videoWidth ? stillIn : null) };
async function kingLoop() {
  let pause = 300;
  try {
    let redraw = false;
    for (const k of ['me', 'you']) {
      const h = heads[k], v = kings && !document.hidden && source[k](), was = h.on;
      if (!v) { h.reset(); if (k === 'me') { base = null; badSince = 0; slouch = false; } }
      else if (!kingsBad) {
        try { await loadHeads(); } catch (e) { console.warn(e); kingsBad = true; setTimeout(() => { kingsBad = false; }, 60000); continue; }
        if (source[k]() !== v) { h.reset(); redraw ||= was; continue; } // inzwischen ausgeschaltet
        if (v === stillIn && h.on && !stillIn.fresh) continue; // gleiches Standbild nicht neu zeichnen
        stillIn.fresh = false;
        const t = performance.now();
        await new Promise(requestAnimationFrame); // die beiden Köpfe nie im selben Bildtakt zeichnen
        if (source[k]() !== v) { h.reset(); redraw ||= was; continue; }
        h.update(v, colorOf(k === 'me' ? seat : other(seat)) === 'w');
        if (k === 'me') posture(h, v);
        pause = Math.max(k === 'me' || pause === 300 ? 90 : pause, (performance.now() - t) * 2.5); // schwache Geräte schonen
      }
      if (h.on !== was) redraw = true;
    }
    if (redraw && !drag) draw();
  } catch (e) { console.warn(e); pause = 2000; }
  setTimeout(kingLoop, pause);
}
kingLoop();

// Nur im Vordergrund: weg vom Brett = Kamera und Mikrofon wirklich aus
let lock = null;
async function visible() {
  if (!seated) return;
  oktaUi(); if (document.hidden) hush();
  if (document.hidden) {
    if (cam) { const t = cam; cam = null; t.stop(); }
    if (mic) { const t = mic; mic = null; t.stop(); }
    push(); return;
  }
  try { lock = await navigator.wakeLock?.request('screen'); } catch { /* nicht nötig */ }
  if (!peer || peer.destroyed) openPeer(); else if (peer.disconnected) { try { peer.reconnect(); } catch { openPeer(); } }
  relays.forEach(c => { if (!c.connected) c.reconnect(); });
  status();
  if (wantCam) await camera(true);
  if (wantMic) await micro(true);
}
document.addEventListener('visibilitychange', visible);
addEventListener('online', drawNet); addEventListener('offline', drawNet);
addEventListener('pagehide', () => { cam?.stop(); mic?.stop(); });

// ---------- Radio (jeder schaltet es für sich) ----------
const SRG = x => `https://stream.srg-ssr.ch/m/${x}/mp3_128`;
const STATIONS = { jazz: { name: 'Jazz', url: SRG('rsj') }, klassik: { name: 'Klassik', url: SRG('rsc_de') }, pop: { name: 'Pop', url: SRG('rsp') } };
let tune = null, station = STATIONS[store.get('sender')] ? store.get('sender') : 'jazz';
function radioUi(t) {
  const n = STATIONS[station].name;
  if (okta) okta.dancing = !!tune;
  $('radio').setAttribute('aria-label', `${n}radio ${tune ? 'ausschalten' : 'einschalten'}`); $('radio').setAttribute('aria-pressed', !!tune);
  $('radioTxt').textContent = t || `${n} ${tune ? 'läuft' : 'aus'}`; $('chan').textContent = 'Sender wechseln';
  for (const b of $('stations').querySelectorAll('button')) b.setAttribute('aria-pressed', !!tune && b.dataset.s === station);
}
function radioOff(t) { const a = tune; tune = null; if (a) { a.onerror = a.onplaying = null; a.pause(); a.removeAttribute('src'); a.load(); } radioUi(t); }
function radioOn(id) {
  station = id; store.set('sender', id); radioSince = Date.now(); setTimeout(status, 0);
  const a = tune || new Audio(); tune = a; // dasselbe Element weiterverwenden: iPhone erlaubt das Umschalten sonst nicht
  a.src = STATIONS[id].url; a.volume = +$('vol').value;
  if (Math.abs(a.volume - $('vol').value) > .01) $('vol').hidden = true; // iPhone und iPad: nur Gerätetasten
  const bad = e => { if (a === tune && station === id && e?.name !== 'AbortError') radioOff('Kein Empfang'); };
  a.onerror = bad; a.onplaying = () => a === tune && radioUi();
  radioUi('Lädt'); a.play().catch(bad);
}
$('vol').value = store.get('vol') ?? 0.4;
$('vol').oninput = () => { if (tune) tune.volume = +$('vol').value; store.set('vol', +$('vol').value); };
$('radio').onclick = () => (tune ? radioOff() : radioOn(station));
$('chan').onclick = () => { const k = Object.keys(STATIONS); radioOn(k[(k.indexOf(station) + 1) % k.length]); };
$('stations').append(...Object.entries(STATIONS).map(([id, x]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.s = id; b.textContent = x.name; b.onclick = () => (tune && station === id ? radioOff() : radioOn(id)); return b; }));
radioUi();

// ---------- Neue Fassung der Seite melden ----------
const tag = async () => { try { const r = await fetch('./?t=' + Date.now(), { cache: 'no-store' }); return r.ok ? (await r.text()).match(/schach\.js\?v=(\d+)/)?.[1] : null; } catch { return null; } };
const firstTag = document.querySelector('script[src*="schach.js"]').src.match(/v=(\d+)/)?.[1];
setInterval(async () => { if (document.hidden) return; const t = await tag(); if (t && +t > +firstTag) $('update').hidden = false; }, 60000);
$('reload').onclick = () => location.reload();

// ---------- Start ----------
function enter() {
  me.name = $('name').value.trim(); store.set('name', me.name);
  const r = valid(store.get('p:' + room)); if (r) { S = r.s; G = r.g; }
  store.set('in:' + room + seat, 1); seated = true; colors = store.get('farben:' + room) || {}; setWorld(store.get('welt:' + room) || 'klassik');
  const c = store.get('c:' + room); chat = Array.isArray(c) ? c : []; chatDraw();
  document.body.classList.remove('lobby'); $('lobby').style.display = 'none'; $('game').hidden = false;
  openPeer(); draw(); drawCams(); visible(); wakeOkta(); relayOpen();
}
$('lobby').onsubmit = e => {
  e.preventDefault();
  if (!$('name').value.trim()) { $('name').value = ''; $('name').reportValidity(); return; }
  if (!room) {
    const c = new FormData($('lobby')).get('c');
    seat = c === 'r' ? (crypto.getRandomValues(new Uint8Array(1))[0] & 1 ? 'a' : 'b') : c;
    room = rnd(16); history.replaceState(null, '', '#' + room + '-' + seat);
  }
  enter();
};
addEventListener('hashchange', () => location.reload());
$('name').value = me.name;
const hash = location.hash.match(/^#([a-z2-9]{16})-([ab])$/);
if (hash) {
  [, room, seat] = hash;
  $('intro').textContent = `Du bist zu einer Partie eingeladen und beginnst mit ${seat === 'a' ? 'Weiß' : 'Schwarz'}.`;
  $('colors').hidden = true; $('start').textContent = 'Ans Brett';
}
draw();
if (hash && me.name && store.get('in:' + room + seat)) enter();
