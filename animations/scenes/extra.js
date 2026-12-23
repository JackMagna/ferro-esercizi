// Esercizi aggiunti a dicembre 2026: panche, braccia, spalle, gambe e addome. Codice MIT, animazioni CC BY-SA 4.0.
import * as THREE from 'three';
import {
  V, PALETTE, BODY, torso, leg, arm, pad, tube, box, disc, deg, lerp,
  rep, scene, seat, bench, barbell, dumbbell, orient, standLegs, seatedLegs, forearm, hold, SIDES,
  tower, cable, pulley, lever, grip, turnBody,
} from '../lib/kit.js';
import { downUp, backSquat } from './free.js';

const UP = V(0, 1, 0);
const X = V(1, 0, 0);
const Zv = V(0, 0, 1);

export const mat = (add, x0 = -1.0, x1 = 0.9, w = 0.7) => add(box(V((x0 + x1) / 2, 0.012, 0), [x1 - x0, 0.02, w], 0x2f4a3f));

/** Mano chiusa su p con il polso già deciso: avambraccio da elbow a wrist. */
export function setForearm(j, s, elbow, wrist) {
  j['elbow' + s] = elbow;
  j['wrist' + s] = wrist;
  j['hand' + s] = wrist.clone().addScaledVector(wrist.clone().sub(elbow).normalize(), 0.07);
}

/** Polso a distanza fissa dal gomito, lungo dir. */
const wristFrom = (elbow, dir) => elbow.clone().addScaledVector(dir.clone().normalize(), BODY.forearm);

// ---------- sdraiati sulla panca ----------

/** Panca: piana (lean 90), inclinata (<90) o declinata (>90). */
function lyingBench(add, P, lean, { rack = false, smithX = null } = {}) {
  const t = torso(P, lean);
  if (lean === 90) bench(add, -0.9, 0.42, 0.46);
  else if (lean < 90) seat(add, P, lean, { backLen: 0.9 });
  else {
    add(pad(P.clone().addScaledVector(t.up, 0.32).addScaledVector(t.front, -0.155), t.up, t.front, [0.95, 0.09, 0.3]));
    add(tube(V(-0.1, 0.03, 0), V(-0.1, 0.42, 0), 0.04));
    add(tube(V(0.55, 0.03, 0), V(0.5, 0.48, 0), 0.04));
    add(tube(V(0.5, 0.5, -0.2), V(0.5, 0.5, 0.2), 0.05, PALETTE.pad));
    add(box(V(0.2, 0.03, 0), [1.1, 0.05, 0.12], PALETTE.frameDark));
  }
  if (rack) {
    const rx = t.shoulderL.x - 0.12;
    for (const z of [0.55, -0.55]) {
      add(tube(V(rx, 0.04, z), V(rx, t.shoulderL.y + 0.68, z), 0.035));
      add(tube(V(rx, t.shoulderL.y + 0.64, z), V(rx + 0.1, t.shoulderL.y + 0.64, z), 0.02, PALETTE.steel));
    }
  }
  if (smithX !== null) {
    for (const z of [0.62, -0.62]) add(tube(V(smithX, 0.04, z), V(smithX, 2.0, z), 0.03, PALETTE.steel));
    add(tube(V(smithX - 0.25, 2.0, 0.62), V(smithX - 0.25, 2.0, -0.62), 0.04));
    for (const z of [0.62, -0.62]) add(tube(V(smithX - 0.25, 0.04, z), V(smithX - 0.25, 2.0, z), 0.04));
  }
  return t;
}

function lyingLegs(j, lean) {
  if (lean > 90) {
    for (const [s, z] of SIDES) leg(j, s, V(0.62, 0.42, z * 0.1), V(0.3, -1, 0), V(0.6, 1, z * 0.1), V(-1, -0.3, 0));
  } else if (lean < 90) seatedLegs(j, 0.5, 0.2);
  else for (const [s, z] of SIDES) leg(j, s, V(0.66, 0.09, z * 0.25), V(1, 0, z * 0.2), V(0.2, 1, z * 0.25));
}

/** Distensione con bilanciere sdraiati: up = quanto in alto sul busto arriva la barra. */
function barPress(id, { lean, P, up: u, gripZ = 0.36, rack = true, smith = false, act, marks }) {
  return scene({
    id,
    phases: downUp({ down: 2.0, up: 1.0, bottom: 0.15 }),
    view: [30, 22, 4.7],
    target: V(-0.1, 0.8, 0),
    build({ add, man }) {
      const t0 = torso(P, lean);
      const topX = t0.shoulderL.clone().addScaledVector(t0.front, 0.6).x + 0.02;
      lyingBench(add, P, lean, { rack: rack && !smith, smithX: smith ? topX : null });
      const bb = add(barbell({ plates: 1 }));
      let j;
      return {
        pose(k, a) {
          j = torso(P, lean);
          lyingLegs(j, lean);
          const top = j.shoulderL.clone().setZ(0).addScaledVector(j.front, 0.6).add(V(0.02, 0, 0));
          const bottom = P.clone().addScaledVector(j.up, u).addScaledVector(j.front, 0.18);
          if (smith) bottom.x = top.x;
          const p = top.lerp(bottom, k);
          for (const [s, z] of SIDES) hold(j, s, p.clone().setZ(z * gripZ), V(0.3, -1, z * 0.8).addScaledVector(j.up, 0.3));
          bb.position.copy(p).setZ(0);
          man.update(j, act(a));
        },
        markers: () => marks(j),
      };
    },
  });
}

const chestAct = (a) => ({ chest: a, upperArm: a * 0.5 });
const inclineBar = barPress('panca-inclinata-bilanciere', {
  lean: 57, P: V(0, 0.6, 0), up: 0.4, act: chestAct,
  marks: (j) => [{ n: 1, at: j.chest.clone().add(V(-0.15, -0.1, 0.25)) }, { n: 3, at: j.handL.clone().add(V(0.05, 0.1, 0.1)) }],
});
const declineBar = barPress('panca-declinata', {
  lean: 106, P: V(0.15, 0.64, 0), up: 0.28, act: chestAct,
  marks: (j) => [{ n: 1, at: j.ankleL.clone().add(V(0.05, 0.12, 0.14)) }, { n: 3, at: j.handL.clone().add(V(0.05, 0.12, 0.08)) }],
});
const closeGrip = barPress('panca-presa-stretta', {
  lean: 90, P: V(0.15, 0.58, 0), up: 0.27, gripZ: 0.2, act: (a) => ({ upperArm: a, chest: a * 0.5 }),
  marks: (j) => [{ n: 2, at: j.handL.clone().add(V(0.05, 0.12, 0.08)) }, { n: 3, at: j.chest.clone().add(V(0.08, -0.12, 0.25)) }],
});
const smithBench = barPress('panca-multipower', {
  lean: 90, P: V(0.15, 0.58, 0), up: 0.33, smith: true, act: chestAct,
  marks: (j) => [{ n: 1, at: j.chest.clone().add(V(0.1, 0.12, 0.25)) }, { n: 3, at: j.handL.clone().add(V(0.05, 0.12, 0.08)) }],
});

/** Sdraiati sulla panca piana con un movimento delle braccia diverso dalla distensione. */
function flatScene(id, { phases, view = [30, 22, 4.5], move, props: makeProps, act, marks }) {
  return scene({
    id, phases, view, target: V(-0.15, 0.75, 0),
    build({ add, man }) {
      const P = V(0.15, 0.58, 0);
      lyingBench(add, P, 90);
      const props = makeProps(add);
      let j;
      return {
        pose(k, a) {
          j = torso(P, 90);
          lyingLegs(j, 90);
          move(j, k, props);
          man.update(j, act(a));
        },
        markers: () => marks(j),
      };
    },
  });
}

