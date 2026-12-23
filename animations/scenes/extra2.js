// Esercizi aggiunti il 23 dicembre 2026: gambe e glutei, schiena, braccia, addome, funzionale e HYROX.
// Codice MIT, animazioni CC BY-SA 4.0.
import * as THREE from 'three';
import {
  V, PALETTE, BODY, torso, leg, arm, pad, tube, setTube, box, disc, deg, lerp,
  rep, scene, barbell, dumbbell, orient, standLegs, forearm, hold, SIDES, tower, cable, pulley, turnBody,
} from '../lib/kit.js';
import { downUp } from './free.js';
import { mat, kneel, kettlebell } from './extra.js';
import { LINE, straightBody, toesDown } from './body.js';

const X = V(1, 0, 0);
const Y = V(0, 1, 0);
const Zv = V(0, 0, 1);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const upOf = (lean) => V(-Math.sin(deg(lean)), Math.cos(deg(lean)), 0);

/** Inverso di ease (cubica in/out), per i movimenti a velocità costante (corde, salto, camminata). */
function linear(v) {
  let a = 0, b = 1;
  for (let i = 0; i < 30; i++) {
    const m = (a + b) / 2;
    const e = m < 0.5 ? 4 * m * m * m : 1 - Math.pow(-2 * m + 2, 3) / 2;
    if (e < v) a = m; else b = m;
  }
  return (a + b) / 2;
}

/** Parti del busto, da ruotare insieme (torsioni, flessioni laterali). */
const UPPER = ['chest', 'neck', 'neckTop', 'head', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'handL', 'handR'];

/** Braccia lungo i fianchi (con un peso in mano). */
function hang(j, dz = 0.06) {
  for (const [s, z] of SIDES) {
    const w = j['shoulder' + s].clone().add(V(0.02, -0.56, z * dz));
    arm(j, s, w, w.clone().add(V(0, -0.1, 0)), V(-1, 0, 0));
  }
}

/**
 * Passi in avanti: s da 0 a n. Il primo e l'ultimo passo sono mezzi, così si parte e si arriva a piedi pari.
 * Restituisce la x e il sollevamento di ogni piede.
 */
function gait(s, n, len, x0) {
  const pos = { L: x0, R: x0 }, lift = { L: 0, R: 0 };
  for (let i = 0; i < n; i++) {
    const f = i % 2 ? 'R' : 'L';
    const d = i === 0 || i === n - 1 ? len : 2 * len;
    const t = clamp01(s - i);
    pos[f] += d * t;
    if (t > 0 && t < 1) lift[f] = Math.sin(Math.PI * t);
  }
  return { pos, lift };
}

// ---------- gambe e glutei ----------

const gluteKickback = scene({
  id: 'kickback-glutei-cavo',
  phases: rep({ up: 0.9, hold: 0.35, down: 1.6 }),
  view: [12, 8, 4.4],
  target: V(0.05, 0.85, 0),
  build({ add, man }) {
    const tw = tower(add, 0.72, 0, 2.0);
    const pl = V(0.56, 0.14, -0.11);
    pulley(add, pl);
    const c = cable(add);
    const cuff = add(tube(V(0, 0, -0.05), V(0, 0, 0.05), 0.04, PALETTE.pad));
    let j;
    return {
      pose(k, act) {
        j = torso(V(-0.02, 0.92, 0), -18, { headTilt: -6 });
        leg(j, 'L', V(0.02, 0.09, 0.11), V(1, 0, 0.05), V(1, 0.15, 0.1));
        const a = deg(lerp(-4, -42, k));
        const dir = V(Math.sin(a), -Math.cos(a), 0);
        const ank = j.hipR.clone().addScaledVector(dir, 0.84).add(V(0, 0, -0.02));
        leg(j, 'R', ank, V(Math.cos(a) * 0.3, -0.3, 0).add(X), V(1, -0.1, -0.1));
        for (const [s, z] of SIDES) hold(j, s, V(0.68, 1.12, z * 0.2), V(-0.4, -1, z * 0.5));
        cuff.position.copy(j.ankleR);
        c(j.ankleR, pl);
        tw.move(0.2 * k);
        man.update(j, { glutes: act, thighR: act * 0.5, thighL: 0.1 });
      },
      markers: () => [
        { n: 1, at: j.ankleR.clone().add(V(-0.05, 0.1, -0.14)) },
        { n: 2, at: j.handL.clone().add(V(0.02, 0.12, 0.12)) },
      ],
    };
  },
});

/** Trap bar: esagono con le maniglie dentro e i dischi ai lati. */
function trapBar() {
  const g = new THREE.Group();
  const pts = [V(0.32, 0, 0), V(0.16, 0, 0.3), V(-0.16, 0, 0.3), V(-0.32, 0, 0), V(-0.16, 0, -0.3), V(0.16, 0, -0.3)];
  for (let i = 0; i < 6; i++) g.add(tube(pts[i], pts[(i + 1) % 6], 0.016, PALETTE.steel));
  for (const z of [1, -1]) {
    g.add(tube(V(-0.08, 0, z * 0.27), V(0.08, 0, z * 0.27), 0.017, PALETTE.steel));
    g.add(tube(V(-0.16, 0, z * 0.27), V(-0.08, 0, z * 0.27), 0.012, PALETTE.steel));
    g.add(tube(V(0.16, 0, z * 0.27), V(0.08, 0, z * 0.27), 0.012, PALETTE.steel));
    g.add(tube(V(0, 0, z * 0.3), V(0, 0, z * 0.62), 0.025, PALETTE.steel));
    g.add(disc(V(0, 0, z * 0.5), Zv, 0.225, 0.045));
  }
  return g;
}

const trapDeadlift = scene({
  id: 'stacco-trap-bar',
  phases: [
    { name: 'pronto', dur: 0.5, from: 0, to: 0, active: 0.4 },
    { name: 'tira', dur: 1.2, from: 0, to: 1, active: 1 },
    { name: 'in piedi', dur: 0.4, from: 1, to: 1, active: 0.5 },
    { name: 'giu', dur: 1.6, from: 1, to: 0, active: 0.6 },
  ],
  view: [35, 10, 4.6],
  target: V(0.0, 0.75, 0),
  build({ add, man }) {
    const tb = add(trapBar());
    let j;
    return {
      pose(k, act) {
        j = torso(V(lerp(-0.2, -0.03, k), lerp(0.6, 0.94, k), 0), lerp(-38, 0, k), { headTilt: lerp(-18, 0, k) });
        standLegs(j, 0.0, 0.13, 8, V(1, 0.15, 0));
        const y = Math.max(0.225, j.shoulderL.y - 0.62);
        for (const [s, z] of SIDES) hold(j, s, V(0.0, y, z * 0.27), V(-1, 0, z * 0.3));
        tb.position.set(0, y, 0);
        man.update(j, { thigh: act, glutes: act * 0.9, core: act * 0.4 });
      },
      markers: () => [
        { n: 1, at: j.toeL.clone().add(V(0.12, 0.03, 0.12)) },
        { n: 2, at: j.handL.clone().add(V(0.05, 0.1, 0.1)) },
        { n: 3, at: j.chest.clone().add(V(0.05, 0.15, 0.24)) },
      ],
    };
  },
});

