// The bay: the Wazuh lab drawn as islands. SIEM01 is the lighthouse, DC01 the pagoda, the 54 houses are the domain's 54 users.
import * as T from './lib/three.module.min.js';
import {Reflector} from './lib/Reflector.js';

let seed = 7;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const {sin, cos, PI, min, max, hypot, abs, floor} = Math, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ease = x => x * x * (3 - 2 * x), lerp = (a, b, t) => a + (b - a) * t;
const C = h => new T.Color(h), V = (x, y, z) => new T.Vector3(x, y, z);

// ---------- geometry helpers: everything solid is merged into one vertex-coloured mesh
const pos = [], col = [], m4 = new T.Matrix4(), q4 = new T.Quaternion(), eu = new T.Euler();
const mat = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), V(sx, sy, sz));
const put = (g, color, m, base) => {
  const n = g.index ? g.toNonIndexed() : g.clone(); n.applyMatrix4(base ? m4.multiplyMatrices(base, m) : m);
  const p = n.attributes.position.array, c = C(color);
  for (let i = 0; i < p.length; i += 9) {
    const k = rnd(.93, 1.07);
    for (let j = 0; j < 9; j++) pos.push(p[i + j]);
    for (let j = 0; j < 3; j++) col.push(c.r * k, c.g * k, c.b * k);
  }
};
const box = new T.BoxGeometry(1, 1, 1), cyl = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n), cone = (r, h, n) => new T.ConeGeometry(r, h, n);
const prism = (() => { // gabled roof, 1x1x1, ridge along x
  const g = new T.BufferGeometry(), a = [-.5, 0, .5], b = [.5, 0, .5], c = [.5, 0, -.5], d = [-.5, 0, -.5], e = [-.5, 1, 0], f = [.5, 1, 0];
  g.setAttribute('position', new T.Float32BufferAttribute([a, b, f, a, f, e, c, d, e, c, e, f, b, c, f, d, a, e, a, d, c, a, c, b].flat(), 3)); return g;
})();
const roof = (() => { // square roof with lifted corners, for the pagoda and the gate
  const n = 8, p = [], at = (s, i, j) => {
    const r = i / 4, u = (j / n) * 2 - 1, h = 1 - Math.pow(r, .62) + (r > .5 ? Math.pow(abs(u), 4) * (r - .5) * .55 : 0), k = r * (1 + .08 * Math.pow(abs(u), 4) * r);
    const x = u * k, z = k, a = s * PI / 2; return [x * cos(a) + z * sin(a), h, -x * sin(a) + z * cos(a)];
  };
  for (let s = 0; s < 4; s++) for (let i = 0; i < 4; i++) for (let j = 0; j < n; j++) {
    const a = at(s, i, j), b = at(s, i + 1, j), c = at(s, i + 1, j + 1), d = at(s, i, j + 1); p.push(...a, ...b, ...c, ...a, ...c, ...d, ...c, ...b, ...a, ...d, ...c, ...a);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); return g;
})();

// ---------- lights that glow: soft additive points
const glow = {p: [], c: [], s: [], k: []}; // k: 0 steady, 1 town window, 2 pagoda, 3 attacker
const lamp = (x, y, z, color, size, kind = 0) => { const c = C(color); glow.p.push(x, y, z); glow.c.push(c.r, c.g, c.b); glow.s.push(size); glow.k.push(kind); };