const flyes = flatScene('croci-manubri', {
  phases: downUp({ down: 2.0, up: 1.1, bottom: 0.15 }),
  view: [70, 24, 4.6],
  props: (add) => ({ L: add(dumbbell(0.065)), R: add(dumbbell(0.065)) }),
  move(j, k, d) {
    const th = deg(lerp(4, 74, k));
    for (const [s, z] of SIDES) {
      const p = j['shoulder' + s].clone().add(V(0, 0.56 * Math.cos(th), z * 0.56 * Math.sin(th)));
      hold(j, s, p, V(0, -0.4, z).addScaledVector(j.up, 0.5));
      orient(d[s], X).position.copy(j['hand' + s]);
    }
  },
  act: (a) => ({ chest: a, upperArm: a * 0.3 }),
  marks: (j) => [{ n: 2, at: j.handL.clone().add(V(0.05, 0.12, 0.08)) }, { n: 3, at: j.chest.clone().add(V(0.1, 0.12, 0.25)) }],
});

const pullover = flatScene('pullover', {
  phases: downUp({ down: 2.0, up: 1.2, bottom: 0.2 }),
  props: (add) => ({ d: add(dumbbell(0.07)) }),
  move(j, k, { d }) {
    const th = deg(lerp(5, 95, k));
    const c = j.shoulderL.clone().setZ(0);
    const p = c.clone().addScaledVector(j.front, 0.56 * Math.cos(th)).addScaledVector(j.up, 0.56 * Math.sin(th));
    for (const [s, z] of SIDES) hold(j, s, p.clone().setZ(z * 0.05), V(0, 0, z).addScaledVector(j.up, -0.5));
    orient(d, Zv).position.copy(j.handL.clone().lerp(j.handR, 0.5));
  },
  act: (a) => ({ chest: a, back: a * 0.6, upperArm: a * 0.3 }),
  marks: (j) => [{ n: 1, at: j.toeL.clone().add(V(0.08, 0.05, 0.12)) }, { n: 2, at: j.handL.clone().add(V(0.05, 0.12, 0.1)) }],
});

const french = flatScene('french-press', {
  phases: downUp({ down: 1.9, up: 1.0, bottom: 0.15 }),
  props: (add) => ({ bar: add(barbell({ half: 0.62, plateR: 0.12, plates: 1 })) }),
  move(j, k, { bar }) {
    const armDir = j.front.clone().multiplyScalar(Math.cos(deg(14))).addScaledVector(j.up, Math.sin(deg(14)));
    const a = deg(lerp(0, 118, k));
    for (const [s, z] of SIDES) {
      const el = j['shoulder' + s].clone().addScaledVector(armDir, BODY.upperArm).add(V(0, 0, -z * 0.03));
      const dir = armDir.clone().multiplyScalar(Math.cos(a)).addScaledVector(j.up, Math.sin(a));
      setForearm(j, s, el, wristFrom(el, dir).add(V(0, 0, -z * 0.02)));
    }
    bar.position.copy(j.handL.clone().lerp(j.handR, 0.5));
  },
  act: (a) => ({ upperArm: a }),
  marks: (j) => [{ n: 1, at: j.toeL.clone().add(V(0.08, 0.05, 0.12)) }, { n: 2, at: j.handL.clone().add(V(0.05, 0.12, 0.1)) }],
});

const legRaiseBench = flatScene('leg-raise-panca', {
  phases: rep({ up: 1.1, hold: 0.3, down: 2.0, act: [0.4, 1, 0.9, 0.8] }),
  view: [32, 18, 4.6],
  props: () => ({}),
  move(j, k) {
    const a = deg(lerp(-4, 88, k));
    for (const [s, z] of SIDES) {
      const dir = V(Math.cos(a), Math.sin(a), 0);
      leg(j, s, j['hip' + s].clone().addScaledVector(dir, 0.85).add(V(0, 0, -z * 0.02)), V(Math.cos(a + 1.3), Math.sin(a + 1.3), 0), V(-Math.sin(a), Math.cos(a), 0));
      const w = j.head.clone().addScaledVector(j.up, 0.18).add(V(0, -0.02, z * 0.12));
      arm(j, s, w, w.clone().add(V(-0.05, -0.08, 0)), V(0, 1, z * 0.5));
    }
  },
  act: (a) => ({ core: a, thigh: a * 0.3 }),
  marks: (j) => [{ n: 1, at: j.handL.clone().add(V(-0.05, 0.12, 0.1)) }, { n: 2, at: j.ankleL.clone().add(V(0.05, 0.1, 0.14)) }],
});

const benchDip = scene({
  id: 'dip-panca',
  phases: downUp({ down: 1.8, up: 1.0, bottom: 0.15 }),
  view: [40, 10, 4.2],
  target: V(0.05, 0.6, 0),
  build({ add, man }) {
    bench(add, -1.3, -0.34, 0.46);
    let j;
    return {
      pose(k, act) {
        const P = V(-0.05, lerp(0.56, 0.3, k), 0);
        j = torso(P, 4);
        for (const [s, z] of SIDES) {
          leg(j, s, V(0.46, 0.09, z * 0.13), V(1, 0, z * 0.1), V(1, 1, z * 0.1));
          const w = V(-0.4, 0.5, z * 0.21);
          arm(j, s, w, w.clone().add(V(0.06, -0.04, 0)), V(-1, 0, z * 0.2));
        }
        man.update(j, { upperArm: act, chest: act * 0.4 });
      },
      markers: () => [
        { n: 1, at: j.handL.clone().add(V(-0.05, 0.12, 0.1)) },
        { n: 2, at: j.kneeL.clone().add(V(0.05, 0.1, 0.14)) },
      ],
    };
  },
});

// ---------- in piedi ----------

const standing = (j) => { standLegs(j, 0, 0.12); return j; };

export function standScene(id, { phases, view = [40, 8, 4.3], target = V(0.05, 1.05, 0), props: makeProps, setup, move, act, marks }) {
  return scene({
    id, phases, view, target,
    build({ add, man }) {
      const props = makeProps(add);
      setup?.(add, props);
      let j;
      return {
        pose(k, a) {
          j = standing(torso(V(-0.02, 0.93, 0), 0, { shrug: props.shrug ? 0.07 * k : 0 }));
          move(j, k, props);
          man.update(j, act(a));
        },
        markers: () => marks(j),
      };
    },
  });
}

const frontRaise = standScene('alzate-frontali', {
  phases: rep({ up: 1.0, hold: 0.3, down: 2.1 }),
  view: [52, 8, 4.4],
  props: (add) => ({ L: add(dumbbell(0.055)), R: add(dumbbell(0.055)) }),
  move(j, k, d) {
    const a = deg(lerp(8, 86, k));
    for (const [s, z] of SIDES) {
      const p = j['shoulder' + s].clone().add(V(0.6 * Math.sin(a), -0.6 * Math.cos(a), -z * 0.03));
      hold(j, s, p, V(-0.3, -0.4, z));
      orient(d[s], Zv).position.copy(j['hand' + s]);
    }
  },
  act: (a) => ({ upperArm: a }),
  marks: (j) => [{ n: 1, at: j.toeL.clone().add(V(0.08, 0.05, 0.12)) }, { n: 2, at: j.handL.clone().add(V(0.08, 0.05, 0.12)) }],
});

const uprightRow = standScene('tirate-al-mento', {
  phases: rep({ up: 1.0, hold: 0.3, down: 2.1 }),
  props: (add) => ({ bar: add(barbell({ plates: 1, plateR: 0.17 })) }),
  move(j, k, { bar }) {
    const c = j.shoulderL.clone().setZ(0);
    const p = c.clone().add(V(0.1, -0.6, 0)).lerp(c.clone().add(V(0.14, -0.08, 0)), k);
    for (const [s, z] of SIDES) hold(j, s, p.clone().setZ(z * 0.2), V(-0.2, 0.6, z * 1.2));
    bar.position.copy(p);
  },
  act: (a) => ({ upperArm: a, back: a * 0.6 }),
  marks: (j) => [{ n: 1, at: j.handL.clone().add(V(0.08, 0.05, 0.1)) }, { n: 3, at: j.kneeL.clone().add(V(0.08, 0, 0.14)) }],
});