const nordic = scene({
  id: 'nordic-curl',
  phases: [
    { name: 'dritto', dur: 0.4, from: 0, to: 0, active: 0.4 },
    { name: 'giu', dur: 2.4, from: 0, to: 1, active: 1 },
    { name: 'mani a terra', dur: 0.25, from: 1, to: 1, active: 0.4 },
    { name: 'su', dur: 1.1, from: 1, to: 0, active: 0.8 },
  ],
  view: [28, 10, 4.2],
  target: V(0.2, 0.6, 0),
  build({ add, man }) {
    mat(add, -0.7, 1.3);
    add(pad(V(-0.45, 0.17, 0), Zv, Y, [0.5, 0.1, 0.1]));
    for (const z of [0.25, -0.25]) add(tube(V(-0.45, 0.02, z), V(-0.45, 0.17, z), 0.025));
    let j;
    return {
      pose(k, act) {
        const knee = V(0.0, 0.06, 0);
        const th = deg(lerp(0, 66, k));
        const P = knee.clone().add(V(Math.sin(th) * 0.44, Math.cos(th) * 0.44, 0));
        j = torso(P, -lerp(0, 66, k), { headTilt: lerp(0, -10, k) });
        kneel(j, knee);
        const r = clamp01((k - 0.6) / 0.4);
        for (const [s, z] of SIDES) {
          const near = j.chest.clone().addScaledVector(j.front, 0.22).addScaledVector(j.up, -0.12).add(V(0, 0, z * 0.18));
          const floor = V(j.shoulderL.x + 0.15, 0.07, z * 0.22);
          const w = near.lerp(floor, r);
          arm(j, s, w, w.clone().add(V(0.06, -0.04, 0)), V(-0.5, -0.4, z));
        }
        man.update(j, { thigh: act, glutes: act * 0.5 });
      },
      markers: () => [
        { n: 1, at: j.ankleL.clone().add(V(0.0, 0.14, 0.16)) },
        { n: 2, at: j.pelvis.clone().add(V(-0.1, 0.1, 0.2)) },
      ],
    };
  },
});

const sumoDb = scene({
  id: 'squat-sumo-manubrio',
  phases: downUp(),
  view: [55, 10, 4.4],
  target: V(0, 0.8, 0),
  build({ add, man }) {
    const d = add(dumbbell(0.075));
    let j;
    return {
      pose(k, act) {
        const l = lerp(-3, -16, k);
        const up = upOf(l);
        j = torso(V(0.02 - 0.42 * up.x, lerp(0.92, 0.55, k), 0), l, { headTilt: lerp(0, -8, k) });
        standLegs(j, 0, 0.3, 35, V(1, 0.1, 0));
        for (const [s] of SIDES) j['knee' + s].add(V(-0.04, 0, (s === 'L' ? 1 : -1) * 0.08 * k));
        const c = j.shoulderL.clone().setZ(0).add(V(0.05, -0.52, 0));
        for (const [s, z] of SIDES) arm(j, s, c.clone().setZ(z * 0.035), c.clone().add(V(0, -0.1, z * 0.03)), V(-1, 0, z));
        orient(d, Y).position.copy(c).add(V(0.02, -0.12, 0));
        man.update(j, { thigh: act, glutes: act, thighL: act, thighR: act });
      },
      markers: () => [
        { n: 1, at: j.toeL.clone().add(V(0.08, 0.05, 0.12)) },
        { n: 2, at: j.handL.clone().add(V(0.08, 0.05, 0.14)) },
      ],
    };
  },
});

const pullThrough = scene({
  id: 'pull-through',
  phases: [
    { name: 'indietro', dur: 0.4, from: 0, to: 0, active: 0.5 },
    { name: 'su', dur: 1.0, from: 0, to: 1, active: 1 },
    { name: 'in piedi', dur: 0.35, from: 1, to: 1, active: 0.8 },
    { name: 'giu', dur: 1.9, from: 1, to: 0, active: 0.6 },
  ],
  view: [32, 8, 4.8],
  target: V(-0.2, 0.75, 0),
  build({ add, man }) {
    const tw = tower(add, -1.0, 0, 1.9);
    const pl = V(-0.84, 0.14, 0);
    pulley(add, pl);
    const c = cable(add);
    let j;
    return {
      pose(k, act) {
        j = torso(V(lerp(-0.24, -0.01, k), lerp(0.86, 0.93, k), 0), lerp(-68, -2, k), { headTilt: lerp(-30, 0, k) });
        standLegs(j, 0.0, 0.18, 12, V(1, 0.1, 0));
        const sh = j.shoulderL.clone().setZ(0);
        const p = sh.add(V(lerp(-0.12, 0.08, k), -0.57, 0));
        for (const [s, z] of SIDES) hold(j, s, p.clone().setZ(z * 0.04), V(-0.3, 0, z));
        c(p, pl);
        tw.move(0.25 * k);
        man.update(j, { glutes: act, thigh: act * 0.6 });
      },
      markers: () => [
        { n: 1, at: pl.clone().add(V(0.05, 0.12, 0.15)) },
        { n: 2, at: j.handL.clone().add(V(0.05, 0.08, 0.12)) },
        { n: 3, at: j.toeL.clone().add(V(0.08, 0.05, 0.14)) },
      ],
    };
  },
});

// ---------- schiena ----------

const tBarRow = scene({
  id: 'rematore-t-bar',
  phases: rep({ up: 0.9, hold: 0.4, down: 2.0 }),
  view: [32, 10, 4.8],
  target: V(-0.1, 0.7, 0),
  build({ add, man }) {
    const pivot = V(-1.25, 0.04, 0);
    add(box(pivot.clone().add(V(0, 0.01, 0)), [0.14, 0.06, 0.14], PALETTE.frameDark));
    const shaft = add(tube(V(), V(0, 1, 0), 0.02, PALETTE.steel));
    const plate = add(disc(V(), X, 0.225, 0.05));
    const handle = add(tube(V(0, 0, -0.07), V(0, 0, 0.07), 0.016, PALETTE.steel));
    let j;
    return {
      pose(k, act) {
        j = torso(V(-0.22, 0.82, 0), -46, { headTilt: -24 });
        standLegs(j, 0.0, 0.2, 12, V(1, 0.2, 0));
        const hang = j.shoulderL.clone().setZ(0).add(V(0.04, -0.58, 0));
        const ribs = j.pelvis.clone().addScaledVector(j.up, 0.26).addScaledVector(j.front, 0.17);
        const p = hang.lerp(ribs, k);
        for (const [s, z] of SIDES) hold(j, s, p.clone().setZ(z * 0.06), V(-0.6, 0.6, z * 0.6));
        const dir = p.clone().sub(pivot).normalize();
        setTube(shaft, pivot, p.clone().addScaledVector(dir, 0.3));
        plate.position.copy(p).addScaledVector(dir, 0.2);
        plate.quaternion.setFromUnitVectors(Y, dir);
        handle.position.copy(p);
        man.update(j, { back: act, upperArm: act * 0.5 });
      },
      markers: () => [
        { n: 1, at: j.toeL.clone().add(V(0.08, 0.05, 0.14)) },
        { n: 2, at: j.handL.clone().add(V(0.05, -0.05, 0.12)) },
      ],
    };
  },
});

