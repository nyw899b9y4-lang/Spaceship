// Bruno, das entspannte Faultier: eigene 3D-Figur aus einfachen Formen.
import * as T from './vendor/three-0.170.0.module.min.js';

const lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

export class Bruno {
  constructor(canvas, look = {}) { // look: andere Farben und Zubehör, z. B. für Bruna
    this.look = look;
    this.canvas = canvas; this.talkUntil = 0; this.act = ''; this.actAt = -1e6; this.dancing = false; this.on = false; this.v = { lid: .5, mouth: 0, wave: 0, sip: 0, tilt: 0, nod: 0, fat: 0, up: 0, con: 0, neck: 0, red: 0 }; this.neck = this.blush = false; this.conduct = false; this.artist = false; this.wiz = false; this.step = 0; this.dir = 0; this.gait = false; this.bump = false;
    const r = this.r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    const s = this.s = new T.Scene(), c = this.c = new T.PerspectiveCamera(28, 1, .1, 50);
    s.add(new T.HemisphereLight(0xfff4ea, 0x6b2a40, 1.9));
    const key = new T.DirectionalLight(0xffffff, 2.4); key.position.set(-3, 5, 6); s.add(key);
    const rim = new T.DirectionalLight(0xffd166, 1.6); rim.position.set(4, 3, -4); s.add(rim);
    c.position.set(0, 1.2, 9); c.lookAt(0, .1, 0);
    const mat = (color, roughness = .8) => new T.MeshStandardMaterial({ color, roughness });
    const fur = mat(look.fur ?? 0xa99a8c), deep = mat(look.deep ?? 0x7d6c61), light = mat(look.light ?? 0xf0e2d0), patch = mat(look.patch ?? 0x5c4a44), dark = mat(0x22151a, .3), white = mat(0xffffff, .2), bag = mat(0x3f7fb5, .9), bag2 = mat(0x35709f, .9), gold = mat(0xffc94d, .4), claw = mat(0xfff3dc, .5), cupM = mat(0xf26d5b, .35), tea = mat(0x8a4a1f, .3);
    const ball = new T.SphereGeometry(1, 36, 26);
    const add = (p, g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); p.add(o); return o; };
    const grp = (p, x, y, z) => { const o = new T.Group(); o.position.set(x, y, z); p.add(o); return o; };
    const root = this.root = grp(s, 0, 0, 0); root.rotation.y = .12;
    // Sitzsack
    const seat = this.seat = grp(root, 0, 0, 0);
    add(seat, ball, bag, 0, -1.22, -.1, 1.62, .66, 1.2); add(seat, ball, bag2, 0, -.2, -.85, 1.32, 1.25, .78);
    // Körper, zurückgelehnt
    const body = this.body = grp(root, 0, -.36, .5); body.rotation.x = -.16;
    add(body, ball, fur, 0, 0, 0, .98, .98, .74);
    const belly = this.belly = grp(body, 0, -.1, .1); belly.position.set(0, 0, 0); add(belly, ball, light, 0, -.02, .26, .82, .84, .58);
    // Aufschrift auf dem Bauch, folgt der Wölbung
    const tc = document.createElement('canvas'); tc.width = tc.height = 384; const g = tc.getContext('2d');
    g.fillStyle = '#5a1230'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 138px "Arial Rounded MT Bold","Avenir Next",Arial,sans-serif';
    const words = look.text || ['click', 'for', 'joke']; words.forEach((w, i) => g.fillText(w, 192, 190 + (i - (words.length - 1) / 2) * 118, 376));
    const tx = new T.CanvasTexture(tc); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
    add(belly, new T.SphereGeometry(1, 32, 24, Math.PI / 2 - .86, 1.72, Math.PI / 2 - .74, 1.36), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }), 0, -.02, .26, .83, .85, .59);
    // Beine: ausgestreckt, ein Fuß wippt
    this.legs = [];
    this.feet = [-1, 1].map(k => {
      const l = grp(root, k * .72, -1.34, .7); l.rotation.set(1.42, 0, -k * .34); this.legs.push(l);
      add(l, new T.CapsuleGeometry(.25, .62, 6, 18), fur, 0, .35, 0);
      const f = grp(l, 0, .82, 0); add(f, ball, deep, 0, .06, -.06, .27, .2, .33);
      for (const j of [-1, 0, 1]) { const w = add(f, new T.ConeGeometry(.06, .26, 12), claw, j * .14, .1, -.38); w.rotation.x = -1.5; }
      return f;
    });
    // Kopf
    const head = this.head = grp(root, 0, .5, .3);
    add(head, ball, fur, 0, .38, 0, .86, .76, .74);
    add(head, ball, light, 0, .3, .3, .68, .54, .5);
    for (let i = 0; i < 5; i++) { const h = add(head, new T.ConeGeometry(.1, .34, 10), deep, (i - 2) * .11, 1.12 - Math.abs(i - 2) * .03, .12); h.rotation.set(.35, 0, -(i - 2) * .28 - .2); }
    this.eyes = [-1, 1].map(k => {
      const p = add(head, ball, patch, k * .37, .34, .64, .25, .15, .14); p.rotation.set(0, k * .42, k * -.42);
      const e = grp(head, k * .31, .375, .785); e.rotation.y = k * .3; add(e, ball, white, 0, 0, -.01, .115, .115, .06); add(e, ball, dark, 0, -.01, .025, .082, .092, .06); add(e, ball, white, .03, .03, .075, .026);
      const lid = grp(e, 0, 0, 0); const m = add(lid, new T.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), patch, 0, 0, 0, .135, .14, .105);
      if (look.slim) { e.scale.set(1.5, 1.6, 1.15); p.scale.multiplyScalar(1.18); }
      return { lid, m, e };
    });
    add(head, ball, dark, 0, .24, .8, .13, .09, .09);
    const smile = add(head, new T.TorusGeometry(.21, .02, 8, 28, Math.PI * .84), dark, 0, .2, .795); smile.rotation.set(.18, 0, Math.PI * 1.08);
    this.mouth = add(head, ball, dark, 0, .0, .765, .1, .01, .05);
    this.cheeks = [-1, 1].map(k => { const m = new T.MeshStandardMaterial({ color: 0xff5f7a, roughness: .8, transparent: true, opacity: 0 }); return add(head, ball, m, k * .47, .13, .62, .15, .1, .1); });
    if (look.flower) { // Blüte im Haar, Wimpern, Halstuch
      const f = grp(head, .62, .98, .34); for (let i = 0; i < 6; i++) add(f, ball, mat(0xff6f91, .6), Math.cos(i * 1.047) * .15, Math.sin(i * 1.047) * .15, 0, .115, .115, .06); add(f, ball, gold, 0, 0, .05, .09);
      for (const k of [-1, 1]) for (const j of [0, 1, 2]) { const w = add(head, new T.ConeGeometry(.014, .13, 6), dark, k * (.33 + j * .07), .58 - j * .03, .84 - j * .05); w.rotation.z = -k * (.35 + j * .35); }
      const sc = add(root, new T.TorusGeometry(.5, .11, 10, 30), mat(0x2f9e8f, .8), 0, .42, .38); sc.rotation.x = 1.35; sc.scale.y = .8;
    }
    // Kopfhörer
    if (!look.flower) {
    const ph = this.phones = grp(head, 0, 0, 0); const band = add(ph, new T.TorusGeometry(.88, .055, 10, 40, Math.PI), gold, 0, .4, -.02); band.scale.y = .93;
    for (const k of [-1, 1]) { const u = add(ph, new T.CylinderGeometry(.25, .25, .17, 28), gold, k * .88, .36, 0); u.rotation.z = Math.PI / 2; const v = add(ph, new T.CylinderGeometry(.27, .27, .1, 28), dark, k * .8, .36, 0); v.rotation.z = Math.PI / 2; }
    }
    // Arme: Schulter, Ellbogen, Pfote
    this.arms = [-1, 1].map(k => {
      const sh = grp(root, k * (look.slim ? .76 : .92), .1, .3), up = add(sh, new T.CapsuleGeometry(.19, .5, 6, 16), fur, 0, -.32, 0), el = grp(sh, 0, -.66, 0);
      add(el, new T.CapsuleGeometry(.175, .5, 6, 16), fur, 0, -.3, 0); const h = grp(el, 0, -.68, 0); add(h, ball, deep, 0, 0, 0, .19, .18, .18);
      for (const j of [-1, 0, 1]) { const w = add(h, new T.ConeGeometry(.045, .26, 10), claw, j * .1, -.22, .03); w.rotation.x = Math.PI; }
      return { sh, el, h, up };
    });
    // Taktstock in der rechten Pfote
    const rod = this.rod = grp(this.arms[1].h, 0, -.12, .06); add(rod, new T.CylinderGeometry(.018, .035, .62, 10), light, 0, -.3, 0); add(rod, ball, gold, 0, 0, 0, .06); this.tip = mat(0xe36bae, .4); add(rod, ball, this.tip, 0, -.66, 0, .075, .13, .075).visible = false; rod.visible = false;
    const cap = this.cap = grp(head, .1, 1.1, .02); cap.rotation.z = -.2; add(cap, ball, mat(0xb8324a, .8), .06, .06, 0, .78, .2, .7); add(cap, ball, mat(0xb8324a, .8), .06, .28, 0, .05, .1, .05); cap.visible = false;
    // Zauberhut mit Sternen und Zauberstabspitze
    const wh = this.wh = grp(head, .04, 1.02, .02); wh.rotation.z = -.1; const night = mat(0x3b2a86, .6);
    add(wh, new T.CylinderGeometry(1.02, 1.06, .07, 36), night); add(wh, new T.ConeGeometry(.66, 1.08, 32), night, 0, .58); add(wh, new T.CylinderGeometry(.62, .68, .15, 32), gold, 0, .1);
    const sg = new T.OctahedronGeometry(1); for (const [a, y, k] of [[-.4, .42, .1], [.35, .6, .085], [-.05, .78, .07]]) add(wh, sg, gold, Math.sin(a) * (.66 * (1 - y / 1.12)) , y, Math.cos(a) * (.66 * (1 - y / 1.12)) + .02, k, k * 1.4, k * .5);
    wh.visible = false; this.spark = add(rod, sg, new T.MeshBasicMaterial({ color: 0xfff0a8 }), 0, -.68, 0, .13, .2, .13); this.spark.visible = false;
    // Tasse mit Dampf, folgt der rechten Pfote
    const cup = this.cup = grp(root, 0, 0, 0);
    add(cup, new T.CylinderGeometry(.24, .19, .36, 28), cupM); add(cup, new T.CylinderGeometry(.205, .205, .02, 28), tea, 0, .175);
    const ear = add(cup, new T.TorusGeometry(.12, .035, 8, 20), cupM, .27, 0, 0);
    this.steam = [0, 1, 2].map(() => { const m = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }); return add(cup, ball, m, 0, .3, 0, .06); });
    if (look.standing) { this.step = 1; this.v.up = 1; }
    this.frame = this.frame.bind(this); this.p = new T.Vector3();
  }
  // Leerer Sitzsack als Bild, damit er stehen bleibt, während Bruno unterwegs ist
  emptySeat() {
    const keep = this.root.children.map(o => o.visible); this.root.children.forEach(o => { o.visible = o === this.seat; });
    this.r.render(this.s, this.c); const u = this.canvas.toDataURL(); this.root.children.forEach((o, i) => { o.visible = keep[i]; }); return u;
  }
  footAt() { return .5 - new T.Vector3(0, -1.98, .5).project(this.c).y / 2; } // Höhe der Füße im Bild, 0 bis 1
  play(name) { this.act = name; this.actAt = performance.now(); }
  talk(ms) { this.talkUntil = performance.now() + ms; }
  hush() { this.talkUntil = 0; }
  run(on) { if (on === this.on) return; this.on = on; if (on) { this.last = 0; requestAnimationFrame(this.frame); } }
  size(w, h) { this.w = w; this.h = h; this.r.setSize(w, h, false); this.c.aspect = w / h; this.c.position.z = 9.2 * Math.max(1, .95 / (w / h)); this.c.lookAt(.06, .04, 0); this.c.updateProjectionMatrix(); }

  frame(now) {
    if (!this.on) return;
    requestAnimationFrame(this.frame);
    if (now - this.last < 38) return;
    this.last = now;
    const beat50 = Math.floor(Date.now() / 50000); // alle 50 Sekunden, auf beiden Geräten etwa gleichzeitig
    if (this.b50 !== undefined && beat50 !== this.b50 && !this.step && !this.conduct && !calm && now > this.talkUntil) this.play('spin');
    this.b50 = beat50;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
    if (w !== this.w || h !== this.h) this.size(w, h);
    this.pose(now / 1000 * (calm ? .3 : 1), now); this.r.render(this.s, this.c);
  }
  pose(t, now) {
    const a = (now - this.actAt) / 1000, act = a < 3.6 ? this.act : '', v = this.v, ease = (k, to, f = .09) => { v[k] = lerp(v[k], to, f); };
    // Von selbst: alle 20 Sekunden ein Schluck Tee, sonst dösen
    const idleSip = !this.step && !this.conduct && !act && now > this.talkUntil && t % 20 < 3;
    ease('sip', act === 'toast' || idleSip ? 1 : 0, .07); ease('neck', this.neck ? 1 : 0, .07); ease('red', this.blush ? 1 : 0, .05); ease('con', this.conduct ? 1 : 0, .07); ease('wave', this.conduct || act === 'wave' ? 1 : 0, .08);
    ease('lid', act === 'wow' ? 0 : act === 'doze' ? 1 : this.look.slim ? .12 : now < this.talkUntil ? .18 : .34, .12);
    ease('tilt', act === 'doze' ? .3 : act === 'wow' ? -.06 : 0, .06); ease('nod', act === 'nod' ? Math.sin(a * 3.2) * .16 + .1 : 0, .2);
    const say = now < this.talkUntil ? Math.max(0, Math.sin(t * 9) * .6 + Math.sin(t * 5.3) * .4) : 0; ease('mouth', act === 'wow' ? .8 : say, .4);
    // Alle 12 Sekunden und bei jedem Spruch: Bauch wird dick, wackelt und geht wieder zurück
    ease('fat', this.bump ? 1.5 : v.sip < .15 && act !== 'toast' && !idleSip && (t % 12 > 8.6 && t % 12 < 11 || (now < this.talkUntil && a < 2.4)) ? 1 : 0, .1);
    const breath = Math.sin(t * 1.15), beat = this.dancing ? Math.sin(t * Math.PI * 1.7) : 0;
    const fat = v.fat * (1 + Math.sin(t * 7) * .06);
    this.body.scale.set(1 + breath * .012 + fat * .2, 1 + breath * .016 + fat * .03, 1 + breath * .025 + fat * .3);
    if (this.look.slim) { this.body.scale.x *= .8; this.body.scale.z *= .8; }
    this.belly.scale.set(1 + fat * .14, 1 + fat * .12, 1 + fat * .3);
    this.head.position.y = .62 + breath * .018;
    this.head.rotation.set(-.08 + v.nod + v.tilt * .5 + Math.abs(beat) * .05 - v.sip * .06, Math.sin(t * .33) * .16, Math.sin(t * .45) * .05 + v.tilt + beat * .05);
    const blink = t % 5.2 < .3 ? 1 : v.lid;
    for (const e of this.eyes) e.lid.rotation.x = lerp(-1.25, 1.2, blink);
    this.cheeks.forEach(o => { o.material.opacity = v.red * .85; o.visible = v.red > .02; });
    if (this.phones) { const k = v.neck; this.phones.position.set(0, lerp(0, -.5, k) + Math.sin(k * Math.PI) * .12, lerp(0, .5, k)); this.phones.rotation.x = lerp(0, -1.15, k); this.phones.scale.set(1, 1, lerp(1, .9, k)); }
    this.mouth.scale.y = .012 + v.mouth * .075; this.mouth.visible = v.mouth > .08;
    this.feet[0].rotation.x = Math.max(0, this.dancing ? beat : Math.sin(t * .9) * .4) * .3; this.feet[1].rotation.z = Math.sin(t * .7) * .06;
    // Aufstehen und watscheln
    ease('up', this.step ? 1 : 0, .12); this.seat.visible = this.cup.visible = !this.step; this.rod.visible = v.con > .3 || this.artist; this.rod.children[2].visible = this.cap.visible = this.artist; this.wh.visible = this.spark.visible = this.wiz; if (this.wiz) { this.spark.rotation.y = t * 6; this.spark.scale.setScalar(.12 + Math.abs(Math.sin(t * 9)) * .09); } if (v.con > .3) this.cup.visible = false;
    const u = v.up, st = this.gait ? Math.sin(t * 6.5) : 0;
    this.legs.forEach((o, i) => { const k = i ? 1 : -1; o.position.set(k * lerp(.72, .42, u), lerp(-1.34, -1.05, u), lerp(.7, .42, u)); o.rotation.set(lerp(1.42, Math.PI + k * st * .5, u), 0, -k * lerp(.34, .04, u)); });
    this.turn = lerp(this.turn ?? .12, this.dir ? this.dir * .95 : .12, .14);
    // Einmal rundherum auf dem Sitzsack: langsam los, langsam aus
    const sp = act === 'spin' && !this.step ? Math.min(1, a / 3.4) : 0, round = sp * sp * (3 - 2 * sp) * Math.PI * 2;
    this.root.scale.setScalar(1 - Math.sin(sp * Math.PI) * .1); // damit beim Drehen nichts am Rand anstößt
    this.root.rotation.set(this.bump ? .12 : 0, this.turn + round, st * .075 * u); this.root.position.y = Math.abs(st) * .07 * u;
    const [l, r] = this.arms, w = v.wave, q = v.sip, mid = Math.sin(Math.PI * Math.min(1, Math.max(0, w))); // unterwegs nach vorn statt zur Seite
    l.sh.rotation.set(lerp(-.45, -.35, w), 0, lerp(-.62 - fat * .12, -.6, w) + mid * 1.1); l.el.rotation.set(lerp(-.7, -.2, w) - mid * 2, 0, lerp(.3, -2.45 + (this.conduct ? Math.sin(t * Math.PI * 2 / 1.2) * .34 : Math.sin(t * 3.4) * .2), w));
    r.sh.rotation.set(lerp(-.55, -.9, q), 0, lerp(.55, .95, q) + fat * .14); r.el.rotation.set(lerp(-1.1, -2.1, q), 0, lerp(-.35, -.5, q));
    const n = v.con, mc = Math.sin(Math.PI * Math.min(1, Math.max(0, n))), bt = Math.sin(t * Math.PI * 2 / 1.2);
    if (n > .01) { // dirigieren: gespiegelt zum linken Arm, im Takt gegenläufig
      r.sh.rotation.set(lerp(r.sh.rotation.x, -.35, n), 0, lerp(r.sh.rotation.z, .55, n) - mc * 1.1); r.el.rotation.set(lerp(r.el.rotation.x, -.25, n) - mc * 2, 0, lerp(r.el.rotation.z, 2.5 + bt * .34, n));
      this.head.rotation.z += bt * .09 * n; this.root.position.y += Math.abs(bt) * .05 * n;
    }
    this.root.updateMatrixWorld(true); r.h.getWorldPosition(this.p); this.root.worldToLocal(this.p);
    this.cup.position.set(this.p.x - .16, this.p.y + .12, this.p.z + .16); this.cup.rotation.set(-q * .5, 0, 0);
    this.steam.forEach((o, i) => { const u = (t * .35 + i / 3) % 1; o.position.set(Math.sin(u * 5 + i * 2) * .06, .26 + u * .5, 0); o.scale.setScalar(.035 + u * .05); o.material.opacity = .4 * (1 - u) * (1 - q); });
  }
}
