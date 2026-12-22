// Motore delle animazioni di ferro-esercizi: manichino neutro, cinematica inversa
// a due ossa, aiuti per costruire macchine generiche con forme semplici.
// Codice MIT (vedi LICENSE-CODE). Nessun modello o immagine esterni.
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const deg = (d) => (d * Math.PI) / 180;

/** Colori in linea con il tema Grafite di Ferro. */
export const PALETTE = {
  background: 0x2a2e33,
  floor: 0x3a3f45,
  body: 0xd8cdbd,
  active: 0xf0c33c,
  frame: 0x6a7079,
  frameDark: 0x4a4f56,
  pad: 0x2e3238,
  plate: 0x24272b,
  steel: 0x9aa0a6,
  marker: 0xf0c33c,
};

/** Fasi della ripetizione: [{ dur, from, to, active }] → valore 0..1 e intensità del muscolo. */
export function timeline(phases) {
  const total = phases.reduce((s, p) => s + p.dur, 0);
  return {
    total,
    at(t) {
      let x = ((t % total) + total) % total;
      for (const p of phases) {
        if (x <= p.dur) {
          const k = p.dur ? ease(x / p.dur) : 1;
          return { v: lerp(p.from, p.to, k), active: p.active ?? 0, phase: p.name };
        }
        x -= p.dur;
      }
      const last = phases[phases.length - 1];
      return { v: last.to, active: last.active ?? 0, phase: last.name };
    },
  };
}

/** Ginocchio o gomito: A radice, C estremità, l1 e l2 lunghezze, pole direzione verso cui piegare. */
export function ik(A, C, l1, l2, pole) {
  const AC = C.clone().sub(A);
  let d = AC.length();
  const dir = AC.clone().normalize();
  d = clamp(d, Math.abs(l1 - l2) + 1e-4, (l1 + l2) * 0.9995);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const perp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  return A.clone().add(dir.multiplyScalar(a)).add(perp.multiplyScalar(h));
}

/** Misure del manichino (metri, persona di circa 1,75 m). */
export const BODY = {
  thigh: 0.44, shin: 0.43, upperArm: 0.3, forearm: 0.27,
  hipHalf: 0.095, shoulderHalf: 0.19, torso: 0.5,
};

const UP = V(0, 1, 0);
const tmpQ = new THREE.Quaternion();

function material(color, rough = 0.65, metal = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
}

/** Catmull-Rom su valori campionati a passo uniforme (t in 0..1). */
function spline(vals, t) {
  const n = vals.length - 1;
  const x = clamp(t) * n;
  const i = Math.min(n - 1, Math.floor(x));
  const u = x - i;
  const p0 = vals[Math.max(0, i - 1)], p1 = vals[i], p2 = vals[i + 1], p3 = vals[Math.min(n, i + 2)];
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
}

/** Segmento di arto con il profilo di un muscolo: raggi lungo l'asse da 0 (radice) a 1 (estremità). */
function limbGeometry(radii, seg = 22, rings = 18) {
  const pts = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    pts.push(new THREE.Vector2(Math.max(0.001, spline(radii, t)), t));
  }
  return new THREE.LatheGeometry(pts, seg);
}

/**
 * Tronco: anelli ellittici dal cavallo alla base del collo, nel sistema (x avanti, y su, z lato),
 * con il bacino in y = 0 e il petto in y = BODY.torso. Ogni vertice sa quanto appartiene a
 * glutei, addome, schiena e petto, per colorare solo il muscolo che lavora.
 */
