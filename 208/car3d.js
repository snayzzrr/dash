import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const T = window.TWIN;
const host = document.getElementById('gl');
const pinsHost = document.getElementById('pins3d');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'high-performance'});
} catch (e) {
  host.innerHTML = '<p class="glfail">Le navigateur ne peut pas afficher la 3D (WebGL indisponible).</p>';
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(32, 2, 0.1, 80);
const HOME = {pos: new THREE.Vector3(4.9, 1.9, 4.2), target: new THREE.Vector3(0, 0.62, 0)};
camera.position.copy(HOME.pos);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(HOME.target);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 1.1;
controls.maxDistance = 11;
controls.maxPolarAngle = Math.PI * 0.495;
controls.enablePan = false;
controls.update();

const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.position.set(3.5, 6, 2.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -3.2; sun.shadow.camera.right = 3.2;
sun.shadow.camera.top = 3.2; sun.shadow.camera.bottom = -3.2;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 16;
sun.shadow.bias = -0.0004;
scene.add(sun);
scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x10141c, 0.7));

const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({opacity: 0.42}));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const ring = new THREE.Mesh(new THREE.RingGeometry(2.7, 2.72, 96), new THREE.MeshBasicMaterial({color: 0x3b82ff, transparent: true, opacity: 0.35}));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002;
scene.add(ring);

/* ---------- matériaux ---------- */
const paint = new THREE.MeshPhysicalMaterial({color: 0xe4e8ee, metalness: 0.28, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.07, vertexColors: true, side: THREE.DoubleSide});
const paintPlain = new THREE.MeshPhysicalMaterial({color: 0xe4e8ee, metalness: 0.28, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.07});
const glass = new THREE.MeshPhysicalMaterial({color: 0x0b1017, metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.72, side: THREE.DoubleSide, envMapIntensity: 1.6});
const plastic = new THREE.MeshStandardMaterial({color: 0x15171c, roughness: 0.62, metalness: 0.05});
const dark = new THREE.MeshStandardMaterial({color: 0x07080b, roughness: 0.8});
const chrome = new THREE.MeshStandardMaterial({color: 0xcfd6e0, metalness: 1, roughness: 0.18});
const tireM = new THREE.MeshStandardMaterial({color: 0x0d0e10, roughness: 0.92});
const rimM = new THREE.MeshStandardMaterial({color: 0xaab2bd, metalness: 1, roughness: 0.25});
const lensM = new THREE.MeshPhysicalMaterial({color: 0xdfe8f2, metalness: 0, roughness: 0.03, transmission: 0, transparent: true, opacity: 0.85, clearcoat: 1});
const tailM = new THREE.MeshPhysicalMaterial({color: 0xb0121f, roughness: 0.15, clearcoat: 1, emissive: 0x3a0308, emissiveIntensity: 0.6});
const metalM = new THREE.MeshStandardMaterial({color: 0x6f7886, metalness: 0.9, roughness: 0.4});

let fadeMats = [], baseOpacity = new Map();
const bodyGroup = new THREE.Group();
const innerGroup = new THREE.Group();
scene.add(bodyGroup);
scene.add(innerGroup);
const innerMats = [];
function innerMat(color, o = {}) {
  const m = new THREE.MeshStandardMaterial(Object.assign({color, roughness: 0.55, metalness: 0.35, transparent: true, opacity: 0}, o));
  innerMats.push(m);
  return m;
}

