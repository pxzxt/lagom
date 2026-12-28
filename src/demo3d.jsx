// 3D movement demo: a smooth mannequin built in three.js that performs each exercise in a loop,
// with the working muscles in colour, the equipment around it, numbered points to watch, and a camera you can turn.
// It reuses the keyframes of demo-poses.js (2D angles), lifted into 3D.
import { useEffect, useRef, useState } from 'preact/hooks';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { POSES } from './demo-poses.js';
import { sideJoints, frontJoints, mix, ease } from './demo.jsx';
import { TARGET } from './training-data.js';

const SKIN = 0xc9ccc4, JOINT = 0xb7bbb2, HOT = 0xc2412d, WARM = 0xe0895a, PROPC = 0x8f948c, METAL = 0x3a3f3c, BAND = 0xd98e1f;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const P2 = (pt, z = 0) => V((pt[0] - 120) / 100, (186 - pt[1]) / 100, z);

// ---------- poses → 3D joints ----------
const SH = 0.19, HP = 0.1;
function joints3D(D, p) {
  const J = {};
  if (D.view === 'side') {
    const j = sideJoints(p);
    J.hip = P2(j.hip); J.chest = P2(j.shoulder); J.head = P2(j.head);
    J.shR = P2(j.shoulder, SH); J.shL = P2(j.shoulder, -SH);
    J.elR = P2(j.elbow, SH); J.haR = P2(j.hand, SH); J.elL = P2(j.elbow2, -SH); J.haL = P2(j.hand2, -SH);
    J.hiR = P2(j.hip, HP); J.hiL = P2(j.hip, -HP);
    J.knR = P2(j.knee, HP); J.anR = P2(j.ankle, HP); J.toR = P2(j.toe, HP);
    J.knL = P2(j.knee2, -HP); J.anL = P2(j.ankle2, -HP); J.toL = P2(j.toe2, -HP);
    // the near and far arms are a pair: when both arms do the same thing, keep them symmetric
    J.fwd = V(J.chest.y - J.hip.y, -(J.chest.x - J.hip.x), 0).normalize();
    J.back = J.hip.clone().lerp(J.chest, 0.5).addScaledVector(J.fwd, -0.14);
    return J;
  }
  // upright body facing the camera (+x), for front and top views
  const up = 0.58;
  J.hip = V(0, 0.9, 0); J.chest = V(0, 0.9 + up, 0); J.head = V(0, 0.9 + up + 0.2, 0);
  J.shR = V(0, J.chest.y, SH); J.shL = V(0, J.chest.y, -SH);
  J.hiR = V(0, 0.9, HP); J.hiL = V(0, 0.9, -HP);
  const seated = D.props.includes('seatf');
  if (seated) {
    J.hip.y = J.hiR.y = J.hiL.y = 0.56; J.chest.y = J.shR.y = J.shL.y = 0.56 + up; J.head.y = J.chest.y + 0.2;
    J.knR = V(0.42, 0.56, HP + 0.04); J.anR = V(0.42, 0.06, HP + 0.04); J.toR = V(0.55, 0.04, HP + 0.04);
    J.knL = V(0.42, 0.56, -HP - 0.04); J.anL = V(0.42, 0.06, -HP - 0.04); J.toL = V(0.55, 0.04, -HP - 0.04);
  } else {
    J.knR = V(0, 0.48, HP + 0.01); J.anR = V(0, 0.06, HP + 0.02); J.toR = V(0.13, 0.03, HP + 0.02);
    J.knL = V(0, 0.48, -HP - 0.01); J.anL = V(0, 0.06, -HP - 0.02); J.toL = V(0.13, 0.03, -HP - 0.02);
  }
  const ua = 0.34, fa = 0.32;
  if (D.view === 'front') {
    if (p.cross) {
      J.elR = V(0.26, J.chest.y - 0.02, 0.02); J.haR = V(0.3, J.chest.y, -0.28);
      J.elL = V(0.18, J.chest.y - 0.25, -SH - 0.02); J.haL = V(0.3, J.chest.y - 0.06, -0.02);
    } else {
      const a = p.a || [5, 5];
      const r = (deg) => (deg * Math.PI) / 180;
      const fwdArm = D.props.includes('wallf') ? 0.1 : 0;
      J.elR = J.shR.clone().add(V(fwdArm, -Math.cos(r(a[0])) * ua, Math.sin(r(a[0])) * ua));
      J.haR = J.elR.clone().add(V(fwdArm, -Math.cos(r(a[1])) * fa, Math.sin(r(a[1])) * fa));
      J.elL = V(J.elR.x, J.elR.y, -J.elR.z); J.haL = V(J.haR.x, J.haR.y, -J.haR.z);
    }
  } else if (p.press !== undefined) {
    const c = V(0.12, J.chest.y - 0.12, 0);
    J.haR = c.clone().add(V(0.08 + p.press * 0.42, 0, 0.02)); J.haL = J.haR.clone().setZ(-0.02);
    J.elR = V(0.12 + p.press * 0.2, J.chest.y - 0.2, 0.2 - p.press * 0.08); J.elL = J.elR.clone().setZ(-J.elR.z);
  } else {
    const f = ((p.fa === undefined ? 90 : p.fa) * Math.PI) / 180;
    J.elR = V(0.05, J.chest.y - ua, SH + 0.03);
    J.haR = J.elR.clone().add(V(Math.sin(f) * fa, 0, -Math.cos(f) * fa));
    J.elL = V(0, J.chest.y - ua, -SH - 0.02); J.haL = V(0, J.chest.y - ua - fa, -SH - 0.04);
  }
  J.fwd = V(1, 0, 0);
  // whole-body placement: lying face down (Y-T-W) or on the side (rotation couché)
  let rot = null, lift = 0;
  if (D.props.includes('prone')) { rot = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2); lift = 0.18; }
  if (D.props.includes('lying')) { rot = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2); lift = 0.24; }
  if (rot) {
    const pivot = J.hip.clone();
    for (const k of Object.keys(J)) { if (k === 'fwd') { J[k].applyQuaternion(rot); continue; } J[k].sub(pivot).applyQuaternion(rot).add(V(0, lift, 0)); }
  }
  J.back = J.hip.clone().lerp(J.chest, 0.5).addScaledVector(J.fwd, -0.14);
  return J;
}