function torsoGeometry() {
  //           y      profondità  mezza larghezza  spostamento avanti
  const R = [
    [-0.115, 0.03, 0.05, 0],
    [-0.09, 0.085, 0.125, -0.01],
    [-0.04, 0.11, 0.158, -0.016],
    [0.02, 0.112, 0.164, -0.012],
    [0.1, 0.1, 0.152, 0],
    [0.18, 0.093, 0.136, 0.004],
    [0.26, 0.098, 0.142, 0.006],
    [0.34, 0.11, 0.16, 0.01],
    [0.41, 0.112, 0.178, 0.006],
    [0.47, 0.088, 0.168, -0.004],
    [0.515, 0.055, 0.09, -0.006],
    [0.535, 0.04, 0.05, -0.006],
  ];
  const col = (k) => R.map((r) => r[k]);
  const ys = col(0), ds = col(1), ws = col(2), fs = col(3);
  const SEG = 32, RINGS = 44;
  const pos = [], wts = [], idx = [];
  for (let i = 0; i <= RINGS; i++) {
    const t = i / RINGS;
    const y = spline(ys, t), d = spline(ds, t), w = spline(ws, t), f = spline(fs, t);
    for (let k = 0; k < SEG; k++) {
      const a = (k / SEG) * Math.PI * 2;
      const c = Math.cos(a), sn = Math.sin(a);
      // schiena un po' più piatta del davanti
      const depth = c < 0 ? d * 0.92 : d;
      const x = f + c * depth, z = sn * w;
      pos.push(x, y, z);
      const front = clamp(c * 1.4 + 0.2), rear = clamp(-c * 1.4 + 0.2);
      const band = (lo, hi, soft = 0.05) => clamp((y - lo) / soft + 1) * clamp((hi - y) / soft + 1);
      wts.push(
        band(-0.12, 0.07) * clamp(-c * 1.5 + 0.6), // glutei
        band(0.06, 0.32) * clamp(c * 1.3 + 0.45), // addome
        band(0.12, 0.5) * clamp(rear + 0.25 * Math.abs(sn)), // schiena e dorsali
        band(0.3, 0.47) * front, // petto
      );
    }
  }
  const bottom = pos.length / 3; pos.push(fs[0], ys[0] - 0.012, 0); wts.push(1, 0, 0, 0);
  const top = pos.length / 3; pos.push(fs.at(-1), ys.at(-1) + 0.006, 0); wts.push(0, 0, 0, 0);
  for (let i = 0; i < RINGS; i++) {
    for (let k = 0; k < SEG; k++) {
      const a = i * SEG + k, b = i * SEG + ((k + 1) % SEG), c = a + SEG, e = b + SEG;
      idx.push(a, c, b, b, c, e);
    }
  }
  for (let k = 0; k < SEG; k++) {
    idx.push(bottom, k, (k + 1) % SEG);
    const o = RINGS * SEG;
    idx.push(top, o + ((k + 1) % SEG), o + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(pos.length).fill(1), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { geo: g, weights: wts };
}

const SHOE = 0x33373d;

/**
 * Manichino: arti con il profilo dei muscoli, tronco modellato, mani, scarpe e testa con il mento.
 * update(j, act) riceve le posizioni delle articolazioni e l'intensità dei gruppi muscolari
 * (thigh, shin, glutes, core, back, chest, upperArm, forearm, …);
 * per gli arti si può indicare un lato solo, per esempio upperArmL.
 */
export function mannequin() {
  const group = new THREE.Group();
  const mats = {};
  const matFor = (area, color = PALETTE.body, side = '') => {
    const key = area + side + ':' + color;
    if (!mats[key]) { mats[key] = material(color, 0.52); mats[key].userData = { area, color, side }; }
    return mats[key];
  };
  const sph = new THREE.SphereGeometry(1, 28, 18);
  const add = (m) => { m.castShadow = true; m.receiveShadow = true; group.add(m); return m; };

  const limbs = [];
  const limb = (a, b, radii, area, { color, joints = [true, true], side = '' } = {}) => {
    const mat = matFor(area, color, side);
    const m = add(new THREE.Mesh(limbGeometry(radii), mat));
    const ends = [];
    if (joints[0]) { const s = add(new THREE.Mesh(sph, mat)); s.scale.setScalar(radii[0]); ends.push([s, a]); }
    if (joints[1]) { const s = add(new THREE.Mesh(sph, mat)); s.scale.setScalar(radii.at(-1)); ends.push([s, b]); }
    limbs.push({ a, b, m, ends });
  };
  for (const s of ['L', 'R']) {
    limb('hip' + s, 'knee' + s, [0.08, 0.083, 0.077, 0.066, 0.056, 0.05], 'thigh', { joints: [false, true], side: s });
    limb('knee' + s, 'ankle' + s, [0.05, 0.054, 0.056, 0.047, 0.037, 0.031, 0.03], 'shin', { joints: [false, true], side: s });
    limb('heel' + s, 'toe' + s, [0.03, 0.04, 0.043, 0.042, 0.036, 0.024], 'foot', { color: SHOE });
    limb('shoulder' + s, 'elbow' + s, [0.05, 0.047, 0.049, 0.045, 0.038, 0.036], 'upperArm', { joints: [false, true], side: s });
    limb('elbow' + s, 'wrist' + s, [0.036, 0.042, 0.04, 0.033, 0.027, 0.024], 'forearm', { joints: [false, true], side: s });
    limb('wrist' + s, 'hand' + s, [0.024, 0.031, 0.034, 0.033, 0.026], 'hand', { joints: [false, true] });
  }
  limb('neck', 'neckTop', [0.047, 0.044, 0.042, 0.044], 'neck', { joints: [false, false] });

  // Spalle (deltoidi): seguono il braccio, colorate con il braccio.
  const delts = ['L', 'R'].map((s) => ({ s, m: add(new THREE.Mesh(sph, matFor('upperArm', PALETTE.body, s))) }));

  const T = torsoGeometry();
  const torsoMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.52, vertexColors: true });
  const torsoMesh = add(new THREE.Mesh(T.geo, torsoMat));
  const colors = T.geo.getAttribute('color');

  const head = add(new THREE.Mesh(sph, matFor('head')));
  const jaw = add(new THREE.Mesh(sph, matFor('head')));
  const nose = add(new THREE.Mesh(sph, matFor('head')));
  const ears = [add(new THREE.Mesh(sph, matFor('head'))), add(new THREE.Mesh(sph, matFor('head')))];

  function place(m, a, b) {
    const d = b.clone().sub(a);
    m.position.copy(a);
    m.quaternion.copy(tmpQ.setFromUnitVectors(UP, d.clone().normalize()));
    m.scale.set(1, d.length(), 1);
  }

  const base = new THREE.Color(PALETTE.body), hot = new THREE.Color(PALETTE.active), tmpC = new THREE.Color();
  let last = '';

  function update(j, act = {}) {
    for (const mat of Object.values(mats)) {
      const { area, side } = mat.userData;
      const k = clamp(side && act[area + side] != null ? act[area + side] : act[area] ?? 0);
      mat.color.setHex(mat.userData.color).lerp(hot, k * 0.85);
      mat.emissive.setHex(PALETTE.active).multiplyScalar(k * 0.12);
    }
    const a = [act.glutes ?? 0, act.core ?? 0, act.back ?? 0, act.chest ?? 0].map((x) => clamp(x));
    const sig = a.map((x) => x.toFixed(3)).join();
    if (sig !== last) {
      last = sig;
      const w = T.weights;
      for (let i = 0; i < colors.count; i++) {
        const k = Math.max(w[i * 4] * a[0], w[i * 4 + 1] * a[1], w[i * 4 + 2] * a[2], w[i * 4 + 3] * a[3]);
        tmpC.copy(base).lerp(hot, clamp(k) * 0.85);
        colors.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
      }
      colors.needsUpdate = true;
      torsoMat.emissive.setHex(PALETTE.active).multiplyScalar(Math.max(...a) * 0.05);
    }
    for (const l of limbs) {
      place(l.m, j[l.a], j[l.b]);
      for (const [s, at] of l.ends) s.position.copy(j[at]);
    }
    // Tronco orientato da bacino a petto.
    const up = j.chest.clone().sub(j.pelvis).normalize();
    // Fianco sinistro: +z, salvo corpi ruotati (plank laterale, torsioni) che passano j.side.
    const side = j.side ? j.side.clone().normalize() : V(0, 0, 1);
    const front = up.clone().cross(side).normalize();
    const sideN = front.clone().cross(up).normalize();
    const basis = new THREE.Matrix4().makeBasis(front, up, sideN);
    torsoMesh.position.copy(j.pelvis);
    torsoMesh.quaternion.setFromRotationMatrix(basis);
    torsoMesh.scale.set(1, j.pelvis.distanceTo(j.chest) / BODY.torso, 1);
    for (const d of delts) {
      const sh = j['shoulder' + d.s], el = j['elbow' + d.s];
      const dir = el.clone().sub(sh).normalize();
      d.m.position.copy(sh).addScaledVector(dir, 0.035).addScaledVector(up, 0.01);
      d.m.quaternion.copy(tmpQ.setFromUnitVectors(UP, dir));
      d.m.scale.set(0.06, 0.085, 0.058);
    }
    const hup = j.head.clone().sub(j.neck).normalize();
    const hfront = hup.clone().cross(side).normalize();
    const hside = hfront.clone().cross(hup).normalize();
    const hq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(hfront, hup, hside));
    head.position.copy(j.head).addScaledVector(hup, 0.01);
    head.quaternion.copy(hq);
    head.scale.set(0.098, 0.112, 0.086);
    jaw.position.copy(j.head).addScaledVector(hup, -0.045).addScaledVector(hfront, 0.028);
    jaw.quaternion.copy(hq);
    jaw.scale.set(0.068, 0.06, 0.066);
    nose.position.copy(j.head).addScaledVector(hup, -0.005).addScaledVector(hfront, 0.095);
    nose.quaternion.copy(hq);
    nose.scale.set(0.014, 0.024, 0.012);
    ears.forEach((e, i) => {
      e.position.copy(j.head).addScaledVector(hside, (i ? -1 : 1) * 0.085).addScaledVector(hfront, -0.005);
      e.quaternion.copy(hq);
      e.scale.set(0.022, 0.032, 0.012);
    });
  }

  return { group, update };
}