/* ---------- profils ---------- */
const XF = 1.98, XR = -1.98, WR = 0.31;
const AXF = 1.16, AXR = -1.38, ARCH_R = 0.37, ARCH_CY = 0.33;
function smooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
function profile(pts) {
  return x => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (x <= pts[i][0]) {
        const a = pts[i - 1], b = pts[i];
        const t = (x - a[0]) / (b[0] - a[0]);
        const s = t * t * (3 - 2 * t) * 0.5 + t * 0.5;
        return a[1] + (b[1] - a[1]) * s;
      }
    }
    return pts[pts.length - 1][1];
  };
}
const topY = profile([[-1.98, 0.84], [-1.93, 0.95], [-1.7, 0.985], [-1.2, 0.975], [-0.2, 0.955], [0.45, 0.935], [0.62, 0.93], [1.0, 0.895], [1.5, 0.84], [1.8, 0.795], [1.93, 0.72], [1.98, 0.6]]);
function bottomY(x) {
  let y = 0.24;
  if (x > 1.52) y += 0.15 * smooth((x - 1.52) / 0.46);
  if (x < -1.62) y += 0.2 * smooth((-1.62 - x) / 0.36);
  for (const cx of [AXF, AXR]) {
    const d = x - cx;
    if (Math.abs(d) < ARCH_R) y = Math.max(y, ARCH_CY + Math.sqrt(ARCH_R * ARCH_R - d * d));
  }
  return y;
}
function halfW(x) {
  let w = 0.865 - 0.012 * smooth((x - 0.6) / 1.2);
  const t = (x - (XF - 0.34)) / 0.34;
  if (t > 0) w *= 1 - 0.24 * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
  const r = ((XR + 0.3) - x) / 0.3;
  if (r > 0) w *= 1 - 0.2 * (1 - Math.sqrt(Math.max(0, 1 - r * r)));
  return w;
}