// ---------- islands
const noise = (x, z) => sin(x * .9 + 1.7) * cos(z * 1.1 - .6) * .5 + sin(x * 2.3 - z * 1.9) * .28 + cos(x * 4.1 + z * 3.7) * .12;
const isle = (cx, cz, R, H, opt = {}) => {
  const h = (x, z) => {
    const dx = x - cx, dz = z - cz, a = Math.atan2(dz, dx), r = hypot(dx, dz) / (R * (1 + .1 * sin(a * 3 + cx) + .06 * sin(a * 5 + cz)));
    if (r > 1.12) return -1.6;
    const edge = clamp((1.02 - r) / (opt.cliff || .16)), top = H * (opt.flat ? 1 : Math.pow(max(0, 1 - r * r), .8) * .75 + .25);
    return lerp(-1.6, top + noise(x, z) * (opt.rough || .16), ease(edge));
  };
  const rings = 34, seg = R > 8 ? 110 : 64, P = [], grass = opt.grass || '#4d6b45';
  for (let i = 0; i <= rings; i++) for (let j = 0; j < seg; j++) {
    const r = Math.pow(i / rings, .7) * R * 1.2, a = j / seg * TAU, x = cx + cos(a) * r, z = cz + sin(a) * r; P.push([x, h(x, z), z]);
  }
  const tri = (a, b, c) => {
    const n = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(V(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize(), y = (a[1] + b[1] + c[1]) / 3;
    const k = C(y < .22 ? opt.sand || '#cdb58a' : n.y < .72 ? opt.rock || '#76706a' : grass), v = rnd(.9, 1.1);
    for (const p of [a, b, c]) { pos.push(...p); col.push(k.r * v, k.g * v, k.b * v); }
  };
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
    const a = P[i * seg + j], b = P[(i + 1) * seg + j], c = P[(i + 1) * seg + (j + 1) % seg], d = P[i * seg + (j + 1) % seg];
    if (i) tri(a, d, b); tri(d, c, b);
  }
  return h;
};
const tree = (x, y, z, s) => {
  put(cyl(.05, .08, .5, 5), '#5a4636', mat(x, y + .2 * s, z, 0, s));
  const g = new T.IcosahedronGeometry(.42, 0); put(g, rnd() > .5 ? '#3f6a48' : '#557a45', mat(x, y + .75 * s, z, rnd(0, 6), s, s * 1.15, s)); put(g, '#6a8d50', mat(x + .16 * s, y + 1.05 * s, z, rnd(0, 6), s * .62));
};

// places in the world
export const at = {soc: [9, 0, 9], fw: [2, 0, -5], corp: [-3, 0, -25], dmz: [18, 0, -17], kali: [-23, 0, 1]};

// SOC island and lighthouse (SIEM01) with the keeper's house (SOAR01)
const LH = V(9.6, 0, 8.6);
{
  const h = isle(9, 9, 4.6, 1.5, {rough: .2, cliff: .3}); LH.y = h(LH.x, LH.z) - .1;
  const b = mat(LH.x, LH.y, LH.z), n = 20, r = y => 1.02 - y * .075 + .28 * Math.pow(max(0, 1 - y / 1.6), 2);
  put(cyl(1.5, 1.65, .5, n), '#8f8a80', mat(0, .2, 0), b);
  const H = 6.6, bands = 6;
  for (let i = 0; i < bands; i++) { const y0 = .4 + i * (H - .4) / bands, y1 = .4 + (i + 1) * (H - .4) / bands; put(cyl(r(y1), r(y0), y1 - y0, n), i % 2 ? '#c8412f' : '#f3ead8', mat(0, (y0 + y1) / 2, 0), b); }
  put(cyl(.92, .6, .34, n), '#efe3cc', mat(0, H + .12, 0), b); put(cyl(.98, .98, .08, n), '#3a3f42', mat(0, H + .32, 0), b);
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; put(box, '#3a3f42', mat(cos(a) * .92, H + .52, sin(a) * .92, 0, .035, .4, .035), b); }
  put(new T.TorusGeometry(.92, .025, 4, 28), '#3a3f42', mat(0, H + .72, 0, 0, 1, 1, 1, PI / 2), b);
  put(cyl(.46, .46, .14, 12), '#c8412f', mat(0, H + .42, 0), b); put(cyl(.52, .52, .1, 12), '#3a3f42', mat(0, H + 1.4, 0), b);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; put(box, '#3a3f42', mat(cos(a) * .43, H + .92, sin(a) * .43, 0, .04, .95, .04), b); }
  put(cone(.62, .55, 12), '#c8412f', mat(0, H + 1.7, 0), b); put(new T.SphereGeometry(.09, 8, 6), '#e8c27a', mat(0, H + 2.02, 0), b);
  for (const [y, a] of [[2, .9], [3.7, .5], [5.2, 1]]) { const R = r(y) - .02; put(box, '#ffcf7d', mat(sin(a) * R, y, cos(a) * R, a, .2, .34, .1), b); lamp(LH.x + sin(a) * (R + .1), LH.y + y, LH.z + cos(a) * (R + .1), '#ffb452', 1, 0); }
  put(box, '#6d4a32', mat(sin(.7) * 1.1, .75, cos(.7) * 1.1, .7, .5, .95, .2), b);
  // keeper's house
  const kx = 7, kz = 10.4, y = h(kx, kz) - .1, k = mat(kx, y, kz, -.35);
  put(box, '#eab95a', mat(0, .55, 0, 0, 1.9, 1.1, 1.2), k); put(prism, '#b4512f', mat(0, 1.08, 0, 0, 2.25, .75, 1.6), k); put(box, '#8a5a3a', mat(.55, 1.6, 0, 0, .25, .7, .25), k);
  for (const x of [-.55, .1]) { put(box, '#ffd58a', mat(x, .62, .61, 0, .3, .38, .04), k); const w = V(x, .62, .75).applyMatrix4(k); lamp(w.x, w.y, w.z, '#ffb452', 1.5); }
  put(box, '#5a3a28', mat(.65, .42, .61, 0, .32, .8, .04), k);
  for (const [x, z, s] of [[11.9, 10.7, 1], [12, 7.4, 1.1], [7.4, 7, .9], [6, 9.2, .8], [9.4, 12, .7]]) tree(x, h(x, z) - .1, z, s);
  for (let i = 0; i < 6; i++) put(box, '#7b5b40', mat(5.4 - i * .42, .42, 11.4 + i * .3, .6, .38, .08, .9)); // jetty
  for (let i = 0; i < 3; i++) put(cyl(.07, .07, 1.6, 5), '#5a4636', mat(5 - i * .85, 0, 11.4 + i * .62));
  lamp(3.4, 1.2, 12.9, '#ffb452', 1.4); put(cyl(.04, .04, 1, 4), '#3a3f42', mat(3.4, .75, 12.9));
}

// CORP: 54 houses around the pagoda (DC01)
const houses = [], DC = V(-3, 0, -25);
{
  const h = isle(-3, -25, 12.5, 4.4, {rough: .22}); DC.y = h(-3, -25) - .25;
  const walls = ['#eab95a', '#e0a548', '#f0cf8a', '#efe0c2', '#d99a52'], roofs = ['#a8482c', '#b9583a', '#8f4530'];
  for (let i = 0, k = 0; houses.length < 54; k++) {
    const r = 3.6 + 7.1 * Math.sqrt((k + .5) / 60), a = k * 2.39996 + .4, x = -3 + cos(a) * r, z = -25 + sin(a) * r, y = h(x, z); if (y < .55) continue;
    const s = rnd(.72, 1.02), ry = Math.atan2(x + 3, z + 25) + rnd(-.3, .3), two = rnd() > .6 ? 1.55 : 1, b = mat(x, y - .16, z, ry, s);
    put(box, walls[floor(rnd(0, 5))], mat(0, .4 * two, 0, 0, 1.05, .9 * two, .85), b); put(prism, roofs[floor(rnd(0, 3))], mat(0, .84 * two, 0, 0, 1.32, .55, 1.2), b);
    const win = []; for (let f = 0; f < (two > 1 ? 2 : 1); f++) for (const wx of [-.27, .27]) win.push(m4.multiplyMatrices(b, mat(wx, .46 + f * .62, .435, 0, .24, .3, .03)).clone());
    const g = V(0, .5 * two, .62).applyMatrix4(b); lamp(g.x, g.y, g.z, '#ffa544', 1.9 * s, 1 + (i * .618 % 1) * .4); houses.push({win, p: V(x, y, z), i: i++});
  }
  const b = mat(DC.x, DC.y, DC.z, .12); // pagoda, five tiers
  put(cyl(2.5, 2.8, .6, 4), '#8c8478', mat(0, .2, 0, PI / 4), b); let y = .5;
  for (let i = 0; i < 5; i++) {
    const w = 1.42 - i * .2, t = 1.05 - i * .09; put(box, '#b5402b', mat(0, y + t / 2, 0, 0, w * 1.25, t, w * 1.25), b);
    for (const [px, pz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) put(cyl(.06, .06, t, 5), '#e8c27a', mat(px * w * .7, y + t / 2, pz * w * .7), b);
    put(roof, '#3c4a4c', mat(0, y + t - .06, 0, 0, w * 1.18, .55, w * 1.18), b);
    for (const a of [0, 1, 2, 3]) { const g = V(sin(a * PI / 2) * (w * .63 + .08), y + t * .45, cos(a * PI / 2) * (w * .63 + .08)); put(box, '#ffd58a', mat(g.x, g.y, g.z, a * PI / 2, w * .5, t * .5, .05), b); g.applyMatrix4(b); if (a !== 2) lamp(g.x, g.y, g.z, '#ffa544', 2.6 - i * .3, 2); }
    y += t + .28;
  }
  put(cone(.12, 1.3, 6), '#e8c27a', mat(0, y + .6, 0), b);
  for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), r = rnd(9.4, 11.6), x = -3 + cos(a) * r, z = -25 + sin(a) * r, y = h(x, z); if (y > .5) tree(x, y - .1, z, rnd(.8, 1.3)); }
  for (let i = 0; i < 9; i++) lamp(-9 + i * 1.6, 1.1, -12.9 - abs(i - 4) * .12, '#ffb452', 1.5); // harbour lights
  put(box, '#8c8478', mat(-2.6, .32, -13.1, 0, 14, .5, .9));
}