/** Articolazioni simmetriche del tronco: bacino, inclinazione del busto (gradi dalla verticale, + indietro). */
export function torso(pelvis, leanBack, opts = {}) {
  const a = deg(leanBack);
  const up = V(-Math.sin(a), Math.cos(a), 0);
  const front = V(Math.cos(a), Math.sin(a), 0);
  const chest = pelvis.clone().addScaledVector(up, BODY.torso);
  const neck = chest.clone().addScaledVector(up, 0.03);
  const chin = deg(opts.headTilt ?? 0);
  const hdir = up.clone().applyAxisAngle(V(0, 0, 1), -chin);
  const neckTop = neck.clone().addScaledVector(hdir, 0.07);
  const head = neckTop.clone().addScaledVector(hdir, 0.1).addScaledVector(front, 0.015);
  const sh = pelvis.clone().addScaledVector(up, opts.shoulderAt ?? 0.45).addScaledVector(front, -0.01);
  const j = { pelvis, chest, neck, neckTop, head, up, front };
  for (const [s, z] of [['L', 1], ['R', -1]]) {
    j['hip' + s] = pelvis.clone().add(V(0, 0, z * BODY.hipHalf));
    j['shoulder' + s] = sh.clone().add(V(0, opts.shrug ?? 0, z * BODY.shoulderHalf));
  }
  return j;
}