/* ---------- lofts ---------- */
function loft(xs, ringAt, colorAt) {
  const N = xs.length;
  const rings = xs.map((x, i) => ringAt(x, i));
  const M = rings[0].length;
  const pos = new Float32Array((N * M + 2) * 3);
  const col = new Float32Array((N * M + 2) * 3).fill(1);
  rings.forEach((r, i) => r.forEach((p, j) => {
    const k = (i * M + j) * 3;
    pos[k] = xs[i]; pos[k + 1] = p[1]; pos[k + 2] = p[0];
    if (colorAt) { const c = colorAt(j, M, xs[i], p); col[k] = col[k + 1] = col[k + 2] = c; }
  }));
  const cs = [0, 1].map(e => {
    const r = rings[e ? N - 1 : 0];
    let cz = 0, cy = 0;
    r.forEach(p => { cz += p[0]; cy += p[1]; });
    return [cz / M, cy / M];
  });
  pos.set([xs[0], cs[0][1], cs[0][0]], N * M * 3);
  pos.set([xs[N - 1], cs[1][1], cs[1][0]], (N * M + 1) * 3);
  const idx = [];
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) {
    const a = i * M + j, b = i * M + (j + 1) % M, c = (i + 1) * M + j, d = (i + 1) * M + (j + 1) % M;
    idx.push(a, c, b, b, c, d);
  }
  for (let j = 0; j < M; j++) {
    idx.push(N * M, j, (j + 1) % M);
    idx.push(N * M + 1, (N - 1) * M + (j + 1) % M, (N - 1) * M + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function mirrorRing(half) {
  const left = [];
  for (let i = half.length - 2; i >= 1; i--) left.push([-half[i][0], half[i][1]]);
  return half.concat(left);
}

/* caisse basse */
function shellRing(x) {
  const yb = bottomY(x), yt = topY(x), h = yt - yb, w = halfW(x);
  const so = Math.min(0.1, 0.22 * h);
  const half = [[0, yb], [w * 0.55, yb], [w * 0.9, yb + 0.012], [w * 0.985, yb + Math.min(0.06, 0.2 * h)]];
  const y0 = yb + Math.min(0.1, 0.3 * h), y1 = yt - so - 0.02;
  for (let u = 0; u < 4; u++) {
    const f = (u + 1) / 5;
    half.push([w * (1 - 0.04 * Math.pow(2 * f - 1, 2)), y0 + (y1 - y0) * f]);
  }
  half.push([w * 0.955, yt - so], [w * 0.9, yt - so * 0.5], [w * 0.82, yt - so * 0.15], [w * 0.6, yt], [w * 0.3, yt + 0.008], [0, yt + 0.012]);
  return mirrorRing(half);
}
const shellX = [];
for (let i = 0; i <= 190; i++) shellX.push(XR + (XF - XR) * (i / 190));
const shellGeo = loft(shellX, shellRing, (j, M) => {
  const k = j < M / 2 ? j : M - j;
  return k <= 2 ? 0.1 : 1;
});
const shell = new THREE.Mesh(shellGeo, paint);
shell.castShadow = true; shell.receiveShadow = true;
bodyGroup.add(shell);

/* habitacle */
const roofY = profile([[-1.74, 0.9], [-1.66, 0.99], [-1.5, 1.2], [-1.25, 1.385], [-0.95, 1.44], [-0.5, 1.452], [-0.1, 1.43], [0.1, 1.375], [0.3, 1.215], [0.5, 1.035], [0.62, 0.95], [0.68, 0.9]]);
const CAB_YB = 0.86;
const cabHalf = x => 0.8 - 0.09 * smooth((x - 0.4) / 0.28) - 0.05 * smooth((-1.35 - x) / 0.35);
const TUMBLE = 0.34;
const TOPF = [0.985, 0.93, 0.86, 0.78, 0.69, 0.58, 0.46, 0.33, 0.17, 0];
function cabRing(x) {
  const yr = roofY(x), wb = cabHalf(x), h = yr - CAB_YB;
  const half = [[0, CAB_YB], [wb, CAB_YB]];
  for (let u = 1; u <= 8; u++) { const y = CAB_YB + h * (u / 9) * 0.9; half.push([wb - (y - CAB_YB) * TUMBLE, y]); }
  const wt = wb - h * 0.9 * TUMBLE;
  TOPF.forEach(f => half.push([wt * f, yr - 0.052 * f * f]));
  return mirrorRing(half);
}
const cabX = [];
for (let i = 0; i <= 150; i++) cabX.push(-1.74 + (0.68 + 1.74) * (i / 150));
const cabGeo = loft(cabX, cabRing);

function sdPoly(pts, px, py) {
  let d = 1e9, inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [x1, y1] = pts[j], [x2, y2] = pts[i];
    const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
    d = Math.min(d, Math.hypot(px - x1 - t * dx, py - y1 - t * dy));
    if ((y1 > py) !== (y2 > py) && px < (x2 - x1) * (py - y1) / (y2 - y1) + x1) inside = !inside;
  }
  return inside ? d : -d;
}
const yTopW = x => roofY(x) - 0.075;
function windowPoly(xs, ylo, yhiAt) {
  const lo = [], hi = [];
  xs.forEach(x => { const yh = yhiAt(x); if (yh > ylo + 0.01) { lo.push([x, ylo]); hi.push([x, yh]); } });
  return lo.concat(hi.reverse());
}
const rangeX = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const winFront = windowPoly(rangeX(-0.33, 0.6, 93), 1.0, x => Math.min(yTopW(x), 1.0 + (0.54 - x) / 1.05));
const winRear = windowPoly(rangeX(-0.43, -1.75, 132), 1.0, x => Math.min(yTopW(x), 1.0 + (x + 1.47) / 0.72));
(function addGlassAttr(geo) {
  const p = geo.attributes.position, k = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = Math.abs(p.getZ(i));
    let d = -1;
    if (z > 0.3) d = Math.max(sdPoly(winFront, x, y), sdPoly(winRear, x, y));
    if (y > 0.97) {
      const hw = cabHalf(x) - (y - CAB_YB) * TUMBLE - 0.075 - z;
      if (x > 0.05 && x < 0.7) d = Math.max(d, Math.min(x - 0.115, 0.625 - x, hw));
      if (x < -1.05 && x > -1.75) d = Math.max(d, Math.min(x + 1.68, -1.12 - x, hw));
    }
    k[i] = Math.max(0, Math.min(1, 0.5 + d / 0.016));
  }
  geo.setAttribute('glassk', new THREE.BufferAttribute(k, 1));
})(cabGeo);
const cabMat = new THREE.MeshPhysicalMaterial({color: 0xe4e8ee, metalness: 0.28, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.07});
cabMat.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float glassk;\nvarying float vGk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGk = glassk;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGk;')
    .replace('#include <color_fragment>', '#include <color_fragment>\nfloat gm = smoothstep(0.46, 0.54, vGk);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.016, 0.024), gm);')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.22, gm);')
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat = mix(material.clearcoat, 0.0, gm);\n#endif')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.0, gm);');
};
const cabin = new THREE.Mesh(cabGeo, cabMat);
cabin.castShadow = true;
bodyGroup.add(cabin);

/* détails de carrosserie */
const bodyDetails = new THREE.Group();
bodyGroup.add(bodyDetails);
function add(mesh, x, y, z, parent = bodyDetails) { mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; }
function box(w, h, d, m) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); }