const shrug = standScene('scrollate', {
  phases: rep({ up: 0.8, hold: 0.5, down: 1.6 }),
  props: (add) => ({ bar: add(barbell({ plates: 1 })), shrug: true }),
  move(j, k, { bar }) {
    const c = j.shoulderL.clone().setZ(0);
    const p = c.clone().add(V(0.08, -0.6, 0));
    for (const [s, z] of SIDES) hold(j, s, p.clone().setZ(z * 0.24), V(-1, 0, z * 0.2));
    bar.position.copy(p);
  },
  act: (a) => ({ back: a }),
  marks: (j) => [{ n: 1, at: j.handL.clone().add(V(0.08, 0.05, 0.1)) }, { n: 2, at: j.elbowL.clone().add(V(0, 0, 0.14)) }],
});

const cableCurl = standScene('curl-cavo', {
  phases: rep({ up: 0.9, hold: 0.4, down: 2.1 }),
  target: V(0.25, 0.95, 0),
  view: [38, 8, 4.6],
  props: (add) => {
    const tw = tower(add, 0.78, 0, 1.9);
    const pl = V(0.62, 0.14, 0);
    pulley(add, pl);
    return { tw, pl, c: cable(add), bar: add(tube(V(0, 0, -0.18), V(0, 0, 0.18), 0.016, PALETTE.steel)) };
  },
  move(j, k, { tw, pl, c, bar }) {
    for (const [s, z] of SIDES) {
      const el = j['shoulder' + s].clone().add(V(0.04, -0.297, z * 0.015));
      forearm(j, s, el, lerp(14, 135, k));
    }
    const p = j.handL.clone().setZ(0);
    bar.position.copy(p);
    c(p, pl);
    tw.move(0.3 * k);
  },
  act: (a) => ({ upperArm: a, forearm: a * 0.4 }),
  marks: (j) => [{ n: 2, at: j.toeL.clone().add(V(0.08, 0.05, 0.12)) }, { n: 3, at: j.elbowL.clone().add(V(-0.06, 0, 0.14)) }],
});

const overhead = standScene('estensioni-tricipiti-sopra-testa', {
  phases: downUp({ down: 1.9, up: 1.0, bottom: 0.2 }),
  target: V(0, 1.25, 0),
  view: [55, 8, 4.6],
  props: (add) => ({ d: add(dumbbell(0.07)) }),
  move(j, k, { d }) {
    const a = deg(lerp(8, 150, k));
    for (const [s, z] of SIDES) {
      const el = j['shoulder' + s].clone().add(V(0.05, 0.296, -z * 0.09));
      const dir = V(-Math.sin(a), Math.cos(a), -z * 0.25);
      setForearm(j, s, el, wristFrom(el, dir));
    }
    orient(d, UP).position.copy(j.handL.clone().lerp(j.handR, 0.5).add(V(0, 0.02, 0)));
  },
  act: (a) => ({ upperArm: a }),
  marks: (j) => [{ n: 2, at: j.handL.clone().add(V(0.08, 0.1, 0.1)) }, { n: 3, at: j.elbowL.clone().add(V(0.05, 0, 0.14)) }],
});

/** Busto piegato con una mano sulla panca (come il rematore con manubrio). */
function bentOverBench(add, j) {
  leg(j, 'L', V(-0.55, 0.53, 0.1), V(-1, -0.25, 0), V(0.3, -1, 0), V(0, -1, 0));
  leg(j, 'R', V(-0.3, 0.09, -0.32), V(1, 0, -0.2), V(1, 0.2, -0.3));
  const wl = V(j.shoulderL.x + 0.02, 0.53, 0.16);
  arm(j, 'L', wl, wl.clone().add(V(0.1, -0.02, 0)), V(-1, 0, 0.2));
}

const kickback = scene({
  id: 'kickback',
  phases: rep({ up: 0.8, hold: 0.45, down: 1.8 }),
  view: [142, 14, 4.4],
  target: V(0.0, 0.75, 0),
  build({ add, man }) {
    bench(add, -0.7, 0.62, 0.46, 0.1, 0.32);
    const d = add(dumbbell(0.06));
    let j;
    return {
      pose(k, act) {
        j = torso(V(-0.12, 0.94, 0), -82, { headTilt: -5 });
        bentOverBench(add, j);
        const back = j.up.clone().multiplyScalar(-1);
        const el = j.shoulderR.clone().addScaledVector(back, 0.29).add(V(0, -0.06, -0.04));
        const a = deg(lerp(0, 88, k));
        const dir = V(0, -1, 0).multiplyScalar(Math.cos(a)).addScaledVector(back, Math.sin(a));
        setForearm(j, 'R', el, wristFrom(el, dir));
        orient(d, Zv).position.copy(j.handR);
        man.update(j, { upperArm: act });
      },
      markers: () => [
        { n: 1, at: j.handL.clone().add(V(0.12, 0.05, 0)) },
        { n: 2, at: j.elbowR.clone().add(V(0, -0.05, -0.15)) },
        { n: 3, at: j.chest.clone().add(V(0, 0.16, -0.15)) },
      ],
    };
  },
});

const arnold = scene({
  id: 'arnold-press',
  phases: rep({ up: 1.2, hold: 0.3, down: 2.1 }),
  view: [50, 8, 4.4],
  target: V(0.05, 1.05, 0),
  build({ add, man }) {
    const P = V(0, 0.6, 0);
    seat(add, P, 4, { backLen: 0.85 });
    const d = { L: add(dumbbell(0.06)), R: add(dumbbell(0.06)) };
    let j;
    return {
      pose(k, act) {
        j = torso(P, 4);
        seatedLegs(j, 0.46, 0.2);
        for (const [s, z] of SIDES) {
          const p = j['shoulder' + s].clone().add(V(lerp(0.17, 0.03, k), lerp(0.16, 0.6, k), z * lerp(-0.08, 0.04, k)));
          hold(j, s, p, V(lerp(1, 0.2, k), -1, z * lerp(0.1, 1, k)));
          orient(d[s], X.clone().lerp(Zv, k).normalize()).position.copy(j['hand' + s]);
        }
        man.update(j, { upperArm: act, back: act * 0.3 });
      },
      markers: () => [
        { n: 1, at: j.head.clone().add(V(-0.2, 0.05, 0.15)) },
        { n: 2, at: j.handL.clone().add(V(0.08, 0.1, 0.1)) },
      ],
    };
  },
});

const cableLateral = standScene('alzate-laterali-cavo', {
  phases: rep({ up: 1.0, hold: 0.35, down: 2.2 }),
  view: [78, 8, 4.8],
  target: V(0, 1.05, -0.2),
  props: (add) => {
    const tw = tower(add, -0.05, -0.75, 1.9, { rot: Math.PI / 2 });
    const pl = V(0.02, 0.14, -0.55);
    pulley(add, pl, X);
    return { tw, pl, c: cable(add), g: grip(add) };
  },
  move(j, k, { tw, pl, c, g }) {
    const a = deg(lerp(14, 86, k));
    const dir = V(Math.sin(a) * 0.2, -Math.cos(a), Math.sin(a)).normalize();
    hold(j, 'L', j.shoulderL.clone().addScaledVector(dir, 0.6), V(-0.4, 0.7, 0.2));
    j.wristR = j.pelvis.clone().add(V(0.12, 0.02, -0.15));
    arm(j, 'R', j.wristR, j.wristR.clone().add(V(0.05, -0.05, 0.05)), V(-1, 0, -0.5));
    g(j.handL, X);
    c(j.handL, pl);
    tw.move(0.25 * k);
  },
  act: (a) => ({ upperArmL: a, upperArmR: 0 }),
  marks: (j) => [{ n: 2, at: j.handL.clone().add(V(0.1, 0.05, 0.1)) }, { n: 3, at: j.elbowL.clone().add(V(0.08, 0.05, 0.08)) }],
});