/** Gamba completa con IK: caviglia, direzione del piede (punta), verso del ginocchio. */
export function leg(j, s, ankle, toeDir, pole, soleDir) {
  j['knee' + s] = ik(j['hip' + s], ankle, BODY.thigh, BODY.shin, pole);
  j['ankle' + s] = ankle;
  const t = toeDir.clone().normalize();
  const down = soleDir ? soleDir.clone().normalize() : V(0, -1, 0);
  j['heel' + s] = ankle.clone().addScaledVector(t, -0.05).addScaledVector(down, 0.05);
  j['toe' + s] = ankle.clone().addScaledVector(t, 0.16).addScaledVector(down, 0.055);
}

/** Braccio con IK fino al polso; la mano prosegue verso grip. */
export function arm(j, s, wrist, grip, pole) {
  j['elbow' + s] = ik(j['shoulder' + s], wrist, BODY.upperArm, BODY.forearm, pole);
  j['wrist' + s] = wrist;
  const d = grip.clone().sub(wrist).normalize();
  j['hand' + s] = wrist.clone().addScaledVector(d, 0.07);
}

// ---------- forme per le macchine ----------

export function mesh(geo, color, opts = {}) {
  const m = new THREE.Mesh(geo, material(color, opts.rough ?? 0.6, opts.metal ?? 0.1));
  m.castShadow = opts.shadow !== false;
  m.receiveShadow = true;
  return m;
}