// FW01: the stone gate every packet goes through
{
  const h = isle(2, -5, 3.1, .75, {flat: 1, rough: .08}); const b = mat(2, .55, -5, -.25);
  for (const s of [-1, 1]) { put(box, '#9a8d78', mat(s * 1.45, 1, 0, 0, 1.3, 2.4, 1.5), b); put(box, '#857a68', mat(s * 1.45, .1, 0, 0, 1.5, .5, 1.7), b); lamp(...V(s * .95, 1.35, .95).applyMatrix4(b).toArray(), '#ff9b40', 1.6); put(new T.SphereGeometry(.13, 8, 6), '#ffb765', mat(s * .95, 1.35, .86), b); }
  put(box, '#9a8d78', mat(0, 2.05, 0, 0, 4.2, .7, 1.5), b); for (let i = 0; i < 8; i++) put(box, '#a89b84', mat(-1.9 + i * .543, 2.5, .68, 0, .3, .28, .14), b);
  put(box, '#b5402b', mat(0, 2.95, 0, 0, 2.1, .8, .95), b); put(roof, '#3c4a4c', mat(0, 3.3, 0, 0, 1.55, .75, .95), b);
  for (const x of [-.55, 0, .55]) { put(box, '#ffd58a', mat(x, 2.95, .49, 0, .28, .4, .04), b); lamp(...V(x, 2.95, .6).applyMatrix4(b).toArray(), '#ffa544', 1.3); }
  tree(4.2, h(4.2, -5.6) - .05, -5.6, .9); tree(-.2, h(-.2, -6.2) - .05, -6.2, .8);
}
// bridges from the gate to each zone
const bridge = (a, b, arches) => {
  const A = V(...a), B = V(...b), L = A.distanceTo(B), ry = Math.atan2(B.x - A.x, B.z - A.z), n = arches * 6;
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = .62 + sin(t * PI) * .7, p = A.clone().lerp(B, t); put(box, '#8d826f', mat(p.x, y, p.z, ry, .95, .2, L / n * 1.08)); for (const s of [-1, 1]) if (i % 2) put(box, '#a89b84', mat(p.x + cos(ry) * .44 * s, y + .22, p.z - sin(ry) * .44 * s, ry, .08, .3, .08)); }
  for (let i = 1; i < arches; i++) { const p = A.clone().lerp(B, i / arches), y = .5 + sin(i / arches * PI) * .7; put(box, '#7b715f', mat(p.x, y / 2 - .4, p.z, ry, .7, y + .9, .5)); lamp(p.x, y + .75, p.z, '#ffb452', 1.1); }
};
bridge([1, .6, -7.6], [-1.6, .6, -13], 4); bridge([4.3, .6, -6.7], [14.6, .6, -14.6], 7); bridge([3.6, .6, -2.8], [6.8, .6, 5.3], 5);

// DMZ: harbour market on stilts (WEB01)
{
  const h = isle(18, -17, 4.2, .8, {flat: 1, rough: .1}), b = mat(17.6, .7, -16.6, -.5);
  put(box, '#5f7f86', mat(0, .75, 0, 0, 3.4, 1.4, 2), b); put(prism, '#c96a3a', mat(0, 1.42, 0, 0, 3.9, 1, 2.6), b); put(box, '#eab95a', mat(-.9, .55, 1.25, 0, 1.3, .9, .7), b); put(prism, '#a8482c', mat(-.9, 1, 1.25, 0, 1.5, .4, 1.05), b);
  for (const x of [-1.2, 0, 1.1]) { put(box, '#ffd58a', mat(x, .85, 1.62 - (x > -1 ? .6 : 0), 0, .42, .45, .05), b); lamp(...V(x, .85, 1.75 - (x > -1 ? .6 : 0)).applyMatrix4(b).toArray(), '#ffa544', 2); }
  for (let i = 0; i < 7; i++) lamp(14.4 + i * .85, 1.7 - sin(i / 6 * PI) * .35, -13.6 - i * .16, ['#ff8a4a', '#ffd06a', '#ffb452'][i % 3], 1);
  for (const [x, z] of [[20.4, -18], [19.8, -14.9], [16, -19.4]]) tree(x, h(x, z) - .05, z, 1);
}

// ATTACK: black rocks with one red lantern (KALI01)
{
  isle(-23, 1, 3.4, .7, {rough: .5, grass: '#3a3638', rock: '#2c2a2e', sand: '#353136'});
  for (const [x, z, s, ht] of [[-23.6, .4, 1.5, 4.6], [-22, 1.6, 1.1, 3], [-24.6, 1.9, 1, 2.3], [-22.6, -.7, .9, 2], [-25, .1, .8, 3.1]]) put(cone(s, ht, 5), '#34303a', mat(x, ht / 2 - .2, z, rnd(0, 6), 1, 1, 1, rnd(-.1, .1), rnd(-.1, .1)));
  lamp(-22.1, 2.1, 2.7, '#ff2d1a', 3.4, 3); put(new T.SphereGeometry(.16, 8, 6), '#ff5a40', mat(-22.1, 2.1, 2.65));
}