const lowCross = scene({
  id: 'croci-cavi-basse',
  phases: rep({ up: 1.0, hold: 0.45, down: 2.2 }),
  view: [78, 14, 5.0],
  target: V(0.1, 1.0, 0),
  build({ add, man }) {
    const towers = {}, pls = {};
    for (const [s, z] of SIDES) {
      towers[s] = tower(add, -0.2, z * 1.05, 2.2);
      pls[s] = V(-0.1, 0.15, z * 0.92);
      pulley(add, pls[s], X);
    }
    const cs = { L: cable(add), R: cable(add) };
    let j;
    return {
      pose(k, act) {
        j = torso(V(0.02, 0.92, 0), -6);
        leg(j, 'L', V(0.24, 0.09, 0.12), V(1, 0, 0.1), V(1, 0.2, 0.1));
        leg(j, 'R', V(-0.26, 0.12, -0.12), V(1, -0.4, -0.1), V(1, 0.1, -0.1));
        for (const [s, z] of SIDES) {
          const sh = j['shoulder' + s];
          const p = sh.clone().add(V(0.12, -0.5, z * 0.3)).lerp(sh.clone().add(V(0.5, -0.08, -z * 0.1)), k);
          hold(j, s, p, V(-0.3, -0.6, z));
          cs[s](j['hand' + s], pls[s]);
          towers[s].move(0.2 * k);
        }
        man.update(j, { chest: act, upperArm: act * 0.3 });
      },
      markers: () => [
        { n: 1, at: pls.L.clone().add(V(0.1, 0.12, -0.1)) },
        { n: 2, at: j.toeL.clone().add(V(0.08, 0.05, 0.1)) },
        { n: 3, at: j.handL.clone().add(V(0.05, -0.1, 0.1)) },
      ],
    };
  },
});

const straightArm = scene({
  id: 'pulldown-braccia-tese',
  phases: rep({ up: 1.0, hold: 0.4, down: 2.1 }),
  view: [40, 8, 4.8],
  target: V(0.25, 1.15, 0),
  build({ add, man }) {
    const tw = tower(add, 0.82, 0, 2.2);
    const pl = V(0.66, 2.02, 0);
    pulley(add, pl);
    const c = cable(add);
    const bar = add(tube(V(0, 0, -0.24), V(0, 0, 0.24), 0.016, PALETTE.steel));
    let j;
    return {
      pose(k, act) {
        j = torso(V(-0.08, 0.9, 0), -16);
        standLegs(j, -0.03, 0.13);
        const a = deg(lerp(128, 12, k));
        for (const [s, z] of SIDES) {
          const p = j['shoulder' + s].clone().add(V(0.6 * Math.sin(a), -0.6 * Math.cos(a), -z * 0.02));
          hold(j, s, p, V(-1, -0.3, z * 0.5));
        }
        const p = j.handL.clone().setZ(0);
        bar.position.copy(p);
        c(p, pl);
        tw.move(0.3 * k);
        man.update(j, { back: act, upperArm: act * 0.3 });
      },
      markers: () => [
        { n: 1, at: pl.clone().add(V(-0.1, 0.1, 0.15)) },
        { n: 2, at: j.toeL.clone().add(V(0.08, 0.05, 0.12)) },
        { n: 3, at: j.handL.clone().add(V(0.05, 0.1, 0.1)) },
      ],
    };
  },
});

/** In ginocchio, tibie a terra dietro: bacino sopra le ginocchia (rialzo per i talloni). */
export function kneel(j, knee, { toes = true } = {}) {
  for (const [s, z] of SIDES) {
    const kn = knee.clone().setZ(z * 0.12);
    const ankle = kn.clone().add(V(-BODY.shin, 0, 0));
    j['knee' + s] = kn;
    j['ankle' + s] = ankle;
    j['heel' + s] = ankle.clone().add(V(-0.04, toes ? 0.05 : 0.0, 0));
    j['toe' + s] = toes ? ankle.clone().add(V(-0.1, -0.03, 0)) : ankle.clone().add(V(-0.16, -0.02, 0));
  }
}

const cableCrunch = scene({
  id: 'crunch-cavo',
  phases: rep({ up: 1.0, hold: 0.5, down: 1.9 }),
  view: [35, 10, 4.4],
  target: V(0.15, 0.7, 0),
  build({ add, man }) {
    const tw = tower(add, 0.78, 0, 2.2);
    const pl = V(0.62, 2.02, 0);
    pulley(add, pl);
    mat(add, -0.7, 0.5);
    const c = cable(add);
    let j;
    return {
      pose(k, act) {
        const knee = V(0.05, 0.06, 0);
        const P = V(-0.04, 0.48, 0);
        j = torso(P, lerp(-38, -78, k), { headTilt: lerp(10, 30, k) });
        kneel(j, knee);
        for (const [s, z] of SIDES) {
          const w = j.neckTop.clone().addScaledVector(j.front, 0.06).add(V(0, 0, z * 0.11));
          arm(j, s, w, w.clone().addScaledVector(j.up, 0.08), V(0.2, -1, z));
        }
        const rope = j.handL.clone().lerp(j.handR, 0.5);
        c(rope, pl);
        tw.move(0.25 * k);
        man.update(j, { core: act });
      },
      markers: () => [
        { n: 1, at: pl.clone().add(V(-0.1, 0.1, 0.15)) },
        { n: 2, at: j.handL.clone().add(V(0, 0.12, 0.1)) },
        { n: 3, at: j.pelvis.clone().add(V(-0.1, 0.12, 0.22)) },
      ],
    };
  },
});

// ---------- seduti o appoggiati ----------

const preacher = scene({
  id: 'curl-panca-scott',
  phases: rep({ up: 0.9, hold: 0.45, down: 2.2 }),
  view: [30, 14, 3.9],
  target: V(0.2, 0.95, 0),
  build({ add, man }) {
    const P = V(0, 0.6, 0);
    const LEAN = -14;
    seat(add, P, LEAN, { back: false });
    const t = torso(P, LEAN);
    const a = deg(42);
    const ua = V(Math.cos(a), -Math.sin(a), 0);
    const n = V(-Math.sin(a), -Math.cos(a), 0);
    const mid = t.shoulderL.clone().setZ(0).addScaledVector(ua, 0.17).addScaledVector(n, 0.09);
    add(pad(mid, ua, n.clone().multiplyScalar(-1), [0.42, 0.1, 0.62]));
    add(tube(V(mid.x + 0.1, 0.05, 0), mid.clone().addScaledVector(n, 0.05), 0.045));
    const bar = add(barbell({ half: 0.62, plateR: 0.12, plates: 1 }));
    let j;
    return {
      pose(k, act) {
        j = torso(P, LEAN);
        seatedLegs(j, 0.42);
        for (const [s, z] of SIDES) {
          const el = j['shoulder' + s].clone().addScaledVector(ua, BODY.upperArm).add(V(0, 0, z * 0.02));
          forearm(j, s, el, lerp(55, 160, k));
        }
        bar.position.copy(j.handL.clone().lerp(j.handR, 0.5));
        man.update(j, { upperArm: act, forearm: act * 0.4 });
      },
      markers: () => [
        { n: 1, at: j.chest.clone().add(V(0.05, -0.1, 0.25)) },
        { n: 2, at: j.elbowL.clone().add(V(0, -0.06, 0.18)) },
      ],
    };
  },
});

const inclineCurl = scene({
  id: 'curl-panca-inclinata',
  phases: rep({ up: 0.9, hold: 0.4, down: 2.2 }),
  view: [42, 10, 4.2],
  target: V(-0.05, 0.85, 0),
  build({ add, man }) {
    const P = V(0, 0.6, 0);
    const LEAN = 38;
    seat(add, P, LEAN, { backLen: 0.9 });
    const d = { L: add(dumbbell(0.06)), R: add(dumbbell(0.06)) };
    let j;
    return {
      pose(k, act) {
        j = torso(P, LEAN);
        seatedLegs(j, 0.5, 0.2);
        for (const [s, z] of SIDES) {
          const el = j['shoulder' + s].clone().add(V(-0.02, -0.299, z * 0.03));
          forearm(j, s, el, lerp(4, 132, k));
          orient(d[s], Zv).position.copy(j['hand' + s]);
        }
        man.update(j, { upperArm: act, forearm: act * 0.4 });
      },
      markers: () => [
        { n: 1, at: j.chest.clone().add(V(-0.2, 0.05, 0.25)) },
        { n: 2, at: j.handL.clone().add(V(0.08, 0.02, 0.12)) },
      ],
    };
  },
});