// calandre et prise d'air basse
function trapezoid(wTop, wBot, h, m) {
  const s = new THREE.Shape();
  s.moveTo(-wBot / 2, -h / 2); s.lineTo(wBot / 2, -h / 2); s.lineTo(wTop / 2, h / 2); s.lineTo(-wTop / 2, h / 2); s.closePath();
  return new THREE.Mesh(new THREE.ShapeGeometry(s), m);
}
const fz = XF + 0.004;
const grille = trapezoid(1.0, 0.78, 0.2, dark);
grille.rotation.y = Math.PI / 2; add(grille, fz, 0.52, 0);
const grilleFrame = trapezoid(1.06, 0.84, 0.25, plastic);
grilleFrame.rotation.y = Math.PI / 2; add(grilleFrame, fz - 0.004, 0.52, 0);
for (let i = 0; i < 5; i++) { const b = box(0.004, 0.012, 0.86 - Math.abs(i - 2) * 0.03, chrome); add(b, fz + 0.004, 0.46 + i * 0.035, 0); }
const upperGrille = box(0.02, 0.06, 0.6, plastic); add(upperGrille, fz - 0.01, 0.69, 0);
const lion = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 24), chrome);
lion.rotation.z = Math.PI / 2; add(lion, fz + 0.004, 0.69, 0);
const lowerLip = box(0.02, 0.05, 1.2, plastic); add(lowerLip, XF - 0.02, 0.36, 0);
for (const s of [-1, 1]) {
  const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 24), dark);
  fog.rotation.z = Math.PI / 2; add(fog, XF - 0.07, 0.38, s * 0.62);
  const fogRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.008, 8, 24), chrome);
  fogRing.rotation.y = Math.PI / 2; add(fogRing, XF - 0.06, 0.38, s * 0.62);
}
// plaques
const plate = (x, rot) => { const p = box(0.012, 0.12, 0.52, new THREE.MeshStandardMaterial({color: 0xf3f3ee, roughness: 0.5})); add(p, x, 0.42, 0); };
plate(XF + 0.008, 0);
plate(XR - 0.008, 0);