/** Punto a distanza r1 da A e r2 da B (nel piano x-y), quello più in basso. */
function circles(A, r1, B, r2) {
  const d = B.clone().sub(A);
  const L = d.length();
  const a = (r1 * r1 - r2 * r2 + L * L) / (2 * L);
  const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const m = A.clone().addScaledVector(d, a / L);
  const n = V(-d.y, d.x, 0).normalize();
  const p1 = m.clone().addScaledVector(n, h), p2 = m.clone().addScaledVector(n, -h);
  return p1.y < p2.y ? p1 : p2;
}

const invertedRow = scene({
  id: 'rematore-inverso',
  phases: rep({ up: 1.0, hold: 0.4, down: 1.9 }),
  view: [30, 12, 4.6],
  target: V(0.4, 0.6, 0),
  build({ add, man }) {
    const BAR = 1.0;
    add(tube(V(0, BAR, -0.7), V(0, BAR, 0.7), 0.017, PALETTE.steel));
    for (const z of [0.7, -0.7]) {
      add(tube(V(-0.05, 0.04, z), V(-0.05, 1.9, z), 0.035));
      add(box(V(0, BAR - 0.04, z), [0.12, 0.05, 0.06], PALETTE.marker));
    }
    add(box(V(-0.05, 0.03, 0), [0.4, 0.05, 1.6], PALETTE.frameDark));
    const A = V(1.12, 0.1, 0);
    const Lb = BODY.thigh + BODY.shin - 0.01;
    let j;
    return {
      pose(k, act) {
        const S = circles(A, Lb + 0.45, V(0, BAR, 0), lerp(0.58, 0.2, k));
        const dir = S.clone().sub(A).normalize();
        const P = A.clone().addScaledVector(dir, Lb);
        const lean = (Math.atan2(-dir.x, dir.y) * 180) / Math.PI;
        j = torso(P, lean, { headTilt: lerp(0, 12, k) });
        for (const [s, z] of SIDES) {
          leg(j, s, A.clone().setZ(z * 0.1), V(0.15, 1, 0), dir.clone().negate().add(V(0, 0.3, 0)), X);
          hold(j, s, V(0, BAR, z * 0.32), V(0.4, -1, z * 0.9), 0.05);
        }
        man.update(j, { back: act, upperArm: act * 0.5, core: 0.3 });
      },
      markers: () => [
        { n: 1, at: V(0, BAR + 0.1, 0.55) },
        { n: 2, at: j.handL.clone().add(V(-0.05, 0.12, 0.12)) },
        { n: 3, at: j.heelL.clone().add(V(0.05, 0.08, 0.16)) },
      ],
    };
  },
});

const superman = scene({
  id: 'superman',
  phases: rep({ up: 0.9, hold: 0.8, down: 1.4 }),
  view: [32, 14, 4.0],
  target: V(0.05, 0.25, 0),
  build({ add, man }) {
    mat(add, -1.1, 1.1);
    let j;
    return {
      pose(k, act) {
        const P = V(-0.05, 0.12, 0);
        j = torso(P, lerp(-90, -80, k), { headTilt: lerp(0, -4, k) });
        for (const [s, z] of SIDES) {
          const ank = V(-0.9, lerp(0.07, 0.2, k), z * 0.12);
          leg(j, s, ank, V(-1, -0.15, 0), V(0, -1, 0), Y);
          const w = j['shoulder' + s].clone().addScaledVector(j.up, 0.56).add(V(0, lerp(0, 0.06, k), z * 0.06));
          arm(j, s, w, w.clone().addScaledVector(j.up, 0.1), V(0, 1, z));
        }
        man.update(j, { back: act, glutes: act * 0.6 });
      },
      markers: () => [
        { n: 1, at: j.pelvis.clone().add(V(0, 0.15, 0.22)) },
        { n: 2, at: j.handL.clone().add(V(0.05, 0.1, 0.12)) },
      ],
    };
  },
});

const rackPull = scene({
  id: 'rack-pull',
  phases: [
    { name: 'pronto', dur: 0.5, from: 0, to: 0, active: 0.4 },
    { name: 'tira', dur: 1.1, from: 0, to: 1, active: 1 },
    { name: 'in piedi', dur: 0.4, from: 1, to: 1, active: 0.6 },
    { name: 'giu', dur: 1.5, from: 1, to: 0, active: 0.6 },
  ],
  view: [35, 8, 4.8],
  target: V(0.0, 0.8, 0),
  build({ add, man }) {
    for (const z of [0.62, -0.62]) {
      add(tube(V(-0.35, 0.04, z), V(-0.35, 1.85, z), 0.035));
      add(tube(V(0.35, 0.04, z), V(0.35, 1.85, z), 0.035));
      add(tube(V(-0.4, 0.5, z), V(0.4, 0.5, z), 0.025, PALETTE.marker));
    }
    const bb = add(barbell({ plates: 2 }));
    let j;
    return {
      pose(k, act) {
        j = torso(V(lerp(-0.17, -0.03, k), lerp(0.84, 0.94, k), 0), lerp(-36, 0, k), { headTilt: lerp(-14, 0, k) });
        standLegs(j, -0.04, 0.12, 6, V(1, 0.2, 0));
        const bar = V(0.06 + 0.03 * k, Math.max(0.53, j.shoulderL.y - 0.63), 0);
        for (const [s, z] of SIDES) hold(j, s, bar.clone().add(V(0, 0, z * 0.25)), V(-1, 0, z * 0.2));
        bb.position.copy(bar);
        man.update(j, { back: act, glutes: act * 0.8, thigh: act * 0.5 });
      },
      markers: () => [
        { n: 1, at: V(0.3, 0.58, 0.66) },
        { n: 2, at: j.toeL.clone().add(V(0.1, 0.02, 0.15)) },
        { n: 3, at: j.pelvis.clone().add(V(-0.12, 0.1, 0.2)) },
      ],
    };
  },
});

// ---------- braccia ----------