const concentration = scene({
  id: 'curl-concentrato',
  phases: rep({ up: 0.9, hold: 0.5, down: 2.0 }),
  view: [20, 10, 3.6],
  target: V(0.25, 0.7, 0),
  build({ add, man }) {
    bench(add, -0.6, 0.15, 0.46);
    const d = add(dumbbell(0.06));
    let j;
    return {
      pose(k, act) {
        const P = V(0, 0.58, 0);
        j = torso(P, -34, { headTilt: -20 });
        for (const [s, z] of SIDES) leg(j, s, V(0.46, 0.09, z * 0.32), V(1, 0, z * 0.4), V(1, 0.6, z * 0.6));
        const wl = j.kneeL.clone().add(V(-0.04, 0.05, -0.03));
        arm(j, 'L', wl, wl.clone().add(V(0.06, -0.03, 0)), V(-0.4, 0, 1));
        const el = j.shoulderR.clone().add(V(0.08, -0.288, 0.04));
        const a = deg(lerp(6, 140, k));
        const dir = V(-0.55 * Math.sin(a), -Math.cos(a), 0.25 * Math.sin(a));
        setForearm(j, 'R', el, wristFrom(el, dir));
        orient(d, Zv).position.copy(j.handR);
        man.update(j, { upperArm: act, forearm: act * 0.4 });
      },
      markers: () => [
        { n: 1, at: j.kneeL.clone().add(V(0.05, 0.12, 0.15)) },
        { n: 2, at: j.elbowR.clone().add(V(0.1, 0, -0.12)) },
      ],
    };
  },
});

/** Petto appoggiato su una panca inclinata, braccia che pendono. */
function proneIncline(id, { move, props: makeProps, act, phases }) {
  return scene({
    id,
    phases,
    view: [38, 12, 4.4],
    target: V(0.1, 0.75, 0),
    build({ add, man }) {
      const P = V(-0.22, 0.86, 0);
      const LEAN = -48;
      const t = torso(P, LEAN);
      add(pad(P.clone().addScaledVector(t.up, 0.32).addScaledVector(t.front, 0.155), t.up, t.front.clone().multiplyScalar(-1), [0.85, 0.09, 0.32]));
      add(tube(V(0.2, 0.04, 0), P.clone().addScaledVector(t.up, 0.3).addScaledVector(t.front, 0.22), 0.04));
      add(box(V(0.05, 0.03, 0), [0.9, 0.05, 0.4], PALETTE.frameDark));
      const props = makeProps(add);
      let j;
      return {
        pose(k, a) {
          j = torso(P, LEAN, { headTilt: -10 });
          for (const [s, z] of SIDES) leg(j, s, V(-0.6, 0.1, z * 0.14), V(1, -0.6, 0), V(1, 0, z * 0.1), V(0.6, -1, 0));
          move(j, k, props);
          man.update(j, act(a));
        },
        markers: () => [
          { n: 1, at: j.chest.clone().add(V(0.1, -0.16, 0.25)) },
          { n: 2, at: j.handL.clone().add(V(0.08, 0.05, 0.12)) },
        ],
      };
    },
  });
}

const inclineRow = proneIncline('rematore-panca-inclinata', {
  phases: rep({ up: 0.9, hold: 0.45, down: 2.0 }),
  props: (add) => ({ L: add(dumbbell(0.065)), R: add(dumbbell(0.065)) }),
  move(j, k, d) {
    for (const [s, z] of SIDES) {
      const sh = j['shoulder' + s];
      const p = sh.clone().add(V(0.03, -0.58, z * 0.02)).lerp(sh.clone().add(V(-0.2, -0.27, z * 0.05)), k);
      hold(j, s, p, V(-1, 0.4, z * 0.3));
      orient(d[s], X).position.copy(j['hand' + s]);
    }
  },
  act: (a) => ({ back: a, upperArm: a * 0.5 }),
});

const rearDelt = proneIncline('alzate-posteriori', {
  phases: rep({ up: 1.0, hold: 0.4, down: 2.1 }),
  props: (add) => ({ L: add(dumbbell(0.05)), R: add(dumbbell(0.05)) }),
  move(j, k, d) {
    const a = deg(lerp(6, 80, k));
    for (const [s, z] of SIDES) {
      const dir = V(0.05, -Math.cos(a), z * Math.sin(a)).normalize();
      hold(j, s, j['shoulder' + s].clone().addScaledVector(dir, 0.58), V(-0.3, 0.6, z * 0.3));
      orient(d[s], X).position.copy(j['hand' + s]);
    }
  },
  act: (a) => ({ upperArm: a, back: a * 0.7 }),
});

const inclineMachine = scene({
  id: 'chest-press-inclinata',
  phases: rep({ up: 1.0, hold: 0.3, down: 2.3 }),
  view: [52, 12, 4.4],
  target: V(0.15, 1.0, 0),
  build({ add, man }) {
    const P = V(0, 0.6, 0);
    const LEAN = 28;
    seat(add, P, LEAN, { backLen: 0.85 });
    const st = tower(add, -0.85, 0, 1.6);
    const piv = (z) => V(-0.42, 1.35, z * 0.42);
    for (const z of [0.42, -0.42]) add(tube(V(-0.42, 0.05, z), piv(z), 0.04));
    const lv = { L: lever(add, 0.028), R: lever(add, 0.028) };
    const gr = { L: grip(add), R: grip(add) };
    let j;
    return {
      pose(k, act) {
        j = torso(P, LEAN);
        seatedLegs(j, 0.46, 0.2);
        for (const [s, z] of SIDES) {
          const sh = j['shoulder' + s];
          const p = sh.clone().add(V(0.22, -0.04, z * 0.1)).lerp(sh.clone().add(V(0.5, 0.3, z * 0.04)), k);
          hold(j, s, p, V(-0.3, -1, z * 0.8));
          gr[s](p, UP);
          lv[s](piv(z), p.clone().add(V(0, 0.07, 0)));
        }
        st.move(0.25 * k);
        man.update(j, { chest: act, upperArm: act * 0.6 });
      },
      markers: () => [
        { n: 1, at: j.handL.clone().add(V(0.05, 0.12, 0.12)) },
        { n: 2, at: j.chest.clone().add(V(-0.2, 0.05, 0.25)) },
      ],
    };
  },
});

// ---------- gambe ----------

const frontSquat = scene({
  id: 'front-squat',
  phases: downUp(),
  view: [38, 10, 4.8],
  target: V(0, 0.95, 0),
  build({ add, man }) {
    for (const z of [0.62, -0.62]) {
      add(tube(V(-0.6, 0.04, z), V(-0.6, 1.85, z), 0.035));
      add(tube(V(-0.6, 1.3, z), V(-0.5, 1.3, z), 0.02, PALETTE.steel));
    }
    const bb = add(barbell({ plates: 1 }));
    let j;
    return {
      pose(k, act) {
        const l = lerp(-3, -22, k);
        const a = deg(l);
        const up = V(-Math.sin(a), Math.cos(a), 0), front = V(Math.cos(a), Math.sin(a), 0);
        const px = 0.04 - 0.47 * up.x - 0.12 * front.x;
        j = torso(V(px, lerp(0.92, 0.5, k), 0), l, { headTilt: lerp(-4, -12, k) });
        standLegs(j, -0.02, 0.17, 15, V(1, 0.1, 0));
        const bar = j.pelvis.clone().addScaledVector(j.up, 0.46).addScaledVector(j.front, 0.12);
        for (const [s, z] of SIDES) {
          const sh = j['shoulder' + s];
          const el = sh.clone().addScaledVector(j.front, 0.27).addScaledVector(j.up, -0.12).add(V(0, 0, -z * 0.02));
          const w = bar.clone().add(V(0, 0, z * 0.2)).addScaledVector(j.front, 0.02);
          setForearm(j, s, el, wristFrom(el, w.clone().sub(el)));
        }
        bb.position.copy(bar).setZ(0);
        man.update(j, { thigh: act, glutes: act * 0.8, core: act * 0.4 });
      },
      markers: () => [
        { n: 2, at: j.elbowL.clone().add(V(0.08, 0.05, 0.12)) },
        { n: 3, at: j.toeL.clone().add(V(0.08, 0.05, 0.12)) },
      ],
    };
  },
});