// ---------- the mannequin ----------
// 0 = not used, 1 = helps, 2 = main muscle
function region(id) {
  const t = TARGET[id] || { p: [], s: [] };
  const lv = (...m) => (m.some((x) => t.p.includes(x)) ? 2 : m.some((x) => t.s.includes(x)) ? 1 : 0);
  return {
    thighF: lv('quadriceps', 'adductor', 'abductors'), thighB: lv('hamstring'), glute: lv('gluteal'), calf: lv('calves', 'left-soleus', 'right-soleus'),
    chest: lv('chest'), back: lv('upper-back', 'trapezius', 'lower-back'), abs: lv('abs', 'obliques'),
    shoulder: lv('front-deltoids', 'back-deltoids'), biceps: lv('biceps'), triceps: lv('triceps'), forearm: lv('forearm'),
  };
}
function buildBody(scene, hot) {
  const mat = (level) => new THREE.MeshStandardMaterial({ color: level === 2 ? HOT : level === 1 ? WARM : SKIN, roughness: 0.6, metalness: 0.04 });
  const mx = (...l) => Math.max(...l.map((x) => x || 0));
  const jointMat = new THREE.MeshStandardMaterial({ color: JOINT, roughness: 0.7 });
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 24, 1);
  const sph = new THREE.SphereGeometry(1, 28, 20);
  const limbs = [];
  const limb = (a, b, r0, r1, m) => { const g = new THREE.CylinderGeometry(r1, r0, 1, 24, 1); const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; scene.add(mesh); limbs.push({ mesh, a, b }); };
  const ball = (k, r, m) => { const s = new THREE.Mesh(sph, m || jointMat); s.scale.setScalar(r); s.castShadow = true; scene.add(s); limbs.push({ ball: s, k }); };
  // legs
  const th = mat(mx(hot.thighF, hot.thighB)), cf = mat(hot.calf);
  limb('hiR', 'knR', 0.075, 0.055, th); limb('knR', 'anR', 0.052, 0.035, cf);
  limb('hiL', 'knL', 0.075, 0.055, th); limb('knL', 'anL', 0.052, 0.035, cf);
  limb('anR', 'toR', 0.035, 0.03, jointMat); limb('anL', 'toL', 0.035, 0.03, jointMat);
  ball('knR', 0.056); ball('knL', 0.056); ball('anR', 0.037); ball('anL', 0.037);
  // arms
  const armM = mat(mx(hot.biceps, hot.triceps)), foreM = mat(hot.forearm);
  limb('shR', 'elR', 0.05, 0.04, armM); limb('elR', 'haR', 0.04, 0.03, foreM);
  limb('shL', 'elL', 0.05, 0.04, armM); limb('elL', 'haL', 0.04, 0.03, foreM);
  ball('shR', 0.066, mat(hot.shoulder)); ball('shL', 0.066, mat(hot.shoulder)); ball('elR', 0.042); ball('elL', 0.042); ball('haR', 0.04); ball('haL', 0.04);
  // torso: a tapered body from the hips to the shoulders, plus chest, belly and back panels
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.115, 1, 32, 1), mat(0)); torso.castShadow = true; scene.add(torso);
  const pelvis = new THREE.Mesh(sph, mat(hot.glute)); pelvis.scale.set(0.12, 0.09, 0.14); scene.add(pelvis);
  const chest = new THREE.Mesh(sph, mat(hot.chest)); chest.scale.set(0.07, 0.11, 0.16); scene.add(chest);
  const abs = new THREE.Mesh(sph, mat(hot.abs)); abs.scale.set(0.05, 0.13, 0.1); scene.add(abs);
  const back = new THREE.Mesh(sph, mat(hot.back)); back.scale.set(0.06, 0.17, 0.16); scene.add(back);
  const neck = new THREE.Mesh(cyl, jointMat); neck.scale.set(0.045, 0.1, 0.045); scene.add(neck);
  const head = new THREE.Mesh(sph, mat(0)); head.scale.set(0.1, 0.12, 0.095); head.castShadow = true; scene.add(head);
  const tmp = new THREE.Vector3(), Y = V(0, 1, 0);
  return (J) => {
    for (const l of limbs) {
      if (l.ball) { l.ball.position.copy(J[l.k]); continue; }
      const a = J[l.a], b = J[l.b];
      tmp.subVectors(b, a); const len = tmp.length();
      l.mesh.position.copy(a).addScaledVector(tmp, 0.5);
      l.mesh.quaternion.setFromUnitVectors(Y, tmp.normalize());
      l.mesh.scale.set(1, len, 1);
    }
    const upv = tmp.subVectors(J.chest, J.hip); const tl = upv.length(); const u = upv.clone().normalize();
    const f = J.fwd.clone().normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(Y, u);
    torso.position.copy(J.hip).addScaledVector(u, tl * 0.5); torso.quaternion.copy(q); torso.scale.set(1, tl, 0.72);
    // the body's own frame: up u, forward f, side z
    const side = new THREE.Vector3().crossVectors(f, u).normalize();
    const basis = new THREE.Matrix4().makeBasis(f, u, side); const bq = new THREE.Quaternion().setFromRotationMatrix(basis);
    for (const [m, along, ahead] of [[pelvis, 0.02, 0], [chest, 0.74, 0.085], [abs, 0.36, 0.075], [back, 0.62, -0.075]]) {
      m.position.copy(J.hip).addScaledVector(u, tl * along).addScaledVector(f, ahead); m.quaternion.copy(bq);
    }
    torso.quaternion.copy(bq); torso.scale.set(0.72, tl, 1);
    const n = J.head.clone().sub(J.chest);
    neck.position.copy(J.chest).addScaledVector(n, 0.3); neck.quaternion.setFromUnitVectors(Y, n.clone().normalize());
    head.position.copy(J.head).addScaledVector(n.clone().normalize(), 0.02); head.quaternion.copy(bq);
  };
}