const reverseCurl = scene({
  id: 'curl-inverso',
  phases: rep({ up: 0.9, hold: 0.4, down: 2.1 }),
  view: [40, 6, 4.0],
  target: V(0.05, 1.05, 0),
  build({ add, man }) {
    const bar = add(barbell({ half: 0.65, plateR: 0.13, plates: 1 }));
    let j;
    return {
      pose(k, act) {
        j = torso(V(-0.02, 0.93, 0), 0);
        standLegs(j, 0, 0.12);
        for (const [s, z] of SIDES) forearm(j, s, j['shoulder' + s].clone().add(V(0.04, -0.297, z * 0.015)), lerp(12, 128, k));
        bar.position.copy(j.handL).setZ(0);
        man.update(j, { forearm: act, upperArm: act * 0.6 });
      },
      markers: () => [
        { n: 1, at: j.toeL.clone().add(V(0.08, 0.05, 0.12)) },
        { n: 2, at: j.elbowL.clone().add(V(-0.06, 0, 0.14)) },
      ],
    };
  },
});

const closePushup = scene({
  id: 'piegamenti-presa-stretta',
  phases: [
    { name: 'in alto', dur: 0.4, from: 0, to: 0, active: 0.3 },
    { name: 'giu', dur: 1.8, from: 0, to: 1, active: 0.7 },
    { name: 'in basso', dur: 0.15, from: 1, to: 1, active: 0.8 },
    { name: 'su', dur: 1.0, from: 1, to: 0, active: 1 },
  ],
  view: [22, 14, 4.2],
  target: V(-0.1, 0.35, 0),
  build({ man }) {
    const A = V(-0.95, 0.16, 0);
    const handX = A.x + LINE * Math.cos(Math.asin((0.62 - A.y) / LINE));
    let j;
    return {
      pose(k, act) {
        const b = straightBody(A, lerp(0.62, 0.26, k));
        j = torso(b.pelvis, b.lean, { headTilt: 0 });
        toesDown(j, A, 0.1);
        for (const [s, z] of SIDES) {
          const w = V(handX + 0.02, 0.08, z * 0.12);
          arm(j, s, w, w.clone().add(V(0.08, -0.04, 0)), V(-1, 0.35, z * 0.15));
        }
        man.update(j, { upperArm: act, chest: act * 0.5, core: 0.3 });
      },
      markers: () => [
        { n: 1, at: j.handL.clone().add(V(0.06, 0.08, 0.14)) },
        { n: 2, at: j.pelvis.clone().add(V(0, 0.2, 0.2)) },
      ],
    };
  },
});

// ---------- addome ----------

/** Alternato sinistra-destra: v da -1 a 1. */
const alternate = (d = 0.8) => [
  { name: 'centro', dur: 0.2, from: 0, to: 0, active: 0.6 },
  { name: 'sinistra', dur: d, from: 0, to: 1, active: 1 },
  { name: 'tieni', dur: 0.2, from: 1, to: 1, active: 0.9 },
  { name: 'destra', dur: 2 * d, from: 1, to: -1, active: 1 },
  { name: 'tieni', dur: 0.2, from: -1, to: -1, active: 0.9 },
  { name: 'centro', dur: d, from: -1, to: 0, active: 0.8 },
];

const deadBug = scene({
  id: 'dead-bug',
  phases: alternate(1.0),
  view: [35, 22, 3.8],
  target: V(0.1, 0.35, 0),
  build({ add, man }) {
    mat(add, -1.0, 1.2);
    let j;
    return {
      pose(v, act) {
        const P = V(0.05, 0.12, 0);
        j = torso(P, 90, { headTilt: 6 });
        for (const [s, z] of SIDES) {
          const armOut = s === 'L' ? Math.max(0, v) : Math.max(0, -v);
          const legOut = s === 'L' ? Math.max(0, -v) : Math.max(0, v);
          const th = deg(lerp(0, 80, armOut));
          const w = j['shoulder' + s].clone().add(V(-Math.sin(th) * 0.56, Math.cos(th) * 0.56, z * 0.02));
          arm(j, s, w, w.clone().add(V(-Math.sin(th), Math.cos(th), 0).multiplyScalar(0.1)), V(0.3, 0, z));
          const tuck = j['hip' + s].clone().add(V(0.43, 0.44, 0));
          const out = j['hip' + s].clone().add(V(0.85, 0.12, 0));
          const ank = tuck.lerp(out, legOut).setZ(z * 0.11);
          leg(j, s, ank, V(1, 0.4, 0), V(0, 1, 0), V(0.2, -1, 0));
        }
        man.update(j, { core: act });
      },
      markers: () => [
        { n: 1, at: j.handL.clone().add(V(0.05, 0.1, 0.12)) },
        { n: 2, at: j.kneeL.clone().add(V(0.0, 0.12, 0.14)) },
        { n: 3, at: j.pelvis.clone().add(V(0.05, 0.12, 0.22)) },
      ],
    };
  },
});

const bicycle = scene({
  id: 'crunch-bicicletta',
  phases: alternate(0.7),
  view: [38, 20, 3.8],
  target: V(0.15, 0.35, 0),
  build({ add, man }) {
    mat(add, -1.0, 1.2);
    let j;
    return {
      pose(v, act) {
        const P = V(0.05, 0.12, 0);
        j = torso(P, 64, { headTilt: 22 });
        for (const [s, z] of SIDES) {
          const w = j.head.clone().addScaledVector(j.up, -0.04).addScaledVector(j.front, -0.08).add(V(0, 0, z * 0.1));
          arm(j, s, w, w.clone().add(V(0, 0, -z * 0.05)), V(0, 0.1, z));
          const tucked = s === 'L' ? clamp01(v) : clamp01(-v);
          const tuck = j['hip' + s].clone().add(V(0.32, 0.36, 0));
          const out = j['hip' + s].clone().add(V(0.84, 0.2, 0));
          const ank = out.lerp(tuck, tucked).setZ(z * 0.11);
          leg(j, s, ank, V(1, 0.2, 0), V(0.2, 1, 0), V(0, -1, 0));
        }
        turnBody(j, new THREE.Quaternion().setFromAxisAngle(j.up.clone(), deg(-28 * v)), j.pelvis.clone(), UPPER);
        man.update(j, { core: act });
      },
      markers: () => [
        { n: 1, at: j.elbowL.clone().add(V(0, 0.12, 0.12)) },
        { n: 2, at: j.kneeR.clone().add(V(0.05, 0.12, -0.12)) },
      ],
    };
  },
});

