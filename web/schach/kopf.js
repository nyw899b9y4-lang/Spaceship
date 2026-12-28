// Kopf aus einem Kamerabild lösen und als Comic zeichnen. Läuft ganz im Browser.
const V = new URL('vendor/mediapipe/', import.meta.url).href;
const N = 144, OUT = 192;
let loading = null, det = null, seg = null;
const mk = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
// Immer im Arbeitsspeicher zeichnen: Safari führt GPU-Zeichnungen verzögert aus und kann dabei Bilder vertauschen
const ctx = c => c.getContext('2d', { willReadFrequently: true });

export function load() {
  return loading ||= (async () => {
    const { FaceDetector, ImageSegmenter } = await import(V + 'vision_bundle.js');
    const files = { wasmLoaderPath: V + 'vision_wasm_internal.js', wasmBinaryPath: V + 'vision_wasm_internal.wasm' };
    const base = f => ({ baseOptions: { modelAssetPath: V + f, delegate: 'CPU' }, runningMode: 'IMAGE' });
    det = await FaceDetector.createFromOptions(files, { ...base('face.tflite'), minDetectionConfidence: .55 });
    seg = await ImageSegmenter.createFromOptions(files, { ...base('seg.tflite'), outputConfidenceMasks: true, outputCategoryMask: false });
  })().catch(e => { loading = null; throw e; });
}

const blur = (a, r) => { // Mittelwert-Weichzeichner, zwei Durchgänge
  const t = new Float32Array(a.length), o = new Float32Array(a.length), n = 2 * r + 1, cl = v => (v < 0 ? 0 : v >= N ? N - 1 : v);
  for (let y = 0; y < N; y++) { let s = 0; for (let k = -r; k <= r; k++) s += a[y * N + cl(k)]; for (let x = 0; x < N; x++) { t[y * N + x] = s / n; s += a[y * N + cl(x + r + 1)] - a[y * N + cl(x - r)]; } }
  for (let x = 0; x < N; x++) { let s = 0; for (let k = -r; k <= r; k++) s += t[cl(k) * N + x]; for (let y = 0; y < N; y++) { o[y * N + x] = s / n; s += t[cl(y + r + 1) * N + x] - t[cl(y - r) * N + x]; } }
  return o;
};

// Farbwelten von dunkel nach hell; mix = wie stark sie das Kamerabild überdecken
const pal = (mix, ...c) => ({ mix, c: c.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), light: c[3], strong: c[2] });
export const STYLES = {
  comic: null,
  pop: pal(.92, '#2a0a15', '#d81e5b', '#ff8c42', '#ffe45e', '#fffbe8'),
  blau: pal(.9, '#0b1d3a', '#1f4e8c', '#4f8fc9', '#a9d3ee', '#f3faff'),
  gold: pal(.88, '#2b1608', '#7a4410', '#c98a1b', '#f3c84b', '#fff6cf'),
  rosa: pal(.9, '#23143a', '#6b3fa0', '#e36bae', '#ffc2d9', '#fff3f6'),
  blatt: pal(.86, '#10241b', '#1f6f50', '#58b368', '#c9e265', '#fbffe6'),
  sepia: pal(.94, '#1c1512', '#5b4636', '#a98f74', '#e3d3ba', '#fffaf0'),
};

export class Head {
  constructor() {
    // eigene Flächen je Kopf, damit sich die beiden Gesichter nie vermischen
    this.c = { full: mk(320, 240), zoom: mk(256), crop: mk(N), head: mk(N), sil: [mk(N), mk(N)] };
    this.canvas = mk(OUT); this.style = null; this.on = false; this.reset(); }
  reset() { this.box = null; this.seen = 0; this.tone = null; this.mask = null; this.on = false; }