// ---------- equipment ----------
function buildProps(scene, D, J0) {
  const has = (x) => D.props.includes(x);
  const m = new THREE.MeshStandardMaterial({ color: PROPC, roughness: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: METAL, roughness: 0.5, metalness: 0.3 });
  const box = (w, h, d, x, y, z, mat = m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; scene.add(b); return b; };
  const updaters = [];
  const hipY = J0.hip.y, hipX = J0.hip.x;
  if (has('bench') || has('benchlow')) { box(1.4, 0.06, 0.32, -0.2 + (hipX + 0.2) * 0, hipY - 0.1, 0); box(0.06, hipY - 0.13, 0.26, -0.7, (hipY - 0.13) / 2, 0); box(0.06, hipY - 0.13, 0.26, 0.4, (hipY - 0.13) / 2, 0); }
  if (has('bench30')) { const b = box(0.08, 0.7, 0.32, 0, 0, 0); b.position.set(hipX - 0.32, hipY + 0.24, 0); b.rotation.z = -0.95; box(0.45, 0.06, 0.32, hipX + 0.15, hipY - 0.1, 0); box(0.06, hipY - 0.13, 0.26, hipX + 0.1, (hipY - 0.13) / 2, 0); }
  if (has('seat')) { box(0.42, 0.06, 0.36, hipX, hipY - 0.1, 0); box(0.06, hipY - 0.13, 0.06, hipX, (hipY - 0.13) / 2, 0); }
  if (has('seatf')) box(0.5, 0.06, 0.42, 0.12, 0.46, 0);
  if (has('back')) { const u = J0.chest.clone().sub(J0.hip); const len = u.length(); const b = box(0.06, len + 0.12, 0.34, 0, 0, 0); b.position.copy(J0.hip).addScaledVector(u, 0.5).addScaledVector(J0.fwd, -0.13); b.quaternion.setFromUnitVectors(V(0, 1, 0), u.normalize()); }
  if (has('bench2')) { box(0.42, 0.06, 0.36, -0.75, 0.45, 0); box(0.06, 0.42, 0.06, -0.75, 0.21, 0); }
  if (has('benchhigh')) { box(0.7, 0.06, 0.34, 0.66, 0.34, -0.05); box(0.06, 0.32, 0.06, 0.4, 0.16, -0.05); box(0.06, 0.32, 0.06, 0.95, 0.16, -0.05); }
  if (has('step')) box(0.36, 0.1, 0.5, 0.04, 0.05, 0);
  if (has('door')) { box(0.1, 2.0, 0.08, -0.36, 1.0, 0.36); box(0.1, 2.0, 0.08, -0.36, 1.0, -0.6); box(0.1, 0.08, 1.04, -0.36, 2.0, -0.12); }
  if (has('wallf')) box(0.06, 2.1, 2.2, 0.52, 1.05, 0, new THREE.MeshStandardMaterial({ color: 0xe3e6df, roughness: 1 }));
  if (has('prone')) box(1.4, 0.06, 0.4, 0.15, 0.1, 0);
  if (has('pullbar')) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.2, 12), dark); b.rotation.x = Math.PI / 2; b.position.set(0.06, 1.66, 0); scene.add(b); }
  // things that move with the hands or feet
  const dbs = [];
  if (has('db')) for (let k = 0; k < (D.view === 'side' && !['rowingh'].includes(D._id) ? 2 : 2); k++) {
    const g = new THREE.Group();
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 10), dark); g.add(h);
    for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 20), dark); d.position.y = s * 0.075; g.add(d); }
    scene.add(g); dbs.push(g);
  }
  if (dbs.length) updaters.push((J) => {
    const hands = D._id === 'rowingh' ? [J.haR] : [J.haR, J.haL];
    dbs.forEach((g, k) => { g.visible = !!hands[k]; if (!hands[k]) return; g.position.copy(hands[k]); g.quaternion.setFromUnitVectors(V(0, 1, 0), D.view === 'front' ? V(1, 0, 0) : V(0, 0, 1)); });
  });
  const line = (color, dashed) => { const mesh = new THREE.Mesh(new THREE.CylinderGeometry(dashed ? 0.008 : 0.006, dashed ? 0.008 : 0.006, 1, 8), new THREE.MeshStandardMaterial({ color, roughness: 0.6 })); scene.add(mesh); return mesh; };
  const anchorOf = () => {
    if (has('cablehigh')) return V(0.3, 2.0, 0); if (has('cabletop')) return V(J0.haR.x + 0.04, 2.25, 0);
    if (has('cablelow')) return V(1.0, J0.haR.y, 0); if (has('cableface')) return V(1.05, J0.head.y, 0); if (has('band')) return V(1.05, J0.chest.y - 0.12, 0);
    if (has('bandin')) return V(0.15, J0.elR.y, -0.9); if (has('bandout')) return V(0.15, J0.elR.y, 0.95); if (has('bandside')) return V(0.1, J0.chest.y - 0.12, 0.95);
    return null;
  };
  const anc = anchorOf();
  if (anc) {
    const isBand = has('band') || has('bandin') || has('bandout') || has('bandside');
    const ln = line(isBand ? BAND : 0x6b706a, isBand);
    const post = box(0.08, anc.y + 0.05, 0.08, anc.x + (has('cablehigh') || has('cabletop') ? 0 : 0.04), (anc.y + 0.05) / 2, anc.z, m);
    if (has('cabletop') || has('cablehigh')) { post.position.set(anc.x, anc.y + 0.05, anc.z - 0.0); post.scale.set(1, 0.08 / (anc.y + 0.05), 1); }
    const pul = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), dark); pul.position.copy(anc); scene.add(pul);
    const tmp = new THREE.Vector3();
    updaters.push((J) => {
      const hand = J.haL && D.view !== 'top' ? J.haR.clone().add(J.haL).multiplyScalar(0.5) : J.haR;
      tmp.subVectors(hand, anc); const len = tmp.length();
      ln.position.copy(anc).addScaledVector(tmp, 0.5); ln.quaternion.setFromUnitVectors(V(0, 1, 0), tmp.normalize()); ln.scale.set(1, len, 1);
    });
  }
  if (has('plate')) { const pl = box(0.05, 0.5, 0.5, 0, 0, 0, dark); updaters.push((J) => { const sh = J.toR.clone().sub(J.anR); pl.position.copy(J.toR).add(J.toL).multiplyScalar(0.5); const leg = J.anR.clone().sub(J.knR).normalize(); pl.quaternion.setFromUnitVectors(V(1, 0, 0), leg); }); }
  if (has('pad')) { const pd = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 18), dark); scene.add(pd); updaters.push((J) => { pd.position.copy(J.anR).add(J.anL).multiplyScalar(0.5); pd.rotation.set(Math.PI / 2, 0, 0); }); }
  if (has('handles')) { const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 10), dark); scene.add(hd); updaters.push((J) => { hd.position.copy(J.haR).add(J.haL).multiplyScalar(0.5); hd.rotation.set(Math.PI / 2, 0, 0); }); }
  return (J) => updaters.forEach((u) => u(J));
}