const dbSquat = scene({
  id: 'squat-manubri',
  phases: downUp(),
  view: [38, 10, 4.4],
  target: V(0, 0.85, 0),
  build({ add, man }) {
    const d = { L: add(dumbbell(0.065)), R: add(dumbbell(0.065)) };
    let j;
    return {
      pose(k, act) {
        const l = lerp(-4, -34, k);
        const a = deg(l);
        const up = V(-Math.sin(a), Math.cos(a), 0);
        j = torso(V(0.02 - 0.42 * up.x, lerp(0.93, 0.5, k), 0), l, { headTilt: lerp(0, -18, k) });
        standLegs(j, 0, 0.17, 15, V(1, 0.1, 0));
        for (const [s, z] of SIDES) {
          const w = j['shoulder' + s].clone().add(V(0.03, -0.56, z * 0.06));
          arm(j, s, w, w.clone().add(V(0, -0.1, 0)), V(-1, 0, 0));
          orient(d[s], X).position.copy(j['hand' + s]);
        }
        man.update(j, { thigh: act, glutes: act * 0.8 });
      },
      markers: () => [
        { n: 1, at: j.handL.clone().add(V(0.08, 0, 0.14)) },
        { n: 2, at: j.toeL.clone().add(V(0.08, 0.05, 0.12)) },
      ],
    };
  },
});

const splitSquat = scene({
  id: 'split-squat',
  phases: downUp({ down: 1.6, up: 1.0, bottom: 0.2 }),
  view: [30, 8, 4.6],
  target: V(0.05, 0.75, 0),
  build({ add, man }) {
    const d = { L: add(dumbbell(0.065)), R: add(dumbbell(0.065)) };
    let j;
    return {
      pose(k, act) {
        j = torso(V(0.0, lerp(0.9, 0.52, k), 0), -3);
        leg(j, 'L', V(0.42, 0.09, 0.11), V(1, 0, 0.05), V(1, 0.2, 0.1));
        const b = deg(lerp(30, 55, k));
        const f = V(Math.cos(b), -Math.sin(b), 0);
        const pu = V(Math.sin(b), Math.cos(b), 0);
        const ankle = V(-0.46, 0.035, -0.11).addScaledVector(f, -0.15).addScaledVector(pu, 0.06);
        leg(j, 'R', ankle, f, V(1, -0.5, -0.1), pu.clone().multiplyScalar(-1));
        for (const [s, z] of SIDES) {
          const w = j['shoulder' + s].clone().add(V(0.02, -0.55, z * 0.05));
          arm(j, s, w, w.clone().add(V(0, -0.1, 0)), V(-1, 0, 0));
          orient(d[s], X).position.copy(j['hand' + s]);
        }
        man.update(j, { thigh: act, glutes: act * 0.8 });
      },
      markers: () => [
        { n: 1, at: j.handL.clone().add(V(0.08, 0, 0.14)) },
        { n: 2, at: j.toeR.clone().add(V(-0.05, 0.08, -0.14)) },
      ],
    };
  },
});

const stepUp = scene({
  id: 'step-up',
  phases: [
    { name: 'partenza', dur: 0.4, from: 0, to: 0, active: 0.2 },
    { name: 'sali', dur: 1.2, from: 0, to: 1, active: 1 },
    { name: 'in alto', dur: 0.4, from: 1, to: 1, active: 0.5 },
    { name: 'scendi', dur: 1.6, from: 1, to: 0, active: 0.6 },
  ],
  view: [16, 8, 4.8],
  target: V(0.15, 0.95, 0),
  build({ add, man }) {
    add(box(V(0.42, 0.21, 0), [0.5, 0.42, 0.7], PALETTE.pad));
    const d = { L: add(dumbbell(0.06)), R: add(dumbbell(0.06)) };
    let j;
    return {
      pose(k, act) {
        const P = V(lerp(0.0, 0.36, k), lerp(0.9, 1.34, k), 0);
        j = torso(P, lerp(-14, 0, k));
        leg(j, 'L', V(0.42, 0.51, 0.11), V(1, 0, 0.05), V(1, 0.3, 0.1));
        const r = Math.min(1, Math.max(0, (k - 0.35) / 0.65));
        const ankle = V(lerp(-0.08, 0.42, r), 0.09 + 0.42 * r + 0.12 * Math.sin(Math.PI * r), -0.11);
        leg(j, 'R', ankle, V(1, 0, -0.05), V(1, 0.2, -0.1));
        for (const [s, z] of SIDES) {
          const w = j['shoulder' + s].clone().add(V(0.02, -0.55, z * 0.05));
          arm(j, s, w, w.clone().add(V(0, -0.1, 0)), V(-1, 0, 0));
          orient(d[s], X).position.copy(j['hand' + s]);
        }
        man.update(j, { thigh: act, glutes: act * 0.8 });
      },
      markers: () => [
        { n: 1, at: V(0.42, 0.5, 0.4) },
        { n: 2, at: j.handL.clone().add(V(0.08, 0, 0.14)) },
      ],
    };
  },
});

const sumo = scene({
  id: 'stacco-sumo',
  phases: [
    { name: 'pronto', dur: 0.5, from: 0, to: 0, active: 0.4 },
    { name: 'tira', dur: 1.3, from: 0, to: 1, active: 1 },
    { name: 'in piedi', dur: 0.4, from: 1, to: 1, active: 0.5 },
    { name: 'giu', dur: 1.7, from: 1, to: 0, active: 0.6 },
  ],
  view: [30, 8, 4.8],
  target: V(0.0, 0.75, 0),
  build({ add, man }) {
    const bb = add(barbell({ plates: 2 }));
    let j;
    return {
      pose(k, act) {
        j = torso(V(lerp(-0.18, -0.03, k), lerp(0.56, 0.94, k), 0), lerp(-36, 0, k), { headTilt: lerp(-15, 0, k) });
        standLegs(j, -0.02, 0.3, 35, V(1, 0.1, 0));
        for (const [s] of SIDES) {
          const kn = j['knee' + s];
          j['knee' + s] = kn.clone().add(V(-0.02, 0, (s === 'L' ? 1 : -1) * 0.06 * (1 - k)));
        }
        const sh = j.shoulderL.y;
        const bar = V(0.07, Math.max(0.225, sh - 0.63), 0);
        for (const [s, z] of SIDES) hold(j, s, bar.clone().add(V(0, 0, z * 0.17)), V(-1, 0, z * 0.2));
        bb.position.copy(bar);
        man.update(j, { glutes: act, thigh: act * 0.9, core: act * 0.5 });
      },
      markers: () => [
        { n: 1, at: j.toeL.clone().add(V(0.1, 0.02, 0.15)) },
        { n: 2, at: j.handL.clone().add(V(0.02, 0.1, 0.1)) },
        { n: 3, at: j.kneeL.clone().add(V(0.05, 0.05, 0.14)) },
      ],
    };
  },
});

