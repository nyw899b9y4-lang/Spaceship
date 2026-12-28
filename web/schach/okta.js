// Okta, die Jazz-Krake: eigene 3D-Figur aus einfachen Formen.
import * as T from './vendor/three-0.170.0.module.min.js';

const SEG = 34, ARMS = 8;
const lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

export class Okta {
  constructor(canvas) {
    this.canvas = canvas; this.talkUntil = 0; this.act = ''; this.actAt = 0; this.dancing = false; this.on = false; this.mood = 0;
    const r = this.r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    const s = this.s = new T.Scene(), c = this.c = new T.PerspectiveCamera(30, 1, .1, 50);
    c.position.set(0, 1, 9.6); c.lookAt(0, .68, 0);
    s.add(new T.HemisphereLight(0xfff1ea, 0x54192d, 1.7));
    const key = new T.DirectionalLight(0xffffff, 2.6); key.position.set(-3, 5, 6); s.add(key);
    const rim = new T.DirectionalLight(0xffd166, 2); rim.position.set(4, 2, -4); s.add(rim);
    const mat = (color, roughness = .45) => new T.MeshStandardMaterial({ color, roughness });
    const skin = mat(0x25b8b2, .35), dark = mat(0x2a0a15, .3), white = mat(0xffffff, .2), hat = mat(0x7d1f3a, .7), gold = mat(0xffd166, .5), pale = mat(0xfff4e8, .4);
    const ball = new T.SphereGeometry(1, 32, 24);
    const add = (p, g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); p.add(o); return o; };
    const body = this.body = new T.Group(); s.add(body);
    const head = this.head = new T.Group(); body.add(head);
    add(head, ball, skin, 0, .75, 0, 1.12, 1.2, 1.02);
    add(head, ball, skin, 0, .02, .05, .92, .62, .86);
    this.eyes = [-1, 1].map(k => {
      const e = new T.Group(); e.position.set(k * .42, .72, .86); head.add(e);
      add(e, ball, white, 0, 0, 0, .33, .38, .2);
      const p = add(e, ball, dark, 0, 0, .16, .16, .19, .08); add(p, ball, white, .3, .4, .8, .32, .3, .3);
      const lid = add(e, ball, skin, 0, .3, .03, .37, .2, .24); lid.tilt = -k * .28;
      return { e, p, lid };
    });
    add(head, ball, mat(0xf08a8a, .6), -.76, .28, .66, .16, .1, .08); add(head, ball, mat(0xf08a8a, .6), .76, .28, .66, .16, .1, .08);
    this.mouth = add(head, ball, dark, 0, .09, .93, .26, .06, .12);
    this.tongue = add(head, ball, mat(0xf26d7d), 0, .03, .98, .13, .03, .1);
    const smile = add(head, new T.TorusGeometry(.34, .035, 10, 28, Math.PI * .8), dark, 0, .4, .99); smile.rotation.x = .12; smile.rotation.z = Math.PI * 1.1; this.smile = smile;
    // Hut mit Goldband
    const h = this.hat = new T.Group(); h.position.set(.12, 1.78, .05); h.rotation.z = -.17; head.add(h);
    add(h, new T.CylinderGeometry(1.02, 1.08, .09, 36), hat);
    add(h, new T.CylinderGeometry(.56, .68, .62, 36), hat, 0, .33);
    add(h, new T.CylinderGeometry(.675, .7, .16, 36), gold, 0, .12);
    // Fliege
    const f = new T.Group(); f.position.set(0, -.42, .84); head.add(f);
    const cone = new T.ConeGeometry(.2, .36, 20);
    add(f, cone, gold, -.18).rotation.z = -Math.PI / 2; add(f, cone, gold, .18).rotation.z = Math.PI / 2; add(f, ball, gold, 0, 0, .05, .09);
    // Arme aus Kugelketten
    this.arms = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), skin, SEG * ARMS); this.arms.frustumCulled = false; body.add(this.arms);
    // Drei Bauern zum Jonglieren
    const prof = [[0, 0], [.2, 0], [.2, .06], [.1, .13], [.07, .3], [.13, .33], [.06, .36], [.13, .46], [.1, .56], [0, .6]].map(p => new T.Vector2(...p));
    const pg = new T.LatheGeometry(prof, 20);
    this.pawns = [pale, dark, pale].map(m => { const o = add(s, pg, m); return o; });
    this.m4 = new T.Matrix4(); this.pt = new T.Vector3();
    this.frame = this.frame.bind(this);
  }
  play(name) { this.act = name; this.actAt = performance.now(); }
  talk(ms) { this.talkUntil = performance.now() + ms; }
  hush() { this.talkUntil = 0; }
  run(on) { if (on === this.on) return; this.on = on; if (on) { this.last = 0; requestAnimationFrame(this.frame); } }

  frame(now) {
    if (!this.on) return;
    requestAnimationFrame(this.frame);
    if (now - this.last < 30) return; // höchstens rund 30 Bilder je Sekunde
    this.last = now;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
    if (w !== this.w || h !== this.h) { this.w = w; this.h = h; this.r.setSize(w, h, false); this.c.aspect = w / h; this.c.position.z = 9.3 * Math.max(1, .8 / (w / h)); this.c.updateProjectionMatrix(); }
    this.pose(now / 1000 * (calm ? .25 : 1), now);
    this.r.render(this.s, this.c);
  }
  pose(t, now) {
    const a = (now - this.actAt) / 1000, act = a < 2.6 ? this.act : '', e = Math.sin(Math.min(1, a / 2.6) * Math.PI), beat = t * Math.PI * 2 * 1.05, dn = this.dancing ? 1 : 0;
    const b = this.body; b.position.set(0, Math.sin(t * 1.7) * .07, 0); b.rotation.set(0, Math.sin(t * .6) * .22, 0); b.scale.setScalar(1);
    this.head.rotation.set(0, 0, Math.sin(t * .9) * .05);
    if (dn) { b.position.x = Math.sin(beat / 2) * .16; b.position.y += Math.abs(Math.sin(beat / 2)) * .14; this.head.rotation.z = Math.sin(beat / 2) * .16; }
    let hatUp = 0, lid = .52, juggle = 1, wave = 0;
    if (act === 'jump') { b.position.y += Math.abs(Math.sin(a * 5)) * .55 * (1 - a / 2.6); hatUp = Math.abs(Math.sin(a * 5)) * .3 * e; }
    if (act === 'spin') b.rotation.y += Math.min(1, a / 1.3) ** .7 * Math.PI * 4;
    if (act === 'shock') { b.position.x += Math.sin(a * 45) * .05 * (1 - a / 2.6); hatUp = .55 * e; lid = .6; juggle = 0; }
    if (act === 'bow') { b.rotation.x = .55 * e; hatUp = .5 * e; wave = 1; }
    if (act === 'faint') { b.rotation.z = -1.35 * Math.min(1, a * 1.6) * (a > 2 ? (2.6 - a) / .6 : 1); b.position.x = -.8 * e; lid = .05; juggle = 0; }
    if (act === 'wave') wave = 1;
    this.hat.position.y = 1.78 + hatUp;
    // Blick, Blinzeln, Mund
    const blink = (t % 3.7) < .13, look = Math.sin(t * .8) * .09;
    for (const { p, lid: l } of this.eyes) { p.position.x = look + .03; p.position.y = act === 'shock' ? 0 : Math.sin(t * 1.3) * .04; p.scale.setScalar(act === 'shock' ? .1 : .16); p.scale.z = .08; l.position.y = blink ? .04 : lid; l.scale.y = blink ? .4 : .07; l.scale.x = blink ? .37 : .25; l.rotation.z = blink ? 0 : l.tilt; }
    const say = now < this.talkUntil ? .5 + .5 * Math.sin(t * 17) * Math.sin(t * 7.3 + 1) : 0;
    this.mouth.scale.y = lerp(this.mouth.scale.y, act === 'shock' ? .24 : .055 + say * .2, .5); this.mouth.scale.x = act === 'shock' ? .16 : .27 - say * .05;
    this.tongue.scale.y = Math.max(.001, this.mouth.scale.y * .4); this.tongue.visible = this.mouth.scale.y > .1; this.mouth.visible = this.mouth.scale.y > .07; this.smile.visible = act !== 'shock';
    // Arme: zwei vorn jonglieren oder winken, sechs wuseln
    let n = 0;
    for (let i = 0; i < ARMS; i++) {
      const up = i < 2, side = i ? 1 : -1, ang = up ? 0 : (i - 2) / 5 * Math.PI * 1.25 - Math.PI * .125;
      for (let k = 0; k < SEG; k++) {
        const u = k / (SEG - 1), wob = Math.sin(t * 2.3 + i * 1.3 - u * 4) * (dn ? .26 : .15) * u;
        if (up) {
          const lift = wave && i ? 1.5 + Math.sin(t * 11) * .16 : .75 + Math.sin(t * 5.2 + (i ? 0 : Math.PI)) * .13 * juggle;
          this.pt.set(side * (.68 + Math.sin(u * 2.2) * .95 + (wave && i ? Math.sin(t * 11) * .22 * u : 0)), -.35 - Math.sin(u * Math.PI) * .45 + u * u * lift, .35 + u * .65);
        } else {
          const out = .55 + u * 1.12, curl = Math.max(0, u - .6) ** 2 * 3.4;
          this.pt.set(Math.cos(ang) * -out + wob, -.42 - Math.sin(Math.min(1, u * 1.25) * Math.PI / 2) * .95 + curl, .2 + Math.sin(ang) * out * .62 + wob * .3);
        }
        const q = lerp(.33, .085, u ** .8);
        this.arms.setMatrixAt(n++, this.m4.makeScale(q, q, q).setPosition(this.pt));
      }
    }
    this.arms.instanceMatrix.needsUpdate = true;
    this.pawns.forEach((o, i) => {
      const v = (t * .62 + i / 3) % 1, x = v < .5 ? lerp(-1.42, 1.42, v * 2) : lerp(1.42, -1.42, v * 2 - 1), y = Math.sin((v % .5) * 2 * Math.PI);
      const show = juggle && !wave && act !== 'spin'; o.scale.setScalar(lerp(o.scale.x, show ? .95 : .001, .25));
      o.position.set(x + b.position.x, .2 + y * (v < .5 ? 2.2 : 1.9) + b.position.y, 1.05); o.rotation.set(t * 3 + i, 0, t * 4 + i);
    });
  }
}