// ---------- component ----------
function poseAt(D, k) {
  const n = D.frames.length - 1;
  if (!n) return D.frames[0];
  const pos = k * n; const f = Math.min(n - 1, Math.floor(pos));
  return mix(D.frames[f], D.frames[f + 1], ease(pos - f));
}
const MARK_KEY = { back: 'back', hip: 'hip', knee: 'knR', heel: 'anR', foot: 'anR', hand: 'haR', elbow: 'elR', shoulder: 'shR', head: 'head', body: 'chest' };

export function Demo3D({ id, at }) {
  const D0 = POSES[id];
  const host = useRef(null);
  const marksRef = useRef([]);
  const [play, setPlay] = useState(at === undefined);
  const playRef = useRef(play);
  playRef.current = play;
  useEffect(() => {
    if (!D0 || !host.current) return;
    const D = { ...D0, _id: id };
    const el = host.current;
    const w = el.clientWidth || 360, h = Math.round(w * 0.78);
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: at !== undefined }); } catch (e) { el.dataset.fail = '1'; return; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b4a8, 1.7));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 4, 3); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 12 });
    scene.add(sun);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.ShadowMaterial({ opacity: 0.18 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.17, 64), new THREE.MeshBasicMaterial({ color: 0xd4d8cf })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; scene.add(ring);
    const hot = region(id);
    const setBody = buildBody(scene, hot);
    // bounding box over the movement, to frame the camera
    const bb = new THREE.Box3();
    for (let k = 0; k <= 6; k++) { const J = joints3D(D, poseAt(D, k / 6)); for (const [kk, v] of Object.entries(J)) if (v.isVector3 && kk !== 'fwd') bb.expandByPoint(v); }
    const J0 = joints3D(D, poseAt(D, 0));
    const setProps = buildProps(scene, D, J0);
    const center = bb.getCenter(new THREE.Vector3()); const size = bb.getSize(new THREE.Vector3());
    const camera = new THREE.PerspectiveCamera(32, w / h, 0.05, 50);
    const dist = Math.max(size.x * 1.1, size.y * 1.3, size.z) * 1.55 + 0.55;
    const dir = D.view === 'side' ? V(0.42, 0.28, 1).normalize() : D.props.includes('wallf') ? V(-1, 0.3, 0.5).normalize() : D.props.includes('lying') ? V(0.5, 1.1, 0.4).normalize() : V(1, 0.3, 0.55).normalize();
    camera.position.copy(center).addScaledVector(dir, dist);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(center); controls.enableDamping = true; controls.enablePan = false; controls.minDistance = dist * 0.6; controls.maxDistance = dist * 1.6;
    controls.update();
    const [upS, downS] = D.tempo; const hold = 0.5, top = 0.35; const n = D.frames.length - 1;
    const cycle = n > 1 ? n * 1.4 + hold * 2 : hold + upS + top + downS;
    const t0 = performance.now();
    let raf, k = at === undefined ? 0 : at, last = t0, phase = 0;
    const proj = new THREE.Vector3();
    const frame = (now) => {
      if (playRef.current && n >= 1 && at === undefined) {
        phase += (now - last) / 1000; const s = phase % cycle;
        if (n > 1) k = Math.min(1, Math.max(0, (s - hold) / (cycle - hold * 2)));
        else k = s < hold ? 0 : s < hold + upS ? ease((s - hold) / upS) : s < hold + upS + top ? 1 : 1 - ease((s - hold - upS - top) / downS);
      }
      last = now;
      const J = joints3D(D, poseAt(D, k));
      setBody(J); setProps(J);
      controls.update();
      renderer.render(scene, camera);
      // numbered points follow the figure
      D.marks.forEach((m, i) => {
        const node = marksRef.current[i]; const v = J[MARK_KEY[m.at]]; if (!node || !v) return;
        proj.copy(v).project(camera);
        node.style.transform = `translate(${((proj.x + 1) / 2) * w + 10}px, ${((1 - proj.y) / 2) * h - 22}px)`;
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); controls.dispose(); renderer.dispose(); scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); el.innerHTML = ''; };
  }, [id]);
  if (!D0) return null;
  return (
    <figure class="demo demo3d">
      <div class="demo3d-stage">
        <div ref={host} class="demo3d-canvas" />
        {D0.marks.map((m, i) => <span class="demo3d-mark" ref={(e) => (marksRef.current[i] = e)}>{i + 1}</span>)}
        <span class="demo3d-hint">Glisse pour tourner</span>
      </div>
      <figcaption>
        <ol class="demo-marks">{D0.marks.map((m) => <li>{m.text}</li>)}</ol>
        <div class="demo-foot">
          {!D0.hold && D0.frames.length > 1 && <span>{D0.frames.length > 2 ? 'Enchaîne les positions lentement' : `Effort en ${D0.tempo[0]} s · retour en ${String(D0.tempo[1]).replace('.', ',')} s`}</span>}
          {D0.hold && <span>Position à tenir</span>}
          {at === undefined && D0.frames.length > 1 && <button class="link-btn" onClick={() => setPlay(!play)}>{play ? 'Pause' : 'Reprendre'}</button>}
        </div>
        <div class="demo3d-legend"><span class="sw hot" /> muscles travaillés</div>
      </figcaption>
    </figure>
  );
}