const goodMorning = scene({
  id: 'good-morning',
  phases: downUp({ down: 2.0, up: 1.2 }),
  view: [35, 8, 4.6],
  target: V(0.0, 0.95, 0),
  build({ add, man }) {
    const bb = add(barbell({ plates: 1 }));
    let j;
    return {
      pose(k, act) {
        j = torso(V(lerp(-0.02, -0.24, k), lerp(0.92, 0.88, k), 0), lerp(-3, -68, k), { headTilt: lerp(0, -18, k) });
        standLegs(j, 0.0, 0.12, 4, V(1, 0.05, 0));
        const bar = j.pelvis.clone().addScaledVector(j.up, 0.47).addScaledVector(j.front, -0.13);
        for (const [s, z] of SIDES) hold(j, s, bar.clone().add(V(0, 0, z * 0.34)), V(-0.6, -1, z * 0.3));
        bb.position.copy(bar);
        man.update(j, { thigh: act, glutes: act * 0.9, back: act * 0.4 });
      },
      markers: () => [
        { n: 1, at: j.neck.clone().add(V(-0.12, 0.08, 0.12)) },
        { n: 2, at: j.kneeL.clone().add(V(0.08, 0, 0.14)) },
      ],
    };
  },
});

export function kettlebell() {
  const g = new THREE.Group();
  g.add(disc(V(0, -0.1, 0), UP, 0.095, 0.15));
  g.add(disc(V(0, -0.02, 0), UP, 0.07, 0.04));
  g.add(tube(V(0, 0, -0.06), V(0, 0, 0.06), 0.014, PALETTE.plate));
  return g;
}

const swing = scene({
  id: 'kettlebell-swing',
  phases: [
    { name: 'indietro', dur: 0.45, from: 0, to: 0, active: 0.5 },
    { name: 'su', dur: 0.6, from: 0, to: 1, active: 1 },
    { name: 'in alto', dur: 0.15, from: 1, to: 1, active: 0.5 },
    { name: 'giu', dur: 0.6, from: 1, to: 0, active: 0.6 },
  ],
  view: [35, 8, 4.6],
  target: V(0.1, 0.85, 0),
  build({ add, man }) {
    const kb = add(kettlebell());
    let j;
    return {
      pose(k, act) {
        j = torso(V(lerp(-0.22, -0.02, k), lerp(0.84, 0.93, k), 0), lerp(-62, 0, k), { headTilt: lerp(-25, 0, k) });
        standLegs(j, 0.0, 0.17, 10, V(1, 0.1, 0));
        const c = j.shoulderL.clone().setZ(0);
        const a = deg(lerp(-12, 92, k));
        const p = c.clone().add(V(0.6 * Math.sin(a), -0.6 * Math.cos(a), 0));
        if (k < 0.05) p.copy(j.pelvis).add(V(-0.04, -0.3, 0));
        for (const [s, z] of SIDES) hold(j, s, p.clone().setZ(z * 0.04), V(-1, 0, z * 0.4));
        kb.position.copy(j.handL.clone().lerp(j.handR, 0.5));
        kb.quaternion.setFromUnitVectors(V(0, -1, 0), j.handL.clone().sub(j.shoulderL).normalize());
        man.update(j, { glutes: act, thigh: act * 0.6, back: act * 0.3 });
      },
      markers: () => [
        { n: 1, at: j.toeL.clone().add(V(0.08, 0.05, 0.14)) },
        { n: 2, at: j.handL.clone().add(V(0.05, 0.1, 0.12)) },
      ],
    };
  },
});

// ---------- addome a terra ----------

const crunchFloor = scene({
  id: 'crunch',
  phases: rep({ up: 0.9, hold: 0.5, down: 1.6 }),
  view: [30, 16, 3.8],
  target: V(0.05, 0.3, 0),
  build({ add, man }) {
    mat(add);
    let j;
    return {
      pose(k, act) {
        const P = V(0.1, 0.12, 0);
        const l = lerp(88, 64, k);
        j = torso(P.clone().add(V(0, 0.01 * k, 0)), l, { headTilt: lerp(8, 30, k) });
        for (const [s, z] of SIDES) {
          leg(j, s, V(0.5, 0.09, z * 0.12), V(1, 0, 0.05 * z), V(0.3, 1, z * 0.1));
          const w = j.chest.clone().addScaledVector(j.front, 0.12).add(V(0, 0, -z * 0.05));
          arm(j, s, w, w.clone().add(V(0, 0, -z * 0.08)), V(0, 0.2, z));
        }
        man.update(j, { core: act });
      },
      markers: () => [
        { n: 1, at: j.toeL.clone().add(V(0.05, 0.08, 0.14)) },
        { n: 2, at: j.handL.clone().add(V(0, 0.12, 0.1)) },
      ],
    };
  },
});

const reverseCrunch = scene({
  id: 'crunch-inverso',
  phases: rep({ up: 1.0, hold: 0.4, down: 1.8 }),
  view: [30, 16, 3.8],
  target: V(0.0, 0.35, 0),
  build({ add, man }) {
    mat(add);
    let j;
    return {
      pose(k, act) {
        const P = V(0.1, 0.12 + 0.07 * k, 0);
        j = torso(P, 90 + 14 * k, { headTilt: 6 });
        const a = deg(lerp(92, 140, k));
        const td = V(Math.cos(a), Math.sin(a), 0);
        const sd = V(Math.cos(a - deg(95)), Math.sin(a - deg(95)), 0);
        for (const [s, z] of SIDES) {
          const kn = j['hip' + s].clone().addScaledVector(td, BODY.thigh);
          leg(j, s, kn.clone().addScaledVector(sd, BODY.shin), sd.clone().applyAxisAngle(Zv, deg(80)), td);
          const w = j['shoulder' + s].clone().add(V(0.5, -0.04, z * 0.06));
          w.y = 0.05;
          arm(j, s, w, w.clone().add(V(0.08, 0, 0)), V(0, 1, z));
        }
        man.update(j, { core: act });
      },
      markers: () => [
        { n: 1, at: j.handL.clone().add(V(0, 0.08, 0.14)) },
        { n: 2, at: j.kneeL.clone().add(V(0.05, 0.12, 0.14)) },
      ],
    };
  },
});

const sidePlank = scene({
  id: 'plank-laterale',
  phases: [
    { name: 'a terra', dur: 0.5, from: 0, to: 0, active: 0.2 },
    { name: 'solleva', dur: 0.8, from: 0, to: 1, active: 0.8 },
    { name: 'tieni', dur: 2.6, from: 1, to: 1, active: 1 },
    { name: 'scendi', dur: 0.8, from: 1, to: 0, active: 0.4 },
  ],
  view: [90, 14, 4.2],
  target: V(0.0, 0.3, 0.75),
  build({ add, man }) {
    add(box(V(0, 0.012, 0.8), [0.8, 0.02, 2.0], 0x2f4a3f));
    let j;
    return {
      pose(k, act) {
        // Corpo costruito in piedi, poi sdraiato sul fianco sinistro (testa verso +z).
        j = torso(V(0, 0.93, 0), 0);
        for (const [s, z] of SIDES) leg(j, s, V(0, 0.09, z * 0.04), V(1, 0, 0), V(1, 0.1, 0));
        const elL = j.shoulderL.clone().add(V(0, 0, 0.12)).add(V(0, -0.27, 0));
        setForearm(j, 'L', elL, wristFrom(elL, V(1, 0, 0.1)));
        const wr = j.pelvis.clone().add(V(0.04, 0.02, -0.17));
        arm(j, 'R', wr, wr.clone().add(V(0.05, -0.05, 0)), V(-1, 0, -0.5));
        const q = new THREE.Quaternion().setFromAxisAngle(X, Math.PI / 2);
        turnBody(j, q, V(0, 0, 0));
        const feet = j.ankleL.clone();
        const tilt = deg(lerp(0, 16, k));
        const q2 = new THREE.Quaternion().setFromAxisAngle(X, -tilt);
        turnBody(j, q2, feet);
        const lift = 0.045 - Math.min(j.elbowL.y - 0.05, j.heelL.y - 0.03, j.pelvis.y - 0.13 + (1 - k) * 0);
        for (const key of Object.keys(j)) if (j[key]?.isVector3 && !['up', 'front', 'side'].includes(key)) j[key].y += lift;
        man.update(j, { core: act, glutes: act * 0.4 });
      },
      markers: () => [
        { n: 1, at: j.toeL.clone().add(V(0.12, 0.08, 0)) },
        { n: 2, at: j.elbowL.clone().add(V(0.15, 0.08, 0)) },
      ],
    };
  },
});