// phares et feux
for (const s of [-1, 1]) {
  const head = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), lensM);
  head.scale.set(0.2, 0.065, 0.19); head.rotation.y = s * -0.55;
  add(head, XF - 0.17, 0.745, s * 0.66);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), dark);
  inner.scale.set(0.17, 0.045, 0.14); inner.rotation.y = s * -0.55;
  add(inner, XF - 0.175, 0.745, s * 0.655);
  const drl = box(0.015, 0.012, 0.16, new THREE.MeshBasicMaterial({color: 0xf4f9ff}));
  drl.rotation.y = s * -0.55; add(drl, XF - 0.07, 0.715, s * 0.7);
  const tail = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), tailM);
  tail.scale.set(0.045, 0.13, 0.09); tail.rotation.y = s * 0.45;
  add(tail, XR + 0.045, 0.88, s * 0.72);
  for (let c = 0; c < 3; c++) {
    const claw = box(0.006, 0.15, 0.008, dark);
    claw.rotation.y = s * 0.45;
    add(claw, XR + 0.0, 0.88, s * (0.685 + c * 0.035));
  }
}
// rétroviseurs
for (const s of [-1, 1]) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), paintPlain);
  m.scale.set(0.09, 0.062, 0.1); add(m, 0.6, 1.0, s * 0.94);
  const mg = box(0.012, 0.075, 0.1, dark); mg.rotation.y = s * 0.0; add(mg, 0.555, 1.0, s * 0.94);
  const stem = box(0.07, 0.02, 0.07, plastic); add(stem, 0.64, 0.96, s * 0.88);
}
// poignées, joints, bas de caisse, arches
for (const s of [-1, 1]) {
  for (const x of [0.0, -0.82]) add(box(0.12, 0.022, 0.012, plastic), x, 0.84, s * 0.872);
  for (const x of [0.5, -0.34, -1.24]) add(box(0.006, 0.6, 0.008, dark), x, 0.6, s * 0.868);
  add(box(1.95, 0.065, 0.012, plastic), -0.3, 0.28, s * 0.867);
  for (const cx of [AXF, AXR]) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(ARCH_R + 0.005, 0.016, 8, 40, Math.PI), plastic);
    arc.position.set(cx, ARCH_CY, s * 0.868);
    add(arc, cx, ARCH_CY, s * 0.868);
  }
  // clignotants latéraux
  add(box(0.05, 0.02, 0.012, new THREE.MeshStandardMaterial({color: 0xff9c1a, emissive: 0x663300, roughness: 0.3})), 1.2, 0.82, s * 0.86);
}
/* ---------- roues ---------- */
function wheel() {
  const g = new THREE.Group();
  const prof = [[0.205, -0.085], [0.25, -0.097], [0.29, -0.09], [0.305, -0.06], [0.31, -0.02], [0.31, 0.02], [0.305, 0.06], [0.29, 0.09], [0.25, 0.097], [0.205, 0.085]].map(p => new THREE.Vector2(p[0], p[1]));
  const tire = new THREE.Mesh(new THREE.LatheGeometry(prof, 56), tireM);
  tire.rotation.x = Math.PI / 2; tire.castShadow = true; g.add(tire);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.17, 40, 1, true), rimM);
  barrel.rotation.x = Math.PI / 2; g.add(barrel);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 40), new THREE.MeshStandardMaterial({color: 0x101216, roughness: 0.7}));
  bowl.rotation.x = Math.PI / 2; bowl.position.z = 0.0; g.add(bowl);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 10, 48), rimM);
  lip.position.z = 0.083; g.add(lip);
  const sp = new THREE.Shape();
  sp.moveTo(-0.022, 0.04); sp.lineTo(-0.033, 0.19); sp.quadraticCurveTo(0, 0.208, 0.033, 0.19); sp.lineTo(0.022, 0.04); sp.closePath();
  const spg = new THREE.ExtrudeGeometry(sp, {depth: 0.022, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2});
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(spg, rimM);
    s.rotation.z = i * Math.PI * 2 / 5; s.position.z = 0.055; g.add(s);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 28), rimM);
  hub.rotation.x = Math.PI / 2; hub.position.z = 0.078; g.add(hub);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.034, 24), dark);
  cap.rotation.x = Math.PI / 2; cap.position.z = 0.08; g.add(cap);
  for (let i = 0; i < 5; i++) {
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 8), chrome);
    const a = i * Math.PI * 2 / 5;
    nut.rotation.x = Math.PI / 2; nut.position.set(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.085); g.add(nut);
  }
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.02, 40), metalM);
  disc.rotation.x = Math.PI / 2; disc.position.z = 0.0; g.add(disc);
  const cal = box(0.07, 0.1, 0.05, new THREE.MeshStandardMaterial({color: 0x2a2f38, roughness: 0.5, metalness: 0.5}));
  cal.position.set(0.1, 0.06, 0.0); cal.rotation.z = 0.5; g.add(cal);
  return g;
}
const wheels = [];
for (const [cx, s] of [[AXF, 1], [AXF, -1], [AXR, 1], [AXR, -1]]) {
  const w = wheel();
  w.position.set(cx, WR, s * 0.765);
  if (s < 0) w.rotation.y = Math.PI;
  w.traverse(o => { if (o.isMesh) o.castShadow = true; });
  bodyGroup.add(w);
  wheels.push(w);
}

