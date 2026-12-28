// Schachrat: Stockfish rechnet im Hintergrund auf dem eigenen Gerät.
import { Chess } from './vendor/chess-1.4.0.js';
let w = null, busy = Promise.resolve();
const boot = () => w ||= new Promise((ok, no) => {
  const k = new Worker(new URL('vendor/stockfish/stockfish.js', import.meta.url)); const t = setTimeout(() => no(new Error('Schachprogramm startet nicht')), 15000);
  k.onmessage = e => { if (String(e.data).startsWith('uciok')) { clearTimeout(t); ok(k); } }; k.onerror = e => { clearTimeout(t); no(e); }; k.postMessage('uci');
}).catch(e => { w = null; throw e; });
// Wertung in Hundertstel-Bauern aus Sicht dessen, der am Zug ist
export function search(fen, ms) {
  const run = async () => { const k = await boot(); return new Promise((ok, no) => {
    const r = { cp: 0, mate: null, best: null }, t = setTimeout(() => { k.postMessage('stop'); no(new Error('zu langsam')); }, ms + 9000);
    k.onmessage = e => { const l = String(e.data), m = l.match(/score (cp|mate) (-?\d+)/); if (m && !/bound/.test(l)) { if (m[1] === 'cp') { r.cp = +m[2]; r.mate = null; } else { r.mate = +m[2]; r.cp = (+m[2] > 0 ? 1 : -1) * 10000; } } if (l.startsWith('bestmove')) { clearTimeout(t); r.best = l.split(' ')[1]; ok(r); } };
    k.postMessage('position fen ' + fen); k.postMessage('go movetime ' + ms);
  }); };
  return (busy = busy.catch(() => {}).then(run));
}
const DEN = { p: 'den Bauern', n: 'den Springer', b: 'den Läufer', r: 'den Turm', q: 'die Dame', k: 'den König' };
const DEIN = { p: 'deinen Bauern', n: 'deinen Springer', b: 'deinen Läufer', r: 'deinen Turm', q: 'deine Dame', k: 'deinen König' };
const W = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export function lage(cp, mate) { // aus eigener Sicht
  if (mate) return mate > 0 ? `Du kannst in ${mate} ${mate === 1 ? 'Zug' : 'Zügen'} mattsetzen.` : 'Es wird sehr eng für deinen König.';
  return cp > 600 ? 'Du stehst auf Gewinn.' : cp > 250 ? 'Du stehst klar besser.' : cp > 80 ? 'Du stehst etwas besser.' : cp >= -80 ? 'Es ist ausgeglichen.' : cp >= -250 ? 'Du stehst etwas schlechter.' : cp >= -600 ? 'Du liegst zurück, aber da geht noch was.' : 'Es ist schwierig. Kämpfen lohnt sich trotzdem.';
}
export async function advise(fen, opp) {
  const g = new Chess(fen), r = await search(fen, 1300), u = r.best, m = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }), mate = g.isCheckmate(), check = g.inCheck(); g.undo();
  // Was droht das Gegenüber, wenn man nichts täte?
  let threat = '';
  if (!g.inCheck()) {
    const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-';
    try {
      const h = new Chess(p.join(' ')), t = await search(p.join(' '), 500), b = h.move({ from: t.best.slice(0, 2), to: t.best.slice(2, 4), promotion: t.best[4] });
      if (h.isCheckmate()) threat = `Achtung: ${opp} droht Matt auf ${b.to}! `;
      else if (b.captured && t.cp + r.cp > 180 && (W[b.captured] >= 3 || t.cp + r.cp > 300)) threat = `Vorsicht: ${opp} will ${DEIN[b.captured]} auf ${b.to} schlagen. `;
    } catch { /* Stellung ohne sinnvolle Drohung */ }
  }
  const saved = !m.captured && W[m.piece] >= 3 && g.isAttacked(m.from, m.color === 'w' ? 'b' : 'w');
  const why = mate ? 'Das ist Schachmatt!' : r.mate > 0 ? `So erzwingst du Matt in ${r.mate}.` : m.promotion ? 'Der Bauer wird zur Dame.' : m.captured ? `Du schlägst ${DEN[m.captured]}${check ? ' und gibst Schach' : ''}.` : /[kq]/.test(m.flags) ? 'Rochade: Dein König kommt in Sicherheit.' : check ? 'Du gibst Schach und bestimmst, was passiert.' : saved ? 'So bringst du die angegriffene Figur in Sicherheit.' : threat ? 'Das hält die Drohung auf.' : W[m.piece] === 3 && /[18]$/.test(m.from) ? 'Eine Figur mehr im Spiel.' : 'Das macht deine Stellung am stärksten.';
  return { from: m.from, to: m.to, promo: m.promotion || '', first: `${threat}${lage(r.cp, r.mate)} Schau dir mal ${DEIN[m.piece]} auf ${m.from} an.`, full: `${threat}Zieh ${DEN[m.piece]} von ${m.from} nach ${m.to}. ${why}` };
}
export async function judge(fen) { const r = await search(fen, 900), s = fen.split(' ')[1] === 'w' ? 1 : -1; return { cp: r.cp * s, mate: r.mate && r.mate * s }; } // aus Sicht von Weiß