// limestone karsts, far to near
const karst = (x, z, r, h, tint) => {
  const far = tint > .3, nr = far ? 11 : 20, nh = far ? 9 : 17, o = rnd(0, 99), lean = rnd(-.14, .14), P = [], prof = y => Math.pow(max(0, 1 - Math.pow(y, 2.7)), .62) * (.8 + .2 * (1 - y)) * (1 - .13 * Math.exp(-Math.pow((y - .02) * 16, 2)));
  for (let i = 0; i <= nh; i++) for (let j = 0; j < nr; j++) {
    const y = i / nh, a = j / nr * TAU, k = prof(y) * (1 + .13 * sin(a * 2 + o) + .09 * sin(a * 5 + o * 2 + y * 2) + .05 * sin(a * 9 + o) * (1 - y) + .05 * sin(y * 21 + a * 2 + o));
    P.push(V(x + (cos(a) * k + lean * y * y) * r, -.6 + (y + .02 * sin(a * 3 + o) * y) * h, z + sin(a) * k * r * (.8 + .2 * sin(o))));
  }
  const tri = (A, B, D) => {
    const n = B.clone().sub(A).cross(D.clone().sub(A)).normalize(), y = (A.y + B.y + D.y) / 3 / h, q = noise(A.x * .35 + o, A.y * .3 + A.z * .3);
    const c = C(n.y > .3 || y > .5 + q * .55 ? '#466a50' : y < .06 ? '#5d5f58' : '#8c8d82').lerp(C('#6f8488'), tint), v = rnd(.94, 1.06);
    for (const p of [A, B, D]) { pos.push(p.x, p.y, p.z); col.push(c.r * v, c.g * v, c.b * v); }
  };
  for (let i = 0; i < nh; i++) for (let j = 0; j < nr; j++) { const A = P[i * nr + j], B = P[(i + 1) * nr + j], D = P[(i + 1) * nr + (j + 1) % nr], E = P[i * nr + (j + 1) % nr]; tri(A, B, E); tri(E, B, D); }
};
for (const [x, z, r, h] of [[-30, -34, 5, 15], [-38, -26, 6, 11], [-24, -50, 6.5, 21], [-44, -48, 9, 26], [-9, -62, 7, 17], [4, -60, 4, 11], [16, -66, 8, 25], [30, -52, 6.5, 18], [40, -38, 7, 23], [34, -26, 4, 10], [50, -58, 11, 30], [-58, -30, 9, 19], [-34, -12, 4, 9], [40, -8, 5, 13], [52, -22, 8, 20], [-52, 4, 8, 17], [-40, 16, 5, 12], [36, 14, 5, 11], [50, 10, 9, 21], [-62, 30, 10, 22], [58, 40, 11, 24], [-30, 48, 7, 16], [24, 56, 8, 18]]) karst(x, z, r, h, .1);
for (let i = 0; i < 46; i++) { const a = rnd(0, TAU), r = rnd(84, 170); karst(cos(a) * r, sin(a) * r - 8, rnd(9, 18), rnd(12, 34) * (r / 120), .5); }