/* ---------- intérieur et mécanique (radiographie) ---------- */
const iDark = innerMat(0x20242c), iGrey = innerMat(0x586070), iBlue = innerMat(0x3b82ff, {metalness: 0.1}), iSeat = innerMat(0x2b2f38, {roughness: 0.9, metalness: 0}), iMetal = innerMat(0x8d97a8, {metalness: 0.9, roughness: 0.35}), iOrange = innerMat(0xd2762a, {metalness: 0.2});
function ib(w, h, d, m, x, y, z, ry = 0, rz = 0) { const b = box(w, h, d, m); b.position.set(x, y, z); b.rotation.y = ry; b.rotation.z = rz; innerGroup.add(b); return b; }
function icyl(r, h, m, x, y, z, rx = 0, ry = 0, rz = 0) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), m); c.position.set(x, y, z); c.rotation.set(rx, ry, rz); innerGroup.add(c); return c; }
// moteur et boîte
ib(0.52, 0.46, 0.56, iGrey, 1.34, 0.62, -0.08);
ib(0.3, 0.12, 0.5, iDark, 1.34, 0.9, -0.08);
for (let i = 0; i < 4; i++) icyl(0.04, 0.1, iMetal, 1.2 + i * 0.1, 0.94, -0.08);
ib(0.34, 0.4, 0.36, iBlue, 1.3, 0.55, 0.42);
icyl(0.09, 0.22, iOrange, 1.62, 0.55, -0.1, 0, 0, Math.PI / 2);
ib(0.3, 0.1, 0.34, iDark, 1.34, 0.3, -0.08);
icyl(0.09, 0.16, iMetal, 1.62, 0.5, -0.34, Math.PI / 2);
ib(0.2, 0.2, 0.2, iDark, 1.45, 0.4, 0.4);
// boîte à air, batterie, radiateur
ib(0.26, 0.14, 0.3, iDark, 1.55, 0.8, 0.4);
ib(0.26, 0.2, 0.2, iBlue, 1.62, 0.74, -0.52);
ib(0.05, 0.44, 0.78, iGrey, 1.86, 0.55, 0);
for (let i = 0; i < 6; i++) ib(0.04, 0.01, 0.74, iDark, 1.88, 0.38 + i * 0.07, 0);
// pare-brise: maître-cylindre
ib(0.12, 0.1, 0.1, iOrange, 0.85, 0.75, -0.42);
// échappement
const exhaustPts = [new THREE.Vector3(1.25, 0.45, 0.15), new THREE.Vector3(0.7, 0.3, 0.25), new THREE.Vector3(-0.2, 0.28, 0.28), new THREE.Vector3(-1.4, 0.3, 0.28), new THREE.Vector3(-1.95, 0.34, 0.3)];
const exhaust = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(exhaustPts), 40, 0.028, 10), iMetal);
innerGroup.add(exhaust);
icyl(0.065, 0.45, iOrange, 0.5, 0.3, 0.28, 0, 0, Math.PI / 2);
icyl(0.09, 0.5, iMetal, -1.65, 0.3, 0.28, 0, 0, Math.PI / 2);
icyl(0.07, 0.3, iBlue, -0.2, 0.32, -0.3, 0, 0, Math.PI / 2);
// réservoir
ib(0.75, 0.2, 0.7, iGrey, -0.65, 0.3, 0);
// cardans et train roulant
for (const s of [-1, 1]) {
  icyl(0.018, 0.5, iMetal, AXF, 0.33, s * 0.43, Math.PI / 2);
  for (const [cx, r] of [[AXF, 0.55], [AXR, 0.5]]) {
    const pts = [];
    for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2 * 5; pts.push(new THREE.Vector3(Math.cos(a) * 0.045, 0.3 + (i / 60) * 0.28, Math.sin(a) * 0.045)); }
    const spring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.009, 6), iMetal);
    spring.position.set(cx, 0.28, s * 0.6);
    innerGroup.add(spring);
  }
}
ib(0.1, 0.06, 0.9, iGrey, 0.95, 0.38, 0);
ib(0.8, 0.05, 0.1, iGrey, AXR, 0.3, 0.0, 0);
ib(0.05, 0.05, 1.3, iMetal, AXR, 0.28, 0);
// habitacle: planche de bord, volant, écran, sièges
ib(0.32, 0.2, 1.46, iDark, 0.62, 0.8, 0, 0, -0.18);
ib(0.025, 0.16, 0.26, iBlue, 0.7, 0.9, 0, 0, -0.32);
ib(0.18, 0.1, 0.2, iDark, 0.52, 0.96, -0.36);
const sw = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.016, 12, 36), iGrey);
sw.position.set(0.42, 0.9, -0.36); sw.rotation.y = Math.PI / 2; sw.rotation.x = 0; sw.rotation.z = 0; sw.rotation.order = 'YXZ'; sw.rotation.x = -0.45; innerGroup.add(sw);
for (const s of [-1, 1]) {
  ib(0.5, 0.12, 0.5, iSeat, -0.12, 0.5, s * 0.36);
  ib(0.1, 0.62, 0.5, iSeat, -0.4, 0.84, s * 0.36, 0, 0.2);
  ib(0.1, 0.16, 0.3, iSeat, -0.45, 1.2, s * 0.36, 0, 0.2);
}
ib(0.5, 0.1, 1.2, iSeat, -1.0, 0.5, 0);
ib(0.1, 0.5, 1.2, iSeat, -1.28, 0.8, 0, 0, 0.2);
ib(0.5, 0.1, 0.2, iGrey, 0.1, 0.5, 0);
ib(0.45, 0.04, 1.1, iGrey, -1.6, 0.52, 0);
for (const s of [-1, 1]) ib(0.03, 0.5, 0.01, iOrange, -0.37, 1.0, s * 0.74, 0, -0.1);