const sideBend = scene({
  id: 'flessioni-laterali',
  phases: rep({ start: 0.3, up: 1.2, hold: 0.3, down: 1.4, act: [0.4, 1, 0.8, 0.7] }),
  view: [82, 6, 4.2],
  target: V(0, 1.0, 0),
  build({ add, man }) {
    const d = add(dumbbell(0.065));
    let j;
    return {
      pose(k, act) {
        j = torso(V(0, 0.93, 0), 0);
        standLegs(j, 0, 0.15, 6);
        const w = j.shoulderR.clone().add(V(0.02, -0.56, -0.05));
        arm(j, 'R', w, w.clone().add(V(0, -0.1, 0)), V(-1, 0, 0));
        const wl = j.hipL.clone().add(V(0.02, 0.1, 0.12));
        arm(j, 'L', wl, wl.clone().add(V(0.05, -0.06, -0.04)), V(-0.4, 0, 1));
        const q = new THREE.Quaternion().setFromAxisAngle(X, deg(lerp(-22, 10, k)));
        turnBody(j, q, j.pelvis.clone().add(V(0, 0.08, 0)), UPPER);
        orient(d, X).position.copy(j.handR);
        man.update(j, { core: act });
      },
      markers: () => [
        { n: 1, at: j.toeL.clone().add(V(0.08, 0.05, 0.12)) },
        { n: 2, at: j.handL.clone().add(V(0.08, 0.05, 0.12)) },
      ],
    };
  },
});

const pallof = scene({
  id: 'pallof-press',
  phases: rep({ up: 0.9, hold: 1.2, down: 1.2, act: [0.6, 1, 1, 0.8] }),
  view: [60, 10, 4.6],
  target: V(0.1, 1.0, 0.25),
  build({ add, man }) {
    const tw = tower(add, 0.1, 1.0, 2.0, { rot: Math.PI / 2 });
    const pl = V(0.1, 1.18, 0.84);
    pulley(add, pl, X);
    const c = cable(add);
    const g = add(tube(V(0, -0.06, 0), V(0, 0.06, 0), 0.017, PALETTE.steel));
    let j;
    return {
      pose(k, act) {
        j = torso(V(-0.02, 0.9, 0), -2);
        standLegs(j, 0, 0.17, 8);
        const p = j.chest.clone().add(V(lerp(0.14, 0.56, k), -0.08, 0));
        for (const [s, z] of SIDES) hold(j, s, p.clone().setZ(z * 0.03), V(0, -1, z * 0.6));
        g.position.copy(p);
        c(p, pl);
        tw.move(0.02);
        man.update(j, { core: act });
      },
      markers: () => [
        { n: 1, at: pl.clone().add(V(0.12, 0.1, 0)) },
        { n: 2, at: j.toeR.clone().add(V(0.08, 0.05, -0.12)) },
        { n: 3, at: j.handL.clone().add(V(0.05, 0.12, 0.08)) },
      ],
    };
  },
});

const woodchop = scene({
  id: 'woodchopper',
  phases: rep({ up: 1.0, hold: 0.3, down: 1.6 }),
  view: [70, 10, 4.8],
  target: V(0.1, 1.05, 0.2),
  build({ add, man }) {
    const tw = tower(add, 0.25, 1.05, 2.2, { rot: Math.PI / 2 });
    const pl = V(0.25, 2.0, 0.88);
    pulley(add, pl, X);
    const c = cable(add);
    const g = add(tube(V(0, -0.06, 0), V(0, 0.06, 0), 0.017, PALETTE.steel));
    let j;
    return {
      pose(k, act) {
        j = torso(V(-0.02, lerp(0.92, 0.88, k), 0), -4);
        standLegs(j, 0, 0.2, 14);
        const q = new THREE.Quaternion().setFromAxisAngle(Y, deg(lerp(-38, 42, k)));
        turnBody(j, q, j.pelvis.clone(), ['chest', 'neck', 'neckTop', 'head', 'shoulderL', 'shoulderR']);
        const hi = j.shoulderL.clone().add(V(0.15, 0.42, 0.22));
        const lo = j.hipR.clone().add(V(0.32, 0.02, -0.25));
        const p = hi.lerp(lo, k);
        for (const [s, z] of SIDES) hold(j, s, p.clone().add(V(0, 0, z * 0.03)), V(0, -1, z));
        g.position.copy(p);
        c(p, pl);
        tw.move(0.3 * k);
        man.update(j, { core: act, upperArm: act * 0.3, back: act * 0.3 });
      },
      markers: () => [
        { n: 1, at: pl.clone().add(V(0.12, 0.1, 0)) },
        { n: 2, at: j.handL.clone().add(V(0.05, 0.12, 0.08)) },
      ],
    };
  },
});

const vUp = scene({
  id: 'v-up',
  phases: rep({ start: 0.4, up: 0.9, hold: 0.3, down: 1.5 }),
  view: [30, 14, 4.2],
  target: V(0.05, 0.4, 0),
  build({ add, man }) {
    mat(add, -1.2, 1.2);
    let j;
    return {
      pose(k, act) {
        const P = V(0.0, 0.12, 0);
        j = torso(P, lerp(89, 42, k), { headTilt: lerp(0, 18, k) });
        const b = deg(lerp(4, 50, k));
        const dir = V(Math.cos(b), Math.sin(b), 0);
        for (const [s, z] of SIDES) {
          leg(j, s, j['hip' + s].clone().addScaledVector(dir, 0.86).setZ(z * 0.09), dir, V(-Math.sin(b), Math.cos(b), 0), V(Math.sin(b), -Math.cos(b), 0));
        }
        const toes = j.ankleL.clone().lerp(j.ankleR, 0.5);
        for (const [s, z] of SIDES) {
          const sh = j['shoulder' + s];
          const reach = toes.clone().sub(sh).normalize();
          const d = j.up.clone().lerp(reach, k).normalize();
          const w = sh.clone().addScaledVector(d, 0.56).add(V(0, 0, -z * 0.02));
          arm(j, s, w, w.clone().addScaledVector(d, 0.1), V(0, 0, z).addScaledVector(j.front, 0.3));
        }
        man.update(j, { core: act, thigh: act * 0.3 });
      },
      markers: () => [
        { n: 1, at: j.ankleL.clone().add(V(0.05, 0.1, 0.14)) },
        { n: 2, at: j.handL.clone().add(V(-0.05, 0.1, 0.12)) },
      ],
    };
  },
});

// ---------- funzionale e HYROX ----------