  // true, wenn ein Kopf gezeichnet wurde
  update(video, white) {
    const { full, zoom, crop } = this.c;
    const vw = video.videoWidth, vh = video.videoHeight;
    if (!vw || !det || !seg) return false;
    full.width = 320; full.height = Math.round(320 * vh / vw);
    ctx(full).drawImage(video, 0, 0, full.width, full.height);
    const k = vw / 320;
    const best = det.detect(full).detections.map(d => d.boundingBox).sort((a, b) => b.width - a.width)[0];
    const now = performance.now();
    if (!best) { if (now - this.seen > 1500) this.reset(); return this.on; }
    this.seen = now;
    const b = { x: (best.originX + best.width / 2) * k, y: (best.originY + best.height / 2) * k, h: best.height * k }, o = this.box;
    const jump = !o || Math.hypot(b.x - o.x, b.y - o.y) > b.h * .6, f = jump ? 1 : .45;
    this.box = jump ? b : { x: o.x + (b.x - o.x) * f, y: o.y + (b.y - o.y) * f, h: o.h + (b.h - o.h) * .3 };
    if (jump) this.mask = null;
    const { x: cx, y: cy, h } = this.box;

    // Freistellen: Person im Umfeld des Gesichts
    const zs = h * 3.2, zx = cx - zs / 2, zy = cy - zs * .52, zc = ctx(zoom);
    zc.fillStyle = '#777'; zc.fillRect(0, 0, 256, 256); zc.drawImage(video, zx, zy, zs, zs, 0, 0, 256, 256);
    const r = seg.segment(zoom), M = r.confidenceMasks[0], ma = M.getAsFloat32Array(), mw = M.width, mh = M.height;
    const cs = h * 2.1, x0 = cx - cs / 2, y0 = cy - h * 1.32, cc = ctx(crop);
    cc.fillStyle = '#777'; cc.fillRect(0, 0, N, N); cc.drawImage(video, x0, y0, cs, cs, 0, 0, N, N);
    let A = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const px = x0 + (x + .5) / N * cs, py = y0 + (y + .5) / N * cs;
      const mx = Math.min(mw - 1, Math.max(0, (px - zx) / zs * mw | 0)), my = Math.min(mh - 1, Math.max(0, (py - zy) / zs * mh | 0));
      const dx = Math.abs(px - cx) / h, dy = (py - cy) / h; // Kinnlinie statt Hals und Schultern
      const t = (dy - .1) / .48, lim = dy < .1 ? .98 : t < 1 ? .5 * Math.sqrt(1 - t * t) + .48 * Math.max(0, 1 - (dy - .1) / .3) ** 1.5 : 0;
      A[y * N + x] = dx < lim ? ma[my * mw + mx] : 0;
    }
    r.close?.();
    A = blur(A, 2);
    if (this.mask) for (let i = 0; i < A.length; i++) A[i] = A[i] * .6 + this.mask[i] * .4;
    this.mask = A;
    this.comic(cc.getImageData(0, 0, N, N), A);
    this.compose(white, A);
    return this.on = true;
  }

  comic(img, A) {
    const d = img.data, n = N * N, L = new Float32Array(n);
    for (let i = 0; i < n; i++) L[i] = .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2];
    // Helligkeit an das Gesicht anpassen, ruhig über die Zeit
    const hist = new Uint32Array(256); let cnt = 0;
    for (let i = 0; i < n; i += 2) if (A[i] > .6) { hist[L[i] | 0]++; cnt++; }
    const pc = q => { let s = 0; for (let i = 0; i < 256; i++) if ((s += hist[i]) >= q * cnt) return i; return 255; };
    let lo = pc(.03), hi = Math.max(pc(.96), lo + 50);
    if (this.tone) { lo = this.tone[0] * .85 + lo * .15; hi = this.tone[1] * .85 + hi * .15; }
    this.tone = [lo, hi];
    // Kuwahara: glatte Farbflächen mit klaren Kanten
    const R = 5, out = new Float32Array(n * 3), cl = v => (v < 0 ? 0 : v >= N ? N - 1 : v);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x; if (A[i] < .1) continue;
      let bv = 1e9, br = 0, bg = 0, bb = 0;
      for (let q = 0; q < 4; q++) {
        const sx = q & 1 ? 0 : -R, sy = q & 2 ? 0 : -R; let s = 0, s2 = 0, r = 0, g = 0, b = 0;
        for (let v = 0; v <= R; v++) for (let u = 0; u <= R; u++) { const j = cl(y + sy + v) * N + cl(x + sx + u), l = L[j]; s += l; s2 += l * l; r += d[j * 4]; g += d[j * 4 + 1]; b += d[j * 4 + 2]; }
        const m = (R + 1) ** 2, va = s2 / m - (s / m) ** 2; if (va < bv) { bv = va; br = r / m; bg = g / m; bb = b / m; }
      }
      out[i * 3] = br; out[i * 3 + 1] = bg; out[i * 3 + 2] = bb;
    }
    // Tuschelinien aus dem Unterschied zweier Weichzeichnungen
    const G1 = blur(blur(L, 1), 1), G2 = blur(blur(L, 4), 3), S = hi - lo, steps = 4, st = this.style;
    for (let c = 0; c < 3; c++) { const ch = new Float32Array(n); for (let i = 0; i < n; i++) ch[i] = out[i * 3 + c]; const sm = blur(ch, 2); for (let i = 0; i < n; i++) if (A[i] > .6) out[i * 3 + c] = sm[i]; } // größere, ruhigere Flächen
    for (let i = 0; i < n; i++) {
      const r = out[i * 3], g = out[i * 3 + 1], b = out[i * 3 + 2], l = Math.max(1, .3 * r + .59 * g + .11 * b);
      const t = Math.min(1, Math.max(0, (l - lo) / S)) ** .85 * steps, fl = Math.floor(t), e = Math.min(1, Math.max(0, (t - fl - .5) * 9 + .5));
      const q = 34 + (fl + e) / steps * 214, sat = 1.6, line = Math.min(1, Math.max(0, ((G2[i] - G1[i]) / S - .05) * 16));
      const ink = [42, 10, 21];
      for (let c = 0; c < 3; c++) { let v = Math.min(255, Math.max(0, q + (out[i * 3 + c] - l) * sat * Math.min(1.6, q / l)));
        if (st) { const w = Math.min(3.999, (fl + e) / steps * 4), j = w | 0; v += (st.c[j][c] + (st.c[j + 1][c] - st.c[j][c]) * (w - j) - v) * st.mix; } d[i * 4 + c] = v * (1 - line) + ink[c] * line; }
      d[i * 4 + 3] = 255 * Math.min(1, Math.max(0, (A[i] - .42) * 7));
    }
    ctx(this.c.head).putImageData(img, 0, 0);
  }

  compose(white, A) {
    const { head } = this.c, g = ctx(this.canvas), ink = '#33101c', pale = '#fffaf6', z = OUT / N, S = OUT * .9, ox = (OUT - S) / 2, oy = OUT - S + 4;
    let x1 = N, x2 = 0, y1 = N, xs = 0, c = 0; // Lage des Kopfes
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (A[y * N + x] > .5) { if (y < y1) y1 = y; if (x < x1) x1 = x; if (x > x2) x2 = x; }
    for (let y = y1; y < Math.min(N, y1 + 10); y++) for (let x = 0; x < N; x++) if (A[y * N + x] > .5) { xs += x; c++; }
    g.clearRect(0, 0, OUT, OUT); if (!c) return;
    const ring = (col, w, sil) => { const s = ctx(sil); s.globalCompositeOperation = 'copy'; s.drawImage(head, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = col; s.fillRect(0, 0, N, N); for (let a = 0; a < 16; a++) g.drawImage(sil, ox + Math.cos(a * Math.PI / 8) * w, oy + Math.sin(a * Math.PI / 8) * w, S, S); };
    ring(white ? ink : pale, 8, this.c.sil[0]); ring(white ? pale : ink, 5, this.c.sil[1]);
    g.drawImage(head, ox, oy, S, S);
    // Krone in der Farbe der Seite
    const kx = ox + xs / c * S / N, ky = Math.max(44, oy + y1 * S / N + 14), w = Math.min(78, (x2 - x1) * S / N * .62), hh = 40;
    g.save(); g.translate(kx, ky); g.beginPath();
    g.moveTo(-w / 2, 0); g.lineTo(-w / 2 - 5, -hh * .72); g.lineTo(-w / 4, -hh * .36); g.lineTo(0, -hh); g.lineTo(w / 4, -hh * .36); g.lineTo(w / 2 + 5, -hh * .72); g.lineTo(w / 2, 0); g.quadraticCurveTo(0, 7, -w / 2, 0); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = white ? ink : pale; g.stroke(); g.fillStyle = white ? pale : ink; g.fill();
    g.lineWidth = 3; g.strokeStyle = '#ffd166'; g.beginPath(); g.moveTo(-w / 2 + 4, -7); g.quadraticCurveTo(0, 0, w / 2 - 4, -7); g.stroke(); g.restore();
  }
}