fadeMats = [paint, paintPlain, cabMat, glass, lensM, tailM, plastic, dark, chrome];
baseOpacity = new Map(fadeMats.map(m => [m, m.opacity]));
const edgeMat = new THREE.LineBasicMaterial({color: 0x6aa6ff, transparent: true, opacity: 0});
const edges = [shell, cabin].map(m => {
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 38), edgeMat);
  bodyGroup.add(e); return e;
});
innerGroup.visible = false;

/* ---------- repères cliquables ---------- */
const P3 = {
  phares: [1.88, 0.76, 0.66, 0.8, 0.1, 0.6], feux_ar: [-1.97, 0.88, 0.7, -0.8, 0.1, 0.6], vitrage: [0.36, 1.17, 0.3, 0.7, 0.7, 0],
  retros: [0.6, 1.07, 0.95, 0.1, 0.3, 1], carrosserie: [-0.4, 0.7, 0.875, 0, 0, 1], pc_av: [1.99, 0.4, 0.3, 1, 0, 0], pc_ar: [-1.99, 0.5, 0.28, -1, 0, 0],
  habitacle: [-0.75, 1.2, 0.74, 0, 0.35, 1], admin: [0.56, 1.0, -0.5, 0.8, 0.5, 0],
  pneus_av: [AXF, 0.31, 0.88, 0, 0, 1], pneus_ar: [AXR, 0.31, 0.88, 0, 0, 1], frein_av: [AXF, 0.31, 0.7], frein_ar: [AXR, 0.31, 0.7],
  susp_av: [AXF, 0.55, 0.6], susp_ar: [AXR, 0.55, 0.6], direction: [0.95, 0.4, 0], cardans: [AXF, 0.34, -0.45],
  moteur: [1.34, 0.66, -0.08], boite: [1.3, 0.55, 0.42], huile: [1.34, 0.3, -0.08], distribution: [1.34, 0.68, -0.4], air: [1.55, 0.82, 0.4], clim: [1.62, 0.5, -0.34],
  batterie: [1.62, 0.78, -0.52], alt: [1.45, 0.4, 0.4], refroid: [1.86, 0.6, 0], liquide_frein: [0.85, 0.8, -0.42], reservoir: [-0.65, 0.34, 0],
  fap: [0.5, 0.36, 0.28], scr: [-0.2, 0.38, -0.3],
  ecran: [0.72, 0.95, 0], instr: [0.52, 1.02, -0.36], volant: [0.42, 0.9, -0.36], sieges: [-0.2, 0.68, 0.36], ceintures: [-0.37, 1.05, 0.74], portes: [0.0, 0.8, 0.8], coffre: [-1.6, 0.6, 0]
};
const pinEls = {};
T.PARTS.forEach(p => {
  const c = P3[p.id];
  if (!c) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'pin3 s-none'; b.setAttribute('aria-label', p.n); b.title = p.n;
  b.addEventListener('click', ev => { ev.stopPropagation(); T.pick(p.id); });
  pinsHost.appendChild(b);
  pinEls[p.id] = {b, pos: new THREE.Vector3(c[0], c[1], c[2]), n: c.length > 3 ? new THREE.Vector3(c[3], c[4], c[5]).normalize() : null, p};
});