const burpee = scene({
  id: 'burpee',
  phases: [
    { name: 'in piedi', dur: 0.3, from: 0, to: 0, active: 0.4 },
    { name: 'giu', dur: 0.55, from: 0, to: 1, active: 0.8 },
    { name: 'gambe indietro', dur: 0.35, from: 1, to: 2, active: 1 },
    { name: 'plank', dur: 0.25, from: 2, to: 2, active: 0.9 },
    { name: 'gambe avanti', dur: 0.35, from: 2, to: 1, active: 1 },
    { name: 'salto', dur: 0.7, from: 3, to: 4, active: 1 },
  ],
  view: [24, 10, 4.8],
  target: V(-0.15, 0.7, 0),
  build({ add, man }) {
    mat(add, -1.2, 0.9);
    const HX = 0.4;
    const A = V(HX - LINE * Math.cos(Math.asin((0.62 - 0.16) / LINE)), 0.16, 0);
    const plank = straightBody(A, 0.62);
    let j;
    return {
      pose(v, act) {
        const jump = v >= 3;
        const u = jump ? 1 - (v - 3) : v;
        const bump = jump ? 0.16 * Math.sin(Math.PI * (v - 3)) : 0;
        const ext = clamp01(u - 1);
        const sq = Math.min(1, u);
        let P, lean;
        if (u <= 1) {
          lean = lerp(0, -60, sq);
          P = V(lerp(0, -0.1, sq), lerp(0.93, 0.42, sq) + bump, 0);
        } else {
          lean = lerp(-60, plank.lean, ext);
          P = V(-0.1, 0.42, 0).lerp(plank.pelvis, ext);
        }
        j = torso(P, lean, { headTilt: lerp(0, -10, sq) });
        for (const [s, z] of SIDES) {
          const ank = V(lerp(0.0, A.x, ext), lerp(0.09, A.y, ext) + bump, z * lerp(0.13, 0.1, ext));
          const toe = V(1, 0, 0).lerp(V(-0.25, -1, 0), ext).normalize();
          const pole = V(1, 0.1, z * 0.1).lerp(V(0, -1, 0), ext);
          const sole = V(0, -1, 0).lerp(V(-1, 0.25, 0), ext);
          leg(j, s, ank, toe, pole, sole);
          const sh = j['shoulder' + s];
          const floor = V(HX, 0.08, z * 0.24);
          const side = sh.clone().add(V(0.03, -0.56, z * 0.05));
          const over = sh.clone().add(V(0.05, 0.56, z * 0.06));
          const w = jump && v > 3.3 ? side.clone().lerp(over, Math.sin(Math.PI * clamp01((v - 3.3) / 0.7))) : side.lerp(floor, clamp01(u * 1.15));
          arm(j, s, w, w.clone().add(V(0.08, -0.04, 0)), V(-0.6, 0.3, z));
        }
        man.update(j, { thigh: act * 0.8, chest: act * 0.6, upperArm: act * 0.4, core: act * 0.4 });
      },
      markers: () => [
        { n: 1, at: j.toeL.clone().add(V(0.08, 0.05, 0.14)) },
        { n: 2, at: V(-0.5, 0.05, 0.4) },
      ],
    };
  },
});

const jacks = scene({
  id: 'jumping-jack',
  phases: [
    { name: 'apri', dur: 0.35, from: 0, to: 1, active: 1 },
    { name: 'chiudi', dur: 0.35, from: 1, to: 0, active: 1 },
    { name: 'apri', dur: 0.35, from: 0, to: 1, active: 1 },
    { name: 'chiudi', dur: 0.35, from: 1, to: 0, active: 1 },
    { name: 'pausa', dur: 0.15, from: 0, to: 0, active: 0.5 },
  ],
  view: [72, 6, 4.6],
  target: V(0, 1.0, 0),
  build({ man }) {
    let j;
    return {
      pose(k, act) {
        const bump = 0.05 * Math.sin(Math.PI * k);
        j = torso(V(0, lerp(0.93, 0.9, k) + bump, 0), 0);
        for (const [s, z] of SIDES) {
          leg(j, s, V(0, 0.09 + bump * 0.8, z * lerp(0.1, 0.32, k)), V(1, 0, z * 0.2), V(1, 0.1, z * 0.2));
          const th = deg(lerp(8, 168, k));
          const w = j['shoulder' + s].clone().add(V(0.02, -Math.cos(th) * 0.56, z * Math.sin(th) * 0.56));
          arm(j, s, w, w.clone().add(V(0, -Math.cos(th), z * Math.sin(th)).multiplyScalar(0.1)), V(-1, 0, 0));
        }
        man.update(j, { thigh: act * 0.5, shin: act * 0.5, upperArm: act * 0.5 });
      },
      markers: () => [
        { n: 1, at: j.toeL.clone().add(V(0.08, 0.05, 0.12)) },
        { n: 2, at: j.handL.clone().add(V(0.05, 0.1, 0.12)) },
      ],
    };
  },
});

/** Pose chiave (bacino, busto, caviglie, braccia) interpolate a tratti: v da 0 a n. */
function keyPose(keys, v) {
  const i = Math.min(keys.length - 2, Math.floor(v));
  const t = v - i;
  const a = keys[i], b = keys[i + 1];
  const o = {};
  for (const k of Object.keys(a)) o[k] = lerp(a[k], b[k], t);
  return o;
}

const boxJump = scene({
  id: 'box-jump',
  phases: [
    { name: 'pronto', dur: 0.4, from: 0, to: 0, active: 0.3 },
    { name: 'carica', dur: 0.35, from: 0, to: 1, active: 0.7 },
    { name: 'salta', dur: 0.3, from: 1, to: 2, active: 1 },
    { name: 'atterra', dur: 0.3, from: 2, to: 3, active: 0.9 },
    { name: 'in piedi', dur: 0.5, from: 3, to: 4, active: 0.6 },
    { name: 'sul box', dur: 0.5, from: 4, to: 4, active: 0.2 },
  ],
  view: [20, 8, 5.0],
  target: V(0.4, 0.9, 0),
  build({ add, man }) {
    add(box(V(0.78, 0.25, 0), [0.5, 0.5, 0.6], PALETTE.pad));
    const K = [
      { px: 0.0, py: 0.93, lean: 0, ax: 0.02, ay: 0.09, arm: 8 },
      { px: -0.12, py: 0.64, lean: -38, ax: 0.02, ay: 0.09, arm: -45 },
      { px: 0.42, py: 1.32, lean: -12, ax: 0.48, ay: 0.66, arm: 125 },
      { px: 0.64, py: 1.1, lean: -32, ax: 0.76, ay: 0.59, arm: 60 },
      { px: 0.74, py: 1.43, lean: 0, ax: 0.76, ay: 0.59, arm: 8 },
    ];
    let j;
    return {
      pose(v, act) {
        const p = keyPose(K, v);
        j = torso(V(p.px, p.py, 0), p.lean, { headTilt: -6 });
        const air = v > 1 && v < 3;
        for (const [s, z] of SIDES) {
          leg(j, s, V(p.ax, p.ay, z * 0.13), air ? V(0.8, -0.6, 0) : X, V(1, 0.15, z * 0.1));
          const a = deg(p.arm);
          const w = j['shoulder' + s].clone().add(V(Math.sin(a) * 0.56, -Math.cos(a) * 0.56, z * 0.04));
          arm(j, s, w, w.clone().add(V(Math.sin(a), -Math.cos(a), 0).multiplyScalar(0.1)), V(-Math.cos(a), -Math.sin(a), 0).add(V(0, 0, z * 0.2)));
        }
        man.update(j, { thigh: act, glutes: act * 0.7, shin: act * 0.5 });
      },
      markers: () => [
        { n: 1, at: V(0.78, 0.6, 0.38) },
        { n: 2, at: j.toeL.clone().add(V(0.08, 0.05, 0.14)) },
      ],
    };
  },
});