const hangingRaise = scene({
  id: 'leg-raise-sbarra',
  phases: rep({ start: 0.5, up: 1.1, hold: 0.35, down: 1.9 }),
  view: [42, 4, 6.2],
  target: V(0, 1.6, 0),
  build({ add, man }) {
    const BAR = 2.5;
    add(tube(V(0, BAR, -0.75), V(0, BAR, 0.75), 0.018, PALETTE.steel));
    for (const z of [0.75, -0.75]) add(tube(V(0, 0.04, z), V(0, BAR + 0.05, z), 0.04));
    add(box(V(0, 0.03, 0), [0.6, 0.05, 1.7], PALETTE.frameDark));
    let j;
    return {
      pose(k, act) {
        const lean = lerp(2, 12, k);
        const a = deg(lean);
        const up = V(-Math.sin(a), Math.cos(a), 0);
        const pelvis = V(lerp(-0.02, -0.08, k), BAR - 0.62, 0).addScaledVector(up, -0.45);
        j = torso(pelvis, lean, { headTilt: -4 });
        const b = deg(lerp(-88, 6, k));
        for (const [s, z] of SIDES) {
          const dir = V(Math.cos(b), Math.sin(b), 0);
          leg(j, s, j['hip' + s].clone().addScaledVector(dir, 0.85).add(V(0, 0, -z * 0.02)), V(Math.cos(b + 1.4), Math.sin(b + 1.4), 0), V(-Math.sin(b), Math.cos(b), 0).add(V(0.4, 0, 0)));
          hold(j, s, V(0, BAR, z * 0.3), V(0, -1, z * 1.2), 0.05);
        }
        man.update(j, { core: act, thigh: act * 0.3 });
      },
      markers: () => [
        { n: 1, at: j.handL.clone().add(V(0.1, 0.12, 0.1)) },
        { n: 2, at: j.shoulderL.clone().add(V(0.05, 0.1, 0.15)) },
      ],
    };
  },
});

const abWheel = scene({
  id: 'ab-wheel',
  phases: downUp({ down: 1.8, up: 1.4, bottom: 0.25 }),
  view: [28, 12, 4.2],
  target: V(0.1, 0.35, 0),
  build({ add, man }) {
    mat(add);
    const wheel = add(disc(V(), Zv, 0.09, 0.06, 0x1b1d20));
    const axle = add(tube(V(0, 0, -0.17), V(0, 0, 0.17), 0.014, PALETTE.steel));
    let j;
    return {
      pose(k, act) {
        const knee = V(-0.45, 0.06, 0);
        const t = deg(lerp(78, 26, k));
        const P = knee.clone().add(V(0.44 * Math.cos(t), 0.44 * Math.sin(t), 0));
        j = torso(P, lerp(-62, -78, k), { headTilt: -10 });
        kneel(j, knee);
        const w = V(lerp(0.12, 0.86, k), 0.09, 0);
        for (const [s, z] of SIDES) hold(j, s, w.clone().setZ(z * 0.13), V(-1, 0, z * 0.3), 0.04);
        wheel.position.copy(w);
        axle.position.copy(w);
        man.update(j, { core: act, back: act * 0.4 });
      },
      markers: () => [
        { n: 1, at: j.kneeL.clone().add(V(0, 0.1, 0.16)) },
        { n: 2, at: j.handL.clone().add(V(0.05, 0.1, 0.12)) },
      ],
    };
  },
});

const russian = scene({
  id: 'russian-twist',
  phases: [
    { name: 'centro', dur: 0.3, from: 0, to: 0, active: 0.5 },
    { name: 'sinistra', dur: 0.7, from: 0, to: 1, active: 1 },
    { name: 'destra', dur: 1.2, from: 1, to: -1, active: 1 },
    { name: 'centro', dur: 0.7, from: -1, to: 0, active: 0.7 },
  ],
  view: [45, 16, 3.8],
  target: V(0.05, 0.4, 0),
  build({ add, man }) {
    mat(add);
    let j;
    return {
      pose(v, act) {
        const P = V(-0.05, 0.12, 0);
        j = torso(P, 42, { headTilt: 10 });
        for (const [s, z] of SIDES) leg(j, s, V(0.5, 0.09, z * 0.1), V(1, 0, 0), V(0.3, 1, z * 0.1));
        for (const [s, z] of SIDES) {
          const w = j.chest.clone().addScaledVector(j.front, 0.4).addScaledVector(j.up, -0.06).add(V(0, 0, z * 0.04));
          arm(j, s, w, w.clone().addScaledVector(j.front, 0.08), V(0, -0.6, z * 1.4));
        }
        const q = new THREE.Quaternion().setFromAxisAngle(j.up.clone(), deg(38 * v));
        turnBody(j, q, P, ['chest', 'neck', 'neckTop', 'head', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'handL', 'handR']);
        man.update(j, { core: act });
      },
      markers: () => [
        { n: 1, at: j.toeL.clone().add(V(0.05, 0.08, 0.14)) },
        { n: 2, at: j.handL.clone().add(V(0.05, 0.12, 0.1)) },
      ],
    };
  },
});

const climber = scene({
  id: 'mountain-climber',
  phases: [
    { name: 'sinistra', dur: 0.45, from: 0, to: 1, active: 1 },
    { name: 'destra', dur: 0.45, from: 1, to: 0, active: 1 },
    { name: 'sinistra', dur: 0.45, from: 0, to: 1, active: 1 },
    { name: 'destra', dur: 0.45, from: 1, to: 0, active: 1 },
  ],
  view: [24, 12, 4.0],
  target: V(-0.15, 0.35, 0),
  build({ add, man }) {
    mat(add, -1.2, 0.7);
    const LINE = BODY.thigh + BODY.shin + 0.45;
    const A = V(-0.95, 0.15, 0);
    const g = Math.asin((0.68 - A.y) / LINE);
    const dir = V(Math.cos(g), Math.sin(g), 0);
    const P = A.clone().addScaledVector(dir, BODY.thigh + BODY.shin - 0.01);
    const lean = -(90 - (g * 180) / Math.PI);
    const hx = A.x + LINE * Math.cos(g) + 0.02;
    let j;
    return {
      pose(v, act) {
        j = torso(P.clone().add(V(0, 0.02 + 0.07 * Math.sin(Math.PI * v), 0)), lean, { headTilt: 0 });
        for (const [s, z] of SIDES) {
          const u = s === 'L' ? v : 1 - v;
          const f = u < 0.5 ? 4 * u ** 3 : 1 - 4 * (1 - u) ** 3; // cambio rapido: le gambe passano in fretta dal centro
          const ankle = A.clone().lerp(V(P.x - 0.02, 0.12, 0), f).add(V(0, 0.2 * Math.sin(Math.PI * f), 0)).setZ(z * 0.1);
          leg(j, s, ankle, V(-0.25, -1, 0), V(lerp(0.2, 1, f), lerp(-1, -0.1, f), 0), V(-1, 0.25, 0));
          const w = V(hx, 0.08, z * 0.2);
          arm(j, s, w, w.clone().add(V(0.08, -0.04, 0)), V(-0.6, 0.4, z));
        }
        man.update(j, { core: act, thigh: act * 0.5, upperArm: 0.3 });
      },
      markers: () => [
        { n: 1, at: j.handL.clone().add(V(0.06, 0.1, 0.14)) },
        { n: 2, at: j.pelvis.clone().add(V(0, 0.2, 0.2)) },
      ],
    };
  },
});

export default [
  inclineBar, declineBar, closeGrip, smithBench, inclineMachine, flyes, lowCross, benchDip,
  rearDelt, arnold, cableLateral, frontRaise, uprightRow, shrug,
  cableCurl, preacher, inclineCurl, concentration, french, overhead, kickback,
  inclineRow, pullover, straightArm, sumo, goodMorning,
  frontSquat, dbSquat, splitSquat, stepUp, swing,
  crunchFloor, cableCrunch, reverseCrunch, sidePlank, hangingRaise, legRaiseBench, abWheel, russian, climber,
];
void backSquat; void rep;