/* ---------- état ---------- */
let xray = false, xk = 0, tween = null, lastSel = null;
function setXray(on) { xray = !!on; }
function applyPaint() {
  const c = T.paint();
  paint.color.set(c[0]); paintPlain.color.set(c[0]); cabMat.color.set(c[0]);
  const rough = c[3] === 'Noir' ? 0.18 : 0.3;
  paint.roughness = paintPlain.roughness = cabMat.roughness = rough;
}
function updatePins() {
  T.PARTS.forEach(p => {
    const e = pinEls[p.id]; if (!e) return;
    const st = T.info(p).state;
    e.b.className = 'pin3 s-' + st + (T.sel() === p.id ? ' sel' : '');
  });
  applyPaint();
}
function flyTo(pos, target) { tween = {pos: pos.clone(), target: target.clone()}; }
function reset() {
  flyTo(HOME.pos, HOME.target);
}
function focusPart(id) {
  const e = pinEls[id]; if (!e) return;
  const p = e.p, internal = p.v === 'mech';
  setXray(internal);
  const dir = new THREE.Vector3().subVectors(camera.position, controls.target).normalize();
  let d = 1.9;
  if (e.n && !internal) { dir.copy(e.n).multiplyScalar(0.8).add(new THREE.Vector3(0, 0.25, 0)).normalize(); d = 2.4; }
  else { dir.y = Math.max(dir.y, 0.35); dir.normalize(); if (e.pos.z < 0 && dir.z < 0.2) dir.z = Math.abs(dir.z) + 0.2; dir.normalize(); }
  flyTo(e.pos.clone().addScaledVector(dir, d), e.pos);
}
function focusSystem(sid) {
  const ps = T.PARTS.filter(p => p.s === sid && pinEls[p.id]);
  if (!ps.length) return;
  const c = new THREE.Vector3(); ps.forEach(p => c.add(pinEls[p.id].pos)); c.multiplyScalar(1 / ps.length);
  setXray(ps.some(p => p.v === 'mech'));
  const dir = new THREE.Vector3().subVectors(camera.position, controls.target).normalize(); dir.y = Math.max(dir.y, 0.3); dir.normalize();
  flyTo(c.clone().addScaledVector(dir, 3.0), c);
}
controls.addEventListener('start', () => { tween = null; });

/* ---------- boucle ---------- */
const tmp = new THREE.Vector3(), camDir = new THREE.Vector3();
function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (w < 560) camera.fov = 44; else camera.fov = 32;
  if (!resize.done) { resize.done = true; if (w < 560) { camera.position.sub(HOME.target).multiplyScalar(0.7).add(HOME.target); HOME.pos.copy(camera.position); } }
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host);
window.addEventListener('resize', resize);
function frame() {
  const vis = host.clientWidth > 0 && !document.hidden;
  if (!vis) return;
  if (tween) {
    camera.position.lerp(tween.pos, 0.09);
    controls.target.lerp(tween.target, 0.09);
    if (camera.position.distanceTo(tween.pos) < 0.01 && controls.target.distanceTo(tween.target) < 0.005) tween = null;
  }
  controls.update();
  const goal = xray ? 1 : 0;
  xk += (goal - xk) * 0.12;
  if (Math.abs(goal - xk) < 0.003) xk = goal;
  fadeMats.forEach(m => {
    const base = baseOpacity.get(m);
    m.transparent = xk > 0.002 || base < 1;
    m.opacity = base * (1 - 0.88 * xk);
    m.depthWrite = xk < 0.4 && (base >= 1 || m === glass ? m !== glass : true);
  });
  edgeMat.opacity = 0.35 * xk;
  innerGroup.visible = xk > 0.04;
  innerMats.forEach(m => { m.opacity = xk; });
  ground.material.opacity = 0.42 * (1 - 0.5 * xk);
  renderer.render(scene, camera);
  const w = host.clientWidth, h = host.clientHeight;
  camDir.copy(camera.position);
  T.PARTS.forEach(p => {
    const e = pinEls[p.id]; if (!e) return;
    let show = true;
    if (!xray && p.v === 'mech') show = false;
    if (show && !xray && e.n) {
      tmp.subVectors(camera.position, e.pos).normalize();
      if (tmp.dot(e.n) < 0.08) show = false;
    }
    if (show && !xray && !e.n && p.v !== 'ext') show = false;
    tmp.copy(e.pos).project(camera);
    if (tmp.z > 1 || tmp.z < -1) show = false;
    e.b.style.display = show ? '' : 'none';
    if (show) e.b.style.transform = 'translate(' + ((tmp.x * 0.5 + 0.5) * w).toFixed(1) + 'px,' + ((-tmp.y * 0.5 + 0.5) * h).toFixed(1) + 'px) translate(-50%,-50%)';
  });
}
renderer.setAnimationLoop(frame);
resize();

window.TWIN3D = {update: updatePins, setXray, focusPart, focusSystem, reset, resize, isXray: () => xray, _scene: scene, _camera: camera, _controls: controls};
updatePins();
if (window.TWIN.onReady) window.TWIN.onReady();