const farmer = scene({
  id: 'farmer-walk',
  phases: [
    { name: 'fermo', dur: 0.3, from: 0, to: 0, active: 0.7 },
    { name: 'cammina', dur: 3.2, from: 0, to: 1, active: 1 },
    { name: 'fermo', dur: 0.3, from: 1, to: 1, active: 0.7 },
  ],
  view: [16, 8, 4.7],
  target: V(0.0, 0.9, 0),
  build({ add, man }) {
    const d = { L: add(dumbbell(0.085)), R: add(dumbbell(0.085)) };
    let j;
    return {
      pose(v, act) {
        const s = linear(v) * 4;
        const g = gait(s, 4, 0.3, -0.6);
        const px = (g.pos.L + g.pos.R) / 2 + 0.02;
        j = torso(V(px, 0.92 - 0.015 * Math.max(g.lift.L, g.lift.R), 0), 0);
        for (const [f, z] of SIDES) leg(j, f, V(g.pos[f], 0.09 + 0.09 * g.lift[f], z * 0.12), X, V(1, 0.15, z * 0.1));
        hang(j, 0.09);
        for (const [f] of SIDES) orient(d[f], X).position.copy(j['hand' + f]);
        man.update(j, { forearm: act, back: act * 0.5, core: act * 0.5 });
      },
      markers: () => [
        { n: 1, at: j.handL.clone().add(V(0.08, 0, 0.14)) },
        { n: 2, at: V(0.9, 0.05, 0.4) },
      ],
    };
  },
});

const thruster = scene({
  id: 'thruster',
  phases: [
    { name: 'pronto', dur: 0.4, from: 0, to: 0, active: 0.4 },
    { name: 'giu', dur: 1.2, from: 0, to: 1, active: 0.7 },
    { name: 'su e spingi', dur: 0.8, from: 1, to: 2, active: 1 },
    { name: 'in alto', dur: 0.25, from: 2, to: 2, active: 0.7 },
    { name: 'alle spalle', dur: 0.8, from: 2, to: 3, active: 0.5 },
  ],
  view: [40, 8, 4.6],
  target: V(0, 1.0, 0),
  build({ add, man }) {
    const d = { L: add(dumbbell(0.06)), R: add(dumbbell(0.06)) };
    let j;
    return {
      pose(v, act) {
        let sq, press;
        if (v <= 1) { sq = v; press = 0; } else if (v <= 2) { sq = 1 - (v - 1); press = clamp01((v - 1 - 0.35) / 0.65); } else { sq = 0; press = 1 - (v - 2); }
        const l = lerp(-4, -28, sq);
        const up = upOf(l);
        j = torso(V(0.02 - 0.42 * up.x, lerp(0.93, 0.52, sq), 0), l, { headTilt: lerp(0, -10, sq) });
        standLegs(j, 0, 0.17, 15, V(1, 0.1, 0));
        for (const [s, z] of SIDES) {
          const sh = j['shoulder' + s];
          const rack = sh.clone().add(V(0.14, 0.02, z * 0.02));
          const top = sh.clone().add(V(0.02, 0.55, z * 0.04));
          const w = rack.lerp(top, press);
          arm(j, s, w, w.clone().add(V(0, 0.1, 0)), V(1, -0.4, z * 0.4).lerp(V(0, -0.3, z), press));
          orient(d[s], X).position.copy(j['hand' + s]);
        }
        man.update(j, { thigh: act, glutes: act * 0.7, upperArm: act * 0.6 });
      },
      markers: () => [
        { n: 1, at: j.handL.clone().add(V(0.08, 0.05, 0.14)) },
        { n: 2, at: j.toeL.clone().add(V(0.08, 0.05, 0.12)) },
      ],
    };
  },
});

/** Corda fatta di tanti tubi sottili: set(points) la ridisegna. */
function rope(add, n, r = 0.018, color = 0x1f2a33) {
  const segs = Array.from({ length: n }, () => add(tube(V(), V(0, 1, 0), r, color)));
  return (pts) => { for (let i = 0; i < n; i++) setTube(segs[i], pts[i], pts[i + 1]); };
}

const battleRope = scene({
  id: 'battle-rope',
  phases: [{ name: 'onde', dur: 2.4, from: 0, to: 1, active: 1 }],
  view: [30, 12, 5.6],
  target: V(0.8, 0.7, 0),
  build({ add, man }) {
    const N = 22;
    const anchor = V(2.6, 0.25, 0);
    add(box(anchor.clone().add(V(0.05, -0.1, 0)), [0.12, 0.3, 0.12], PALETTE.frameDark));
    const ropes = { L: rope(add, N), R: rope(add, N) };
    let j;
    return {
      pose(v, act) {
        const t = linear(v);
        j = torso(V(-0.06, 0.74, 0), -24, { headTilt: -4 });
        standLegs(j, 0.0, 0.2, 12, V(1, 0.1, 0));
        for (const [s, z] of SIDES) {
          const ph = 2 * Math.PI * 4 * t + (s === 'L' ? 0 : Math.PI);
          const w = j.pelvis.clone().addScaledVector(j.front, 0.34).add(V(0.05, 0.06 + 0.16 * Math.sin(ph), z * 0.22));
          arm(j, s, w, w.clone().add(V(0.1, 0, 0)), V(-0.3, -1, z * 0.6));
          const h = j['hand' + s];
          const end = anchor.clone().add(V(0, 0, z * 0.05));
          const pts = [];
          for (let i = 0; i <= N; i++) {
            const u = i / N;
            const p = h.clone().lerp(end, u);
            p.y += 0.16 * (1 - u) * Math.sin(ph - 7 * u) - 0.25 * Math.sin(Math.PI * u) * 0.6;
            p.y = Math.max(0.03, p.y);
            pts.push(p);
          }
          ropes[s](pts);
        }
        man.update(j, { upperArm: act, core: act * 0.5, thigh: act * 0.3 });
      },
      markers: () => [
        { n: 1, at: anchor.clone().add(V(0, 0.25, 0.2)) },
        { n: 2, at: j.toeL.clone().add(V(0.08, 0.05, 0.14)) },
      ],
    };
  },
});