// ---------- boats
const junk = (hull, sail, light, s) => {
  const g = new T.Group(), P = [], K = [], add = (geo, c, m) => { const a = pos.length; put(geo, c, m); P.push(...pos.splice(a)); K.push(...col.splice(a)); };
  const h = new T.BoxGeometry(1, .5, 3, 2, 1, 6), p = h.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / 1.5, k = 1 - Math.pow(abs(z), 2.6) * .72; p.setX(i, p.getX(i) * k * (p.getY(i) < 0 ? .55 : 1)); p.setY(i, p.getY(i) + z * z * .34); }
  add(h, hull, mat(0, .2, 0)); add(box, '#7b5b40', mat(0, .72, -.85, 0, .62, .5, .8)); add(prism, '#5a3a28', mat(0, .96, -.85, PI / 2, 1, .24, .82));
  for (const [z, H, w] of [[.15, 2.7, 1.5], [1.05, 1.8, 1]]) {
    add(cyl(.035, .05, H, 5), '#4a382b', mat(0, .3 + H / 2, z));
    for (let i = 0; i < 5; i++) { const y = .75 + i * (H - .85) / 5, k = 1 + sin((i + .8) / 5 * PI) * .28; add(box, sail, mat(.1, y + (H - .85) / 10, z - .1, .16, .03, (H - .85) / 5 - .03, w * k)); add(box, '#4a382b', mat(.12, y, z - .1, .16, .04, .04, w * k * 1.02)); }
  }
  const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('color', new T.Float32BufferAttribute(K, 3)); b.computeVertexNormals();
  const m = new T.Mesh(b, solid); g.add(m); const l = new T.Sprite(new T.SpriteMaterial({map: disc(), color: light, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false})); l.position.set(0, 1.15, 1.6); l.scale.setScalar(1.5); g.add(l); g.lamp = l;
  g.scale.setScalar(s); return g;
};
let discT; const disc = () => { if (discT) return discT; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.09, 'rgba(255,255,255,.85)'); g.addColorStop(.24, 'rgba(255,255,255,.24)'); g.addColorStop(.55, 'rgba(255,255,255,.055)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return discT = new T.CanvasTexture(c); };
const solid = new T.MeshLambertMaterial({vertexColors: true, flatShading: true, dithering: true});

// ---------- time of day
const sky = [ // [t, zenith, middle, horizon, water, light colour, light, ambient sky, ambient ground, ambient, sun height]
  [0, '#061a28', '#0f3a4a', '#2b6a72', '#06222c', '#a9d2e0', 1.25, '#3d7a8c', '#12262b', 1.15],
  [.4, '#0a2434', '#2c5566', '#a8806e', '#0a2a34', '#d8c0b0', 1.1, '#568592', '#2a2e30', 1.25],
  [.72, '#235068', '#b58a86', '#ff9a66', '#17414e', '#ffb285', 1.9, '#8a9fb0', '#54423e', 1.4],
  [1, '#5b9db8', '#bcd0c8', '#ffcf9c', '#2f7280', '#ffd9a8', 2.9, '#b7d0d8', '#7d6a58', 1.7]
].map(r => r.map(v => typeof v === 'string' ? C(v) : v));

// camera stops: position, target, field of view
const stops = [
  [[-1.5, 3.1, 31], [2.4, 6.1, 0], 38],        // 0 hero
  [[1, 33, 41], [0, 0, -6.5], 44],           // 1 the lab from above
  [[-24, 5.2, 14], [-6, 2.2, -9], 42],         // 2 the boat leaves
  [[-14, 6.4, -9.5], [-3.4, 3.6, -24], 42],    // 3 in the town
  [[3.5, 11.5, -43], [4, 4.6, 0], 42],         // 4 behind the pagoda, lighthouse goes dark
  [[3, 9.5, 31], [1.5, 3.4, -6], 40],           // 5 light returns
  [[-3, 2.4, 27], [5.2, 6.6, 0], 38]           // 6 morning
].map(([p, l, f]) => ({p: V(...p), l: V(...l), f}));
const S = { // per stop: day, beam strength, share of logs lost, windows under attack, pagoda red, scan, attacker along the route
  day:   [0, .05, 0, 0, 0, .66, 1], beam: [1, 1, 1, .85, 0, 1.35, 0], lost: [0, 0, 0, .15, 1, 0, 0], hit: [0, 0, .08, 1, .55, 0, 0],
  dc:    [0, 0, 0, .15, 1, 0, 0],   scan: [0, 0, 1, .15, 0, 0, 0],     boat: [.02, .1, .34, .93, 1, 1, 1],  flow: [.4, .9, .6, .6, .8, .8, .15], hold: [0, 0, 0, 0, 0, 1, 0],
  // framing: how far tall screens pull back, sideways and vertical shift on wide (x) and tall (tx, ty) screens
  y: [0, -.055, 0, 0, 0, 0, 0], pull:  [.7, 1, 1, 1, .12, 1, .75], x: [-.11, -.22, -.19, -.15, -.15, -.15, -.1], tx: [.3, .06, .1, 0, .08, .16, .3], ty: [.13, .15, .17, .17, .17, .2, -.13]
};

export function start(canvas, {calm = false, labels = {}} = {}) {
  const small = min(innerWidth, innerHeight) < 600;
  const gl = new T.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .3, 420); scene.fog = new T.FogExp2('#2b6a72', .0092);

  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const world = new T.Mesh(g, solid); world.castShadow = world.receiveShadow = true; scene.add(world);

  const sun = new T.DirectionalLight('#fff', 1); sun.position.set(22, 30, -4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 110}); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; scene.add(sun, sun.target); sun.target.position.set(0, 0, -8);
  const amb = new T.HemisphereLight('#fff', '#000', 1); scene.add(amb);
  const red = new T.PointLight('#ff3a1c', 0, 26, 1.4); red.position.set(DC.x + 2, DC.y + 5, DC.z + 4); const warm = new T.PointLight('#ffb050', 60, 26, 1.7); warm.position.set(DC.x, DC.y + 3.5, DC.z + 5); scene.add(red, warm);
  const spot = new T.SpotLight('#ffd890', 0, 70, .2, .8, .5); spot.position.copy(LH).add(V(0, 7.5, 0)); scene.add(spot, spot.target);

  // windows, one colour per house
  const nWin = houses.reduce((n, h) => n + h.win.length, 0), wins = new T.InstancedMesh(box, new T.MeshBasicMaterial({fog: true}), nWin); { let k = 0; for (const h of houses) { h.k = k; for (const w of h.win) wins.setMatrixAt(k++, w); } }
  const cWarm = C('#ffcb76'), cRed = C('#ff3215'), cDim = C('#7a5a3a'), tmp = new T.Color(); for (let i = 0; i < nWin; i++) wins.setColorAt(i, cWarm); scene.add(wins);

  // glows
  const U = {t: {value: 0}, px: {value: 1}, night: {value: 1}, hit: {value: 0}, dc: {value: 0}, fogD: {value: .0092}};
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(glow.p, 3)); gg.setAttribute('c', new T.Float32BufferAttribute(glow.c, 3)); gg.setAttribute('s', new T.Float32BufferAttribute(glow.s, 1)); gg.setAttribute('k', new T.Float32BufferAttribute(glow.k, 1));
  scene.add(new T.Points(gg, new T.ShaderMaterial({uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 c;attribute float s,k;uniform float t,px,night,hit,dc,fogD;varying vec3 vC;
      void main(){vec4 m=modelViewMatrix*vec4(position,1.);float id=fract(sin(dot(position.xz,vec2(12.9,78.2)))*43758.5);
      vec3 r=vec3(1.,.05,.015);float f=1.;vC=c;
      if(k>.5&&k<1.5){float w=(k-1.)/.4,on=clamp((hit-w*.9)*10.,0.,1.);id=w;vC=mix(c,r*1.5,on);f=1.+on*.45*sin(t*(6.+id*8.)+id*40.);}
      else if(k>1.5&&k<2.5){vC=mix(c,r*1.6,dc);f=1.+dc*.35*sin(t*5.+position.y);}
      else if(k>2.5)f=.8+.2*sin(t*3.);
      f*=.93+.07*sin(t*2.3+id*50.);float d=-m.z;vC*=f*mix(k>2.5?.5:.0,1.,night)*exp(-pow(d*fogD,2.)*.6);
      m.z+=.35;gl_Position=projectionMatrix*m;gl_PointSize=min(s*px*1.5/d,px*.35);}`,
    fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.6)*.55+pow(max(0.,1.-d*3.2),2.)*.6;gl_FragColor=vec4(vC*a,1.);#include <colorspace_fragment>
}`.replace(';#include', ';\n#include')})));

  // log events flying to the lighthouse
  const nLog = small ? 420 : 800, A = [], B = [], Q = [], src = [...houses.map(h => h.p), DC.clone().add(V(0, 3, 0)), DC.clone().add(V(0, 5, 0)), V(17.6, 2, -16.6), V(17, 2, -15), V(2, 3.6, -5), V(2, 3.6, -5)], eye = LH.clone().add(V(0, 7.5, 0));
  for (let i = 0; i < nLog; i++) { const s = i % 5 < 3 ? src[floor(rnd(0, 54))] : src[54 + floor(rnd(0, 6))]; A.push(s.x + rnd(-.3, .3), s.y + .8, s.z + rnd(-.3, .3)); B.push(rnd(), rnd(.05, .09), rnd()); Q.push(rnd(-1, 1), rnd(0, 1), rnd(-1, 1)); }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(A, 3)); lg.setAttribute('b', new T.Float32BufferAttribute(B, 3)); lg.setAttribute('q', new T.Float32BufferAttribute(Q, 3));
  const LU = {t: U.t, px: U.px, eye: {value: eye}, lost: {value: 0}, flow: {value: 1}, night: U.night}, logs = new T.Points(lg, new T.ShaderMaterial({uniforms: LU, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 b,q;uniform float t,px,lost,flow,night;uniform vec3 eye;varying vec4 vC;
      void main(){float u=fract(b.x+t*b.y),drop=step(b.z,lost*.9),e=drop>0.?min(u,.42):u;vec3 p=mix(position,eye,e);p.y+=sin(e*3.1416)*(3.2+q.y*2.6);p.xz+=q.xz*sin(e*3.1416)*1.3;
      float fall=drop*max(0.,u-.42)*1.7;p.y-=fall*fall*26.;p.xz+=q.xz*fall*2.;
      float a=smoothstep(0.,.06,u)*(1.-smoothstep(.94,1.,u))*step(q.y,flow)*mix(.35,1.,night);if(p.y<0.05)a=0.;
      vC=vec4(mix(vec3(1.,.72,.3),vec3(1.,.09,.03),smoothstep(0.,.12,fall)),a);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(px*.15/-m.z,1.6,px*.009);}`,
    fragmentShader: `varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC.rgb*vC.a*pow(max(0.,1.-d),1.3)*.95,1.);
#include <colorspace_fragment>
}`})); logs.frustumCulled = false; scene.add(logs);

  // lighthouse lamp and beam
  const head = new T.Mesh(new T.SphereGeometry(.3, 12, 8), new T.MeshBasicMaterial({color: '#fff0c8', fog: false})); head.position.copy(eye).add(V(0, .05, 0)); scene.add(head);
  const halo = new T.Sprite(new T.SpriteMaterial({map: disc(), color: '#ffcf85', blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false})); halo.position.copy(head.position); scene.add(halo);
  const bg = new T.CylinderGeometry(3, .14, 44, 40, 1, true); bg.translate(0, 22, 0); bg.rotateX(PI / 2);
  const BU = {a: {value: 1}}, beamM = new T.ShaderMaterial({uniforms: BU, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: `varying vec3 n,v;varying float l;void main(){l=position.z/44.;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform float a;varying vec3 n,v;varying float l;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),1.6);float k=a*e*pow(max(0.,1.-l),1.9)*(.105+.32*exp(-l*13.));gl_FragColor=vec4(vec3(1.,.66,.3)*k,1.);