/** Parallelepipedo arrotondato orientato: centro, asse lungo (dir), normale (n), misure. */
export function pad(center, dir, n, [len, thick, width], color = PALETTE.pad) {
  const geo = new THREE.CapsuleGeometry(thick / 2, Math.max(0.001, len - thick), 6, 12);
  const m = mesh(geo, color, { rough: 0.8 });
  const d = dir.clone().normalize();
  const nn = n.clone().normalize();
  const side = nn.clone().cross(d).normalize();
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(nn, d, side));
  m.scale.set(1, 1, width / thick);
  m.position.copy(center);
  return m;
}

/** Tubo tra due punti. */
export function tube(a, b, r = 0.025, color = PALETTE.frame) {
  const d = b.clone().sub(a);
  const m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 16), color, { rough: 0.45, metal: 0.4 });
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}

/** Aggiorna un tubo creato con tube() perché vada da a a b. */
export function setTube(m, a, b) {
  const d = b.clone().sub(a);
  const len = d.length();
  const h = m.geometry.parameters.height;
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.scale.set(1, len / h, 1);
}

export function box(center, [x, y, z], color = PALETTE.frame, rotZ = 0) {
  const m = mesh(new THREE.BoxGeometry(x, y, z), color, { rough: 0.5, metal: 0.25 });
  m.position.copy(center);
  m.rotation.z = rotZ;
  return m;
}

/** Disco (piastra o puleggia) con asse lungo axis. */
export function disc(center, axis, r, thick, color = PALETTE.plate) {
  const m = mesh(new THREE.CylinderGeometry(r, r, thick, 40), color, { rough: 0.5, metal: 0.3 });
  m.position.copy(center);
  m.quaternion.setFromUnitVectors(UP, axis.clone().normalize());
  return m;
}

/** Pacco pesi: piastre impilate; move(dy, n) solleva le prime n dall'alto. */
export function weightStack(base, count = 12, size = [0.26, 0.045, 0.16], gap = 0.008) {
  const g = new THREE.Group();
  const plates = [];
  for (let i = 0; i < count; i++) {
    const p = box(V(0, i * (size[1] + gap) + size[1] / 2, 0), size, i % 2 ? 0x1b1d20 : PALETTE.plate);
    g.add(p);
    plates.push({ p, y: p.position.y });
  }
  const top = count * (size[1] + gap);
  g.position.copy(base);
  return {
    group: g,
    top,
    move(dy, n = 5) {
      plates.forEach((pl, i) => { pl.p.position.y = pl.y + (i >= count - n ? dy : 0); });
    },
  };
}

// ---------- scena e resa ----------

export function stage(canvas, { width, height, camera: cam, target }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.background);
  scene.fog = new THREE.Fog(PALETTE.background, 6, 11);

  const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 50);
  camera.position.copy(cam);
  camera.lookAt(target);

  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x30343a, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(2.5, 5, 3.5);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.camera.left = -3; key.shadow.camera.right = 3;
  key.shadow.camera.top = 3; key.shadow.camera.bottom = -3;
  key.shadow.radius = 4;
  key.shadow.bias = -0.0005;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffe9d0, 0.45);
  fill.position.set(3, 1.5, -2.5);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xbcd4ff, 0.8);
  rim.position.set(-3, 2.5, -3);
  scene.add(rim);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(4, 64),
    new THREE.MeshStandardMaterial({ color: PALETTE.floor, roughness: 0.95 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  return {
    scene, camera, renderer,
    render: () => renderer.render(scene, camera),
    /** Coordinate in pixel di un punto 3D (per i numeri sul disegno della posizione). */
    project(p) {
      const v = p.clone().project(camera);
      return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
    },
  };
}