const sledPush = scene({
  id: 'spinta-slitta',
  phases: [
    { name: 'fermo', dur: 0.3, from: 0, to: 0, active: 0.7 },
    { name: 'spingi', dur: 3.4, from: 0, to: 1, active: 1 },
    { name: 'fermo', dur: 0.3, from: 1, to: 1, active: 0.7 },
  ],
  view: [18, 8, 5.6],
  target: V(0.3, 0.7, 0),
  build({ add, man }) {
    const sled = new THREE.Group();
    sled.add(box(V(0, 0.05, 0), [0.8, 0.06, 0.55], PALETTE.frameDark));
    for (const z of [0.25, -0.25]) {
      sled.add(tube(V(-0.32, 0.06, z), V(-0.36, 1.05, z), 0.025));
      sled.add(tube(V(-0.3, 0.02, z), V(0.4, 0.02, z), 0.02, PALETTE.steel));
    }
    sled.add(tube(V(0.1, 0.08, 0), V(0.1, 0.4, 0), 0.025, PALETTE.steel));
    for (let i = 0; i < 3; i++) sled.add(disc(V(0.1, 0.12 + i * 0.05, 0), Y, 0.22, 0.045));
    add(sled);
    let j;
    return {
      pose(v, act) {
        const s = linear(v) * 6;
        const g = gait(s, 6, 0.22, -1.0);
        const px = (g.pos.L + g.pos.R) / 2 + 0.18;
        j = torso(V(px, 0.84, 0), -52, { headTilt: -8 });
        for (const [f, z] of SIDES) leg(j, f, V(g.pos[f], 0.09 + 0.08 * g.lift[f], z * 0.13), V(1, -0.25, 0), V(1, 0.2, z * 0.1), V(-0.2, -1, 0));
        const sx = px + 0.88;
        sled.position.set(sx, 0, 0);
        for (const [f, z] of SIDES) hold(j, f, V(sx - 0.355, 0.98, z * 0.25), V(-0.3, -1, z * 0.6));
        man.update(j, { thigh: act, glutes: act * 0.8, shin: act * 0.5 });
      },
      markers: () => [
        { n: 1, at: V(1.2, 0.5, 0.3) },
        { n: 2, at: j.handL.clone().add(V(0.05, 0.12, 0.12)) },
      ],
    };
  },
});

const jumpRope = scene({
  id: 'salto-corda',
  phases: [{ name: 'salti', dur: 1.6, from: 0, to: 1, active: 1 }],
  view: [72, 10, 4.6],
  target: V(0, 0.9, 0),
  build({ add, man }) {
    const N = 24;
    const r = rope(add, N, 0.008, 0x111111);
    const handles = { L: add(tube(V(0, -0.06, 0), V(0, 0.06, 0), 0.016, PALETTE.marker)), R: add(tube(V(0, -0.06, 0), V(0, 0.06, 0), 0.016, PALETTE.marker)) };
    let j;
    return {
      pose(v, act) {
        const t = linear(v);
        const th = Math.PI / 2 - 2 * Math.PI * 2 * t;
        const bump = 0.07 * Math.max(0, -Math.cos(4 * Math.PI * t));
        j = torso(V(0, 0.91 + bump, 0), -2);
        for (const [s, z] of SIDES) {
          leg(j, s, V(0.02, 0.1 + bump, z * 0.1), V(1, -0.6 * bump / 0.07, 0), V(1, 0.1, z * 0.1));
          const w = j['hip' + s].clone().add(V(0.08 + 0.04 * Math.cos(th), 0.02 + 0.04 * Math.sin(th), z * 0.2));
          arm(j, s, w, w.clone().add(V(0.05, -0.02, z * 0.04)), V(-1, 0, z * 0.3));
          handles[s].position.copy(j['hand' + s]);
        }
        const hl = j.handL, hr = j.handR;
        const mid = hl.clone().lerp(hr, 0.5);
        const rad = V(Math.cos(th), Math.sin(th), 0);
        const pts = [];
        for (let i = 0; i <= N; i++) {
          const u = i / N;
          const p = hl.clone().lerp(hr, u);
          p.z *= 1.25;
          p.addScaledVector(rad, 0.88 * Math.sin(Math.PI * u));
          p.y = Math.max(0.01, p.y);
          void mid;
          pts.push(p);
        }
        r(pts);
        man.update(j, { shin: act, thigh: act * 0.4, forearm: act * 0.3 });
      },
      markers: () => [
        { n: 1, at: j.handL.clone().add(V(0.05, 0.1, 0.12)) },
        { n: 2, at: j.elbowL.clone().add(V(-0.05, 0.05, 0.14)) },
      ],
    };
  },
});

const rower = scene({
  id: 'vogatore',
  phases: [
    { name: 'attacco', dur: 0.25, from: 0, to: 0, active: 0.4 },
    { name: 'spinta', dur: 0.8, from: 0, to: 1, active: 1 },
    { name: 'finale', dur: 0.2, from: 1, to: 1, active: 0.6 },
    { name: 'ritorno', dur: 1.4, from: 1, to: 0, active: 0.3 },
  ],
  view: [25, 12, 4.8],
  target: V(0.2, 0.6, 0),
  build({ add, man }) {
    add(box(V(0.05, 0.2, 0), [2.0, 0.05, 0.12], PALETTE.frame));
    for (const x of [-0.9, 0.95]) add(box(V(x, 0.1, 0), [0.1, 0.2, 0.45], PALETTE.frameDark));
    add(disc(V(1.1, 0.5, 0), Zv, 0.27, 0.2, 0x24272b));
    add(box(V(0.62, 0.32, 0), [0.04, 0.26, 0.36], PALETTE.pad, deg(-35)));
    const seatPad = add(box(V(), [0.34, 0.06, 0.3], PALETTE.pad));
    const chain = cable(add);
    const handle = add(tube(V(0, 0, -0.24), V(0, 0, 0.24), 0.017, PALETTE.steel));
    let j;
    return {
      pose(d, act) {
        const lg = clamp01(d / 0.6), bk = clamp01((d - 0.35) / 0.4), am = clamp01((d - 0.65) / 0.35);
        const P = V(lerp(0.16, -0.3, lg), 0.4, 0);
        seatPad.position.set(P.x, 0.3, 0);
        j = torso(P, lerp(-24, 20, bk), { headTilt: lerp(-8, 8, bk) });
        for (const [s, z] of SIDES) leg(j, s, V(0.56, 0.38, z * 0.11), V(0.55, 0.85, 0), V(0, 1, z * 0.1), V(0.85, -0.55, 0));
        const sh = j.shoulderL.clone().setZ(0);
        const reach = sh.clone().add(V(0.56 * Math.cos(deg(12)), -0.56 * Math.sin(deg(12)), 0));
        const ribs = j.pelvis.clone().addScaledVector(j.up, 0.3).addScaledVector(j.front, 0.16).setZ(0);
        const p = reach.lerp(ribs, am);
        for (const [s, z] of SIDES) hold(j, s, p.clone().setZ(z * 0.19), V(-0.3, -0.2, z));
        handle.position.copy(p);
        chain(p, V(1.0, 0.52, 0));
        man.update(j, { thigh: act, back: act * 0.7, upperArm: act * 0.4 });
      },
      markers: () => [
        { n: 1, at: j.toeL.clone().add(V(0.05, 0.1, 0.14)) },
        { n: 2, at: j.handL.clone().add(V(0.05, 0.1, 0.12)) },
      ],
    };
  },
});

export default [
  gluteKickback, trapDeadlift, nordic, sumoDb, pullThrough,
  tBarRow, invertedRow, superman, rackPull,
  reverseCurl, closePushup,
  deadBug, bicycle, sideBend, pallof, woodchop, vUp,
  burpee, jacks, boxJump, farmer, thruster, battleRope, sledPush, jumpRope, rower,
];