#include <colorspace_fragment>
}`}), beam = new T.Group(), b1 = new T.Mesh(bg, beamM), b2 = new T.Mesh(bg, beamM); b2.rotation.y = PI; beam.add(b1, b2); beam.position.copy(eye); beam.rotation.order = 'YXZ'; scene.add(beam);

  // boats
  const foe = junk('#2b2328', '#5a1a16', '#ff2a14', 1); scene.add(foe); const wake = new T.PointLight('#ff3018', 9, 9, 1.6); foe.add(wake); wake.position.set(0, 1.4, 1.6);
  const boats = [[-9, 9, .9, 2.1], [15, -5, .8, -.6], [-14, -7, .7, 1.2], [23, 3, .95, 2.7], [-6.5, -3, .65, .3]].map(([x, z, s, r]) => { const b = junk('#6a452e', '#b9603a', '#ffb050', s); b.position.set(x, 0, z); b.rotation.y = r; b.o = rnd(0, 9); b.x0 = x; b.z0 = z; scene.add(b); return b; });
  const route = new T.CatmullRomCurve3([V(-20.5, 0, 5), V(-15, 0, 6.5), V(-9.5, 0, 3), V(-5.5, 0, -2.5), V(-7, 0, -8), V(-8, 0, -11.2)]);

  // scan rings
  const ringU = {k: {value: 0}, t: U.t}, ring = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShaderMaterial({uniforms: ringU, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float k,t;varying vec2 u;void main(){float r=length(u);float s=0.;for(int i=0;i<3;i++){float p=fract(t*.16+float(i)/3.);float d=r-p;s+=((1.-smoothstep(0.,.008,abs(d)))+.3*(1.-smoothstep(-.14,0.,-abs(d+.0)))*0.+.09*step(d,0.)*smoothstep(-.14,0.,d))*(1.-p);}gl_FragColor=vec4(vec3(1.,.13,.05)*s*k*.9,1.);
#include <colorspace_fragment>
}`})); ring.rotation.x = -PI / 2; ring.position.y = .06; ring.renderOrder = 2; scene.add(ring);

  // sky
  const SU = {top: {value: C('#000')}, mid: {value: C('#000')}, hor: {value: C('#000')}, moon: {value: V(.09, .3, -1).normalize()}, sun: {value: V(.13, .05, -1).normalize()}, day: {value: 0}, t: U.t};
  const dome = new T.Mesh(new T.SphereGeometry(380, 40, 24), new T.ShaderMaterial({uniforms: SU, side: T.BackSide, depthWrite: false,
    vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 top,mid,hor,moon,sun;uniform float day,t;varying vec3 d;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+7.)*.14+n(p*8.7)*.07;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.24,y));c=mix(c,top,smoothstep(.16,.62,y));
      float nt=1.-smoothstep(.35,.8,day),md=distance(v,moon);
      float az=atan(v.x,-v.z);float cl=fb(vec2(az*3.2+t*.004,y*15.))*smoothstep(.02,.1,y)*(1.-smoothstep(.22,.5,y));cl=smoothstep(.36,.75,cl);
      c=mix(c,mix(hor*1.02,vec3(1.,.72,.5),smoothstep(.5,.9,day)*.55),cl*mix(.3,.62,day));
      vec2 q=(v.xy-moon.xy)*34.;float face=(1.-smoothstep(.0755,.0775,md));float cr=.9+.1*smoothstep(.35,.6,fb(q+2.));
      c+=vec3(1.,.86,.62)*(exp(-md*7.5)*.3+exp(-md*22.)*.32)*nt;c=mix(c,vec3(1.,.9,.72)*cr*mix(1.,.86,cl),face*nt);
      vec2 g=vec2(az*90.,v.y*150.);vec2 id=floor(g);float s=step(.985,h(id))*(1.-smoothstep(0.,.32,length(fract(g)-.5)));s*=(.55+.45*sin(t*1.3+h(id+4.)*60.))*smoothstep(.08,.34,y)*nt*(1.-face)*smoothstep(.1,.3,md);c+=vec3(.8,.93,1.)*s*.75;
      float sd=distance(v,sun);float dn=smoothstep(.55,1.,day);c+=vec3(1.,.56,.26)*(exp(-sd*5.)*.36+exp(-sd*16.)*.42)*dn;c=mix(c,vec3(1.,.95,.8),(1.-smoothstep(.068,.074,sd))*dn);
      c+=(h(gl_FragCoord.xy)-.5)/200.;gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`})); dome.frustumCulled = false; dome.renderOrder = -1; scene.add(dome);

  // water: a rippled mirror
  const water = new Reflector(new T.PlaneGeometry(760, 760), {textureWidth: 512, textureHeight: 512, multisample: small ? 0 : 2, clipBias: .003, shader: {name: 'bay', uniforms: {color: {value: null}, tDiffuse: {value: null}, textureMatrix: {value: null}, t: {value: 0}, deep: {value: C('#000')}, hor: {value: C('#000')}, eyeP: {value: V(0, 0, 0)}, fogD: {value: .009}},
    vertexShader: `uniform mat4 textureMatrix;varying vec4 u;varying vec3 w;void main(){u=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D tDiffuse;uniform vec3 deep,hor,eyeP;uniform float t,fogD;varying vec4 u;varying vec3 w;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float wv(vec2 p){return n(p*vec2(.55,1.25)+vec2(t*.22,t*.1))*.6+n(p*vec2(1.5,3.1)-vec2(t*.3,-t*.24))*.3+n(p*vec2(3.8,7.)+t*.5)*.13;}
      void main(){vec3 e=eyeP-w;float d=length(e);e/=d;float k=exp(-d*.012);vec2 g=vec2(wv(w.xz+vec2(.12,0.))-wv(w.xz-vec2(.12,0.)),wv(w.xz+vec2(0.,.12))-wv(w.xz-vec2(0.,.12)));
      vec2 q=u.xy/u.w+g*vec2(.055,.13)*k;vec3 r=texture2D(tDiffuse,clamp(q,.002,.998)).rgb*.6+texture2D(tDiffuse,clamp(q+vec2(0.,.012),.002,.998)).rgb*.25+texture2D(tDiffuse,clamp(q-vec2(0.,.02),.002,.998)).rgb*.15;
      float f=.16+.84*pow(1.-clamp(e.y+g.y*.35*k,0.,1.),3.2);vec3 c=mix(deep*(1.+g.x*1.6),r,clamp(f,0.,.94));
      c=mix(hor,c,exp(-pow(d*fogD,2.)));c+=(h(gl_FragCoord.xy)-.5)/200.;gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}}); water.rotation.x = -PI / 2; scene.add(water);
  const WU = water.material.uniforms;

  // ---------- frame
  let W = 0, H = 0, ratio = min(devicePixelRatio, small ? 1.6 : 1.75), goal = 0, now = 0, on = true, mx = 0, my = 0, px = 0, py = 0, aim = -1.2, tilt = -.05, shadowDay = -1;
  const size = () => { W = canvas.clientWidth; H = canvas.clientHeight; if (!W) return; gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = W / H; const k = small ? .5 : .62; water.getRenderTarget().setSize(W * ratio * k, H * ratio * k); };
  size(); addEventListener('resize', size);
  if (!calm && matchMedia('(pointer:fine)').matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, {passive: true});
  const val = (k, i, f) => lerp(S[k][i], S[k][i + 1], f), p3 = V(0, 0, 0), l3 = V(0, 0, 0), foeP = V(0, 0, 0), dir = V(0, 0, 0);
  const tags = Object.entries({soc: [LH.x, LH.y + 9.4, LH.z], corp: [-9.5, 4.3, -18.5], dc: [DC.x, DC.y + 9, DC.z], fw: [2, 5.6, -5], dmz: [18, 4.4, -17], kali: [-23, 5.6, 1]}).filter(([k]) => labels[k]).map(([k, p]) => [labels[k], V(...p)]);

  const draw = (t, dt) => {
    now = calm ? goal : now + (goal - now) * (1 - Math.exp(-dt * 5)); if (abs(goal - now) < .0004) now = goal;
    const i = min(stops.length - 2, floor(now)), f = ease(clamp(now - i)), a = stops[i], b = stops[i + 1];
    px += (mx - px) * min(1, dt * 3); py += (my - py) * min(1, dt * 3);
    p3.lerpVectors(a.p, b.p, f); l3.lerpVectors(a.l, b.l, f); const tall = clamp(1.15 - W / H, 0, .7), far = 1 + tall * .55 * val('pull', i, f); p3.sub(l3).multiplyScalar(far).add(l3); p3.y = max(1.2, p3.y);
    cam.position.copy(p3); cam.fov = lerp(a.f, b.f, f) + tall * 14; cam.lookAt(l3); cam.translateX(px * 2.2 + (calm ? 0 : sin(t * .13) * .35)); cam.translateY(-py * 1.1); cam.position.y = max(1, cam.position.y); cam.lookAt(l3);
    // text sits left on wide screens and at the bottom on tall ones, so the subject moves away from it
    const wide = W / H > 1.05, ox = W * val(wide ? 'x' : 'tx', i, f), oy = H * val(wide ? 'y' : 'ty', i, f); cam.setViewOffset(W, H, ox, oy, W, H); cam.updateMatrixWorld();

    const day = val('day', i, f), lost = val('lost', i, f), hit = val('hit', i, f), dc = val('dc', i, f), hold = val('hold', i, f), night = 1 - clamp((day - .5) / .5) * .92;
    let bs = val('beam', i, f); if (lost > .25 && lost < .97 && !calm) bs *= sin(t * 31) * sin(t * 17.3) > -.2 ? 1 : .15; // the lamp stutters before it fails
    let j = 0; while (j < sky.length - 2 && day > sky[j + 1][0]) j++; const s0 = sky[j], s1 = sky[j + 1], u = clamp((day - s0[0]) / (s1[0] - s0[0])), mix = k => tmp.copy(s0[k]).lerp(s1[k], u);
    SU.top.value.copy(mix(1)); SU.mid.value.copy(mix(2)); SU.hor.value.copy(mix(3)); scene.fog.color.copy(tmp); WU.hor.value.copy(tmp); WU.deep.value.copy(mix(4)); sun.color.copy(mix(5)); sun.intensity = lerp(s0[6], s1[6], u); amb.color.copy(mix(7)); amb.groundColor.copy(mix(8)); amb.intensity = lerp(s0[9], s1[9], u); SU.day.value = day;
    scene.fog.density = lerp(.0092, .0128, lost); WU.fogD.value = U.fogD.value = scene.fog.density;
    U.t.value = WU.t.value = calm ? 4 : t; U.night.value = night; U.hit.value = hit; U.dc.value = dc; LU.lost.value = lost; LU.flow.value = val('flow', i, f); ringU.k.value = val('scan', i, f); U.px.value = H * ratio / (2 * Math.tan(cam.fov * PI / 360));
    WU.eyeP.value.copy(cam.position); warm.intensity = 60 * night * (1 - dc * .8); red.intensity = 95 * dc;

    for (const h of houses) { const id = (h.i * .618) % 1, k = clamp((hit - id * .9) * 10), fl = (calm ? 1 : .7 + .3 * sin(t * (6 + id * 8) + id * 40)); tmp.copy(cWarm).lerp(cDim, 1 - night).lerp(cRed, k).multiplyScalar(k ? lerp(1, fl, k) : 1); for (let w = 0; w < h.win.length; w++) wins.setColorAt(h.k + w, tmp); } wins.instanceColor.needsUpdate = true;

    const bp = val('boat', i, f); route.getPointAt(clamp(bp), foe.position); route.getTangentAt(clamp(bp), dir); foe.rotation.set(sin(t * .9) * .03, Math.atan2(dir.x, dir.z), sin(t * 1.2) * .04); foe.position.y = sin(t * 1.1) * .05; foeP.copy(foe.position); foe.visible = now < 5.7; foe.lamp.material.opacity = night; ring.position.x = foeP.x; ring.position.z = foeP.z; ring.visible = ringU.k.value > .01;
    for (const b of boats) { b.position.y = sin(t + b.o) * .05; b.rotation.z = sin(t * 1.1 + b.o) * .035; b.position.x = b.x0 + sin(t * .05 + b.o) * 1.4; b.lamp.material.opacity = night; }

    // beam: sweeps, then locks on the attacker once the rules are in
    const want = Math.atan2(foeP.x - eye.x, foeP.z - eye.z); if (!calm) aim += dt * .32 * (1 - hold); if (hold > .3) { let d = (want - aim) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; aim += d * min(1, dt * 2.5 * hold || 1); } else if (calm) aim = -1.9;
    const far1 = hypot(foeP.x - eye.x, foeP.z - eye.z); tilt = lerp(.05, Math.atan2(eye.y - .8, far1), hold); beam.rotation.y = aim; beam.rotation.x = tilt; b2.visible = hold < .5;
    const bn = bs * lerp(1, .25, 1 - night); BU.a.value = bn; dir.set(sin(aim) * cos(tilt), -sin(tilt), cos(aim) * cos(tilt)); spot.target.position.copy(eye).addScaledVector(dir, 30); spot.intensity = 260 * bn * lerp(1, .3, hold);
    head.material.color.setRGB(1, .88, .62).multiplyScalar(clamp(.12 + bs, 0, 1)); cam.getWorldDirection(l3); const facing = Math.pow(max(0, -dir.dot(p3.copy(eye).sub(cam.position).normalize())), 10); halo.scale.setScalar(5 + facing * 9 * bs); halo.material.opacity = clamp(bs) * (.45 + .55 * night);

    if (abs(day - shadowDay) > .02) { shadowDay = day; sun.position.set(lerp(22, 16, day), lerp(30, 21, day), lerp(-4, -34, day)); gl.shadowMap.needsUpdate = true; }
    gl.render(scene, cam);
    for (const [el, p] of tags) { p3.copy(p).project(cam); const o = p3.z < 1 && abs(p3.x) < (W < 600 ? .8 : .97) ? 1 : 0; el.style.transform = `translate(${((p3.x + 1) / 2 * W).toFixed(1)}px,${((1 - p3.y) / 2 * H).toFixed(1)}px)`; el.style.opacity = o; }
  };
  let last = 0, t = 0, slow = 0, n = 0, first = true, dirty = true, dead = false;
  const loop = ms => {
    requestAnimationFrame(loop); const dt = min(.05, (ms - last) / 1000 || .016), raw = ms - last; last = ms; if (!on || !W || calm && !dirty) return; dirty = false; t += dt; draw(t, dt);
    if (first) { first = false; canvas.dispatchEvent(new Event('ready')); }
    if (raw < 1500 && (++n > 40 || raw > 150)) { slow += raw > 150 ? 4 : raw > 24 ? 1 : -.5; slow = max(0, slow); if (slow > 25 && ratio <= .8) { if (raw > 45) { on = false; dead = true; canvas.dispatchEvent(new Event('tooslow')); } slow = 0; } else if (slow > 25) { ratio = max(.8, ratio * .8); slow = 0; n = 0; size(); } } // weaker GPUs get fewer pixels
  };
  requestAnimationFrame(loop); if (calm) addEventListener('resize', () => dirty = true);
  return {go(v) { goal = clamp(v, 0, stops.length - 1.0001); dirty = true; }, jump(v) { goal = now = clamp(v, 0, stops.length - 1.0001); dirty = true; }, run(v) { if (!dead && v !== on) { on = v; dirty = true; } }, info: () => ({calls: gl.info.render.calls, tris: gl.info.render.triangles, ratio})};
}
