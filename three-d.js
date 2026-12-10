// 3D clinic tour + teeth explorer. All geometry is made here in code; no external models.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .65, ...o });
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function mount(canvas, fov) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  r.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, .1, 100);
  scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture;
  const state = { visible: false, portrait: false };
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    r.setSize(w, h, false); camera.aspect = w / h; state.portrait = w < h;
    camera.fov = w < h ? fov * 1.45 : fov; camera.updateProjectionMatrix();
  }).observe(canvas);
  new IntersectionObserver(e => state.visible = e[0].isIntersecting).observe(canvas);
  const loop = fn => r.setAnimationLoop(t => { if (state.visible) { fn(t / 1000); r.render(scene, camera); } });
  return { r, scene, camera, state, loop };
}

function mesh(parent, geo, material, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos); m.rotation.set(...rot); m.castShadow = m.receiveShadow = true;
  parent.add(m); return m;
}
const box = (w, h, d, rad = .08) => new RoundedBoxGeometry(w, h, d, 4, Math.min(rad, w / 2, h / 2, d / 2));
const cyl = (a, b, h, s = 40) => new THREE.CylinderGeometry(a, b, h, s);
const tube = (pts, rad) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, rad, 14);

/* ---------------- clinic tour ---------------- */
function clinic(root) {
  const { r, scene, camera, state, loop } = mount(root.querySelector('canvas'), 40);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.environmentIntensity = .3; r.toneMappingExposure = .9;
  scene.fog = new THREE.Fog('#08201f', 15, 30);
  scene.add(new THREE.HemisphereLight('#bfe8e2', '#0a2a2a', .75));
  const sun = new THREE.DirectionalLight('#ffd2ac', 2.3);
  sun.position.set(6, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 10, bottom: -10 }); sun.shadow.bias = -.0004;
  scene.add(sun);

  const ivory = mat('#1b5254'), champ = mat('#0f3a3c'), sage = mat('#2f8a85', { roughness: .6 }),
    olive = mat('#06191a'), wood = mat('#c97f55', { roughness: .45 }), white = mat('#eef4f2', { roughness: .3 }),
    brass = mat('#e09a6c', { metalness: .9, roughness: .28 }), glow = mat('#fff4dc', { emissive: '#ffe7b8', emissiveIntensity: 1.6 }),
    screen = mat('#1c231f', { emissive: '#5f8f86', emissiveIntensity: .55 });

  mesh(scene, new THREE.PlaneGeometry(40, 16), mat('#103b3d', { roughness: .32, metalness: .15 }), [0, 0, 2], [-Math.PI / 2, 0, 0]);
  // back wall with three arched niches
  const wall = new THREE.Shape(); wall.moveTo(-14, 0); wall.lineTo(14, 0); wall.lineTo(14, 6); wall.lineTo(-14, 6);
  for (const x of [-7.5, 0, 7.5]) {
    const h = new THREE.Path(); h.moveTo(x - 1.6, .01); h.lineTo(x - 1.6, 2.7); h.absarc(x, 2.7, 1.6, Math.PI, 0, true); h.lineTo(x + 1.6, .01);
    wall.holes.push(h);
  }
  mesh(scene, new THREE.ExtrudeGeometry(wall, { depth: .4, bevelEnabled: false, curveSegments: 48 }), ivory, [0, 0, -3.4]);
  mesh(scene, new THREE.PlaneGeometry(28, 6), champ, [0, 3, -4.2]);
  mesh(scene, new THREE.TorusGeometry(1.6, .035, 10, 64, Math.PI), brass, [-7.5, 2.7, -2.98]);
  mesh(scene, new THREE.TorusGeometry(1.6, .035, 10, 64, Math.PI), brass, [0, 2.7, -2.98]);

  for (const [x, y, z, power] of [[-7.5, 3.4, 0, 14], [0, 3, .4, 16], [5.2, 3.2, .2, 12], [0, 3.4, -3.9, 18], [-7.5, 3.4, -3.9, 14]]) {
    const l = new THREE.PointLight('#ffb98c', power, 8, 1.6); l.position.set(x, y, z); scene.add(l);
  }
  const plant = (x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    mesh(g, cyl(.34, .24, .7), mat('#d99a74'), [0, .35, 0]);
    const leaf = new THREE.SphereGeometry(.2, 16, 10);
    for (let i = 0; i < 38; i++) {
      const a = i * 2.4, h = .8 + (i % 13) * .095, rad = .14 + (i % 5) * .08;
      mesh(g, leaf, i % 3 ? sage : mat('#1f6a5f'), [Math.cos(a) * rad, h, Math.sin(a) * rad], [.5, a, .7]).scale.set(1, .22, .55);
    }
  };
  const pendant = x => {
    mesh(scene, cyl(.008, .008, 2), olive, [x, 4.9, -.6]);
    mesh(scene, new THREE.SphereGeometry(.28, 32, 16), glow, [x, 3.85, -.6]);
    mesh(scene, new THREE.TorusGeometry(.29, .015, 8, 48), brass, [x, 3.85, -.6], [Math.PI / 2, 0, 0]);
  };
  [-8.6, -6.4, -.9, .9].forEach(pendant);

  // reception, x = -7.5
  mesh(scene, box(3.2, 1.15, 1, .45), wood, [-7.5, .58, -.9]);
  for (let i = 0; i < 24; i++) mesh(scene, cyl(.035, .035, 1, 8), champ, [-8.7 + i * .104, .55, -.39]);
  mesh(scene, box(3.4, .1, 1.15, .05), white, [-7.5, 1.2, -.9]);
  mesh(scene, box(.7, .45, .05, .02), screen, [-7, 1.55, -1.05]);
  mesh(scene, new THREE.SphereGeometry(.12, 24, 12, 0, 7, 0, Math.PI / 2), brass, [-8.4, 1.25, -.6]);
  plant(-9.9, -1.8, 1.3);

  // lounge, x = -3.8
  mesh(scene, box(2.5, .38, 1, .18), sage, [-3.8, .45, -1.7]);
  mesh(scene, box(2.5, .85, .32, .16), sage, [-3.8, .95, -2.1]);
  for (const s of [-1, 1]) mesh(scene, box(.3, .7, 1, .15), sage, [-3.8 + s * 1.28, .6, -1.7]);
  mesh(scene, cyl(.6, .6, .07), white, [-3.4, .55, -.3]); mesh(scene, cyl(.06, .2, .52), brass, [-3.4, .26, -.3]);
  mesh(scene, new THREE.SphereGeometry(.16, 24, 16), champ, [-3.55, .75, -.3]);
  plant(-2, -2.3);

  // treatment chair, x = 0
  const chair = new THREE.Group(); chair.position.set(.1, 0, -.5); chair.rotation.y = -.45; scene.add(chair);
  mesh(chair, box(1.3, .14, .8, .07), white, [0, .07, 0]);
  mesh(chair, cyl(.2, .3, .6), white, [0, .42, 0]);
  mesh(chair, box(1.5, .2, .82, .1), white, [0, .76, 0]);
  mesh(chair, box(1.3, .2, .74, .1), sage, [0, .94, 0]);
  mesh(chair, box(1.35, .2, .74, .1), sage, [-1.08, 1.34, 0], [0, 0, -.68]);
  mesh(chair, box(.46, .2, .46, .1), sage, [-1.78, 1.86, 0], [0, 0, -.5]);
  mesh(chair, box(1.05, .17, .68, .08), sage, [1.12, .86, 0], [0, 0, -.2]);
  for (const z of [-.46, .46]) mesh(chair, box(.8, .09, .12, .045), brass, [-.2, 1.2, z]);
  // lamp
  mesh(scene, cyl(.07, .1, 2.9), white, [-2, 1.45, -1.3]);
  mesh(scene, tube([V(-2, 2.9, -1.3), V(-1.4, 3.35, -1.1), V(-.55, 3.05, -.6), V(-.5, 2.65, -.4)], .045), brass);
  const lamp = new THREE.Group(); lamp.position.set(-.45, 2.55, -.35); lamp.rotation.set(.1, 0, .4); scene.add(lamp);
  mesh(lamp, cyl(.2, .42, .18), white); mesh(lamp, cyl(.32, .32, .02), glow, [0, -.1, 0]);
  // tray
  mesh(scene, cyl(.04, .04, 1.05), brass, [1.2, .55, .5]); mesh(scene, cyl(.3, .34, .08), white, [1.2, .05, .5]);
  mesh(scene, box(.95, .06, .55, .03), white, [1.2, 1.1, .5]);
  for (let i = 0; i < 5; i++) mesh(scene, cyl(.014, .014, .38, 8), mat('#c9ccc8', { metalness: 1, roughness: .2 }), [.9 + i * .15, 1.15, .5], [Math.PI / 2, 0, 0]);
  plant(2.8, -2.2, 1.1);

  // 3D scanner, x = 5
  mesh(scene, box(.55, 3.1, .55, .2), white, [5.2, 1.55, -1.8]);
  const head = new THREE.Group(); head.position.set(5.2, 2.25, -.9); scene.add(head);
  mesh(head, new THREE.TorusGeometry(.72, .17, 24, 64), white, [0, 0, 0], [Math.PI / 2, 0, 0]);
  mesh(head, new THREE.TorusGeometry(.72, .02, 8, 64), brass, [0, .18, 0], [Math.PI / 2, 0, 0]);
  mesh(head, box(.35, .3, 1, .1), white, [0, .05, -.6]);
  mesh(scene, box(1.5, 1, .08, .03), olive, [7.5, 2.1, -2.9]);
  mesh(scene, box(1.38, .88, .02, .01), screen, [7.5, 2.1, -2.84]);
  for (let i = 0; i < 12; i++) { const a = -1.25 + i * .227; mesh(scene, box(.07, .2, .02, .03), white, [7.5 + Math.sin(a) * .5, 2.28 - Math.cos(a) * .35, -2.81]); }

  // camera stops: [position, look-at]
  const hero = root.classList.contains('is-hero');
  const stops = [
    hero ? [V(-1, 2.7, 8.6), V(-2.7, 1.5, -.6)] : [V(0, 3, 11.5), V(0, 1.6, -1)], [V(-6, 2.3, 4.6), V(-7.4, 1.2, -1)], [V(-2.4, 2.2, 4), V(-3.6, .9, -1.4)],
    [V(2, 2.7, 3.8), V(-.4, 1.3, -.6)], [V(3.2, 2.6, 3.6), V(5.5, 1.9, -1.5)]];
  const caps = [...root.querySelectorAll('.cap3d')], dots = [...root.querySelectorAll('.dots i')];
  const pos = stops[0][0].clone(), look = stops[0][1].clone(), p = V(0, 0, 0), l = V(0, 0, 0);
  let on = -1;
  loop(t => {
    const box = root.getBoundingClientRect();
    const k = THREE.MathUtils.clamp(-(box.top - 106) / (box.height - innerHeight + 106), 0, 1) * (stops.length - 1);
    const i = Math.min(Math.floor(k), stops.length - 2), f = THREE.MathUtils.smoothstep(k - i, .15, .85);
    p.lerpVectors(stops[i][0], stops[i + 1][0], f); l.lerpVectors(stops[i][1], stops[i + 1][1], f);
    if (state.portrait) {
      const first = hero ? Math.max(0, 1 - k) : 0; // phone: centre the chair, text sits below it
      p.x += 3.3 * first; l.x += 3.9 * first; l.y -= 2.6 * first;
      p.sub(l).multiplyScalar(1.12).add(l);
    }
    const ease = calm || on < 0 ? 1 : .09; // first frame starts on its mark
    pos.lerp(p, ease); look.lerp(l, ease);
    camera.position.copy(pos); if (!calm) camera.position.x += Math.sin(t * .35) * .06; camera.lookAt(look);
    head.rotation.y = calm ? 0 : t * .7;
    const now = Math.round(k);
    if (now !== on) { on = now; caps.forEach((c, j) => c.classList.toggle('show', j === now)); dots.forEach((d, j) => d.classList.toggle('show', j === now)); }
  });
}

/* ---------------- teeth explorer ---------------- */
const KINDS = {
  I1: ['Central incisor', 'Cuts food and shapes the front of your smile.', .60, .92, .34, 1],
  I2: ['Lateral incisor', 'Cuts and holds food beside the central incisors.', .48, .84, .32, 1],
  C: ['Canine', 'The pointed tooth that grips and tears. It usually has the longest root.', .53, .98, .46, 1],
  P: ['Premolar', 'Two small peaks that crush food before it moves back.', .50, .76, .58, 2],
  M: ['Molar', 'The broad grinding tooth that takes most of the chewing force.', .74, .68, .74, 2.6]
};
const ORDER = ['I1', 'I2', 'C', 'P', 'P', 'M', 'M', 'M'];

function crownGeo(kind) {
  const [, , w, h, d] = KINDS[kind];
  const g = new THREE.SphereGeometry(1, 48, 40), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const sq = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
    x = sq(x, .55); y = sq(y, .6); z = sq(z, .6);
    const up = (y + 1) / 2;
    x *= .76 + .24 * Math.sin(Math.min(up * 1.35, 1) * Math.PI / 2);
    z *= (kind[0] === 'I') ? 1.12 - .8 * up * up : .9 + .1 * up;
    if (y > .35) {
      const t = (y - .35) / .65;
      if (kind === 'C') y += t * .34 * Math.max(0, 1 - Math.abs(x) * 1.5);
      if (kind === 'P') y += t * (.2 * Math.cos(z * Math.PI) * -1) * (1 - x * x);
      if (kind === 'M') y += t * .13 * -Math.cos(x * Math.PI * 1.15) * Math.cos(z * Math.PI * 1.15) - t * .05;
    }
    p.setXYZ(i, x * w / 2, y * h / 2, z * d / 2);
  }
  g.computeVertexNormals(); return g;
}

const archPoint = a => V(Math.sin(a) * 2.45, 0, Math.cos(a) * 2.7 - .7);
function placeOnArch(dist) { // walk the curve by arc length from the front
  let a = 0, s = 0; const step = .002, dir = Math.sign(dist);
  while (s < Math.abs(dist)) { const n = a + step * dir; s += archPoint(n).distanceTo(archPoint(a)); a = n; }
  const q = archPoint(a), t = archPoint(a + .01).sub(archPoint(a - .01));
  return { q, turn: Math.atan2(-t.z, t.x), a };
}

function teeth(root) {
  const canvas = root.querySelector('canvas');
  const { scene, camera, state, loop } = mount(canvas, 34);
  scene.environmentIntensity = .55;
  const key = new THREE.DirectionalLight('#fff2dd', 1.5); key.position.set(3, 5, 6); scene.add(key);
  const mouth = new THREE.Group(); scene.add(mouth);
  camera.position.set(0, 1.1, 9.6);
  const orbit = new OrbitControls(camera, canvas);
  Object.assign(orbit, { enableZoom: false, enablePan: false, enableDamping: true, minPolarAngle: .35, maxPolarAngle: 2.75 });
  canvas.style.touchAction = 'pan-y';

  const enamel = () => new THREE.MeshPhysicalMaterial({ color: '#f3eee2', roughness: .24, clearcoat: .7, clearcoatRoughness: .25 });
  const gumMat = new THREE.MeshPhysicalMaterial({ color: '#c97f7c', roughness: .42, clearcoat: .4, transparent: true });
  const rootMat = mat('#e6d3ac', { transparent: true });
  const metal = mat('#c3c7c4', { metalness: 1, roughness: .25 });
  const all = [], gums = [], roots = [], arches = {};

  for (const jaw of ['upper', 'lower']) {
    const up = jaw === 'upper', g = new THREE.Group(); g.position.y = up ? .74 : -.74; mouth.add(g); arches[jaw] = g;
    for (const side of [-1, 1]) {
      let s = .015;
      ORDER.forEach((kind, n) => {
        const [, , w, h] = KINDS[kind], size = up ? 1 : .93;
        const at = placeOnArch(side * (s + w * size / 2)); s += w * size + .012;
        const t = new THREE.Group(); t.position.copy(at.q); t.rotation.y = at.turn; g.add(t);
        const flip = new THREE.Group(); flip.scale.set(size, up ? -size : size, size); t.add(flip);
        const crown = mesh(flip, crownGeo(kind), enamel());
        const quadrant = up ? (side < 0 ? 1 : 2) : (side > 0 ? 3 : 4);
        crown.userData = { kind, no: `${quadrant}${n + 1}`, jaw, tooth: t, flip, h };
        all.push(crown);
        const n2 = kind === 'M' ? 2 : 1;
        for (let k = 0; k < n2; k++) roots.push(mesh(flip, new THREE.ConeGeometry(w * (n2 > 1 ? .2 : .27), 1.15, 20), rootMat,
          [n2 > 1 ? (k ? .17 : -.17) : 0, -h / 2 - .46, 0], [Math.PI, 0, 0]));
      });
    }
    const pts = []; for (let a = -2.05; a <= 2.05; a += .1) pts.push(archPoint(a * .99));
    const gum = mesh(g, tube(pts, .33), gumMat, [0, up ? .56 : -.52, 0]); gum.scale.y = 1.15; gums.push(gum);
    for (const a of [pts[0], pts[pts.length - 1]]) gums.push(mesh(g, new THREE.SphereGeometry(.33, 20, 16), gumMat, [a.x, up ? .64 : -.6, a.z]));
  }

  const find = no => all.find(c => c.userData.no === no);
  let extra = [], picked = null, mode = 'anatomy';
  const add = (parent, geo, material, pos, rot) => { const m = mesh(parent, geo, material, pos, rot); extra.push(m); return m; };
  const title = root.querySelector('.info h3'), text = root.querySelector('.info p');
  const say = (a, b) => { title.textContent = a; text.textContent = b; };

  function reset() {
    extra.forEach(m => m.removeFromParent()); extra = []; picked = null;
    all.forEach(c => { c.visible = true; c.position.set(0, 0, 0); c.material.color.set('#f3eee2'); c.material.emissive.set('#000'); c.material.opacity = 1; c.material.transparent = false; c.material.needsUpdate = true; });
    roots.forEach(m => m.visible = false); gumMat.opacity = 1; gumMat.depthWrite = true;
  }
  const showRoots = () => roots.forEach(m => m.visible = m.parent.parent.parent === arches.lower);
  const mark = c => c.material.emissive.set('#8a6a35');
  const modes = {
    anatomy() { say('Tap any tooth', 'Drag to turn the model. Adults usually have 32 teeth: incisors cut, canines grip, molars grind.'); },
    implant() {
      const c = find('46'), f = c.userData.flip; showRoots(); gumMat.opacity = .38; gumMat.depthWrite = false;
      roots.filter(m => m.parent === f).forEach(m => m.visible = false);
      add(f, cyl(.17, .11, .95), metal, [0, -.88, 0]);
      for (let i = 0; i < 7; i++) add(f, new THREE.TorusGeometry(.17 - i * .008, .028, 8, 28), metal, [0, -.5 - i * .12, 0], [Math.PI / 2, 0, 0]);
      add(f, cyl(.09, .13, .24), metal, [0, -.28, 0]);
      c.position.y = .34; mark(c);
      say('Dental implant', 'A titanium post sits in the jaw where the root was. A crown is fitted on top, so the neighbouring teeth are left alone.');
    },
    rootcanal() {
      const c = find('36'), f = c.userData.flip; showRoots(); gumMat.opacity = .22; gumMat.depthWrite = false;
      Object.assign(c.material, { transparent: true, opacity: .42, needsUpdate: true });
      roots.filter(m => m.parent === f).forEach(m => m.visible = false);
      const pulp = mat('#c4433c', { emissive: '#7d1d19' });
      add(f, new THREE.SphereGeometry(.17, 24, 16), pulp, [0, -.02, 0]);
      for (const x of [-.15, .15]) add(f, tube([V(x * .3, -.05, 0), V(x, -.5, 0), V(x * 1.35, -1.25, 0)], .04), pulp);
      say('Root canal treatment', 'The red part is the pulp. When it is infected it is removed, the canals are cleaned and sealed, and the tooth stays.');
    },
    braces() {
      for (const jaw of ['upper', 'lower']) {
        const line = [];
        all.filter(c => c.userData.jaw === jaw && +c.userData.no[1] < 7).forEach(c => {
          const t = c.userData.tooth, out = V(0, 0, KINDS[c.userData.kind][4] / 2 + .025).applyEuler(t.rotation);
          const at = t.position.clone().add(out);
          add(arches[jaw], box(.17, .17, .07, .025), metal, at.toArray(), [0, t.rotation.y, 0]);
          line.push({ at: at.add(out.setLength(.045)), x: t.position.x });
        });
        add(arches[jaw], tube(line.sort((a, b) => a.x - b.x).map(o => o.at), .022), metal);
      }
      say('Braces', 'Small brackets on each tooth, joined by a wire that guides the teeth into place over time.');
    },
    aligners() {
      const clear = new THREE.MeshPhysicalMaterial({ color: '#bfe3ef', transparent: true, opacity: .34, roughness: .05, clearcoat: 1, depthWrite: false });
      all.forEach(c => add(c.userData.flip, c.geometry, clear, [0, .02, 0]).scale.setScalar(1.13));
      say('Clear aligners', 'A thin, removable tray worn over the teeth. A series of trays moves them step by step.');
    },
    crown() {
      const c = find('11'); c.position.y = .42; mark(c);
      add(c.userData.flip, cyl(.15, .22, .55), mat('#e3cf9f'), [0, -.14, 0]);
      say('Crown', 'The weak tooth is shaped and a made-to-match cap is fitted over it.');
    },
    whitening() {
      all.forEach(c => c.material.color.set(c.position.x === 0 && c.userData.no[0] % 4 < 2 ? '#d9bd78' : '#fbfaf6'));
      say('Whitening', 'Illustration only. One side of the mouth shows a stained shade and the other a lighter one. Real results differ from person to person.');
    }
  };
  const chips = [...root.querySelectorAll('[data-mode]')];
  const set = m => { mode = m; reset(); modes[m](); chips.forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
    camera.position.set(['implant', 'rootcanal'].includes(m) ? (m === 'implant' ? -5.5 : 5.5) : 0, 1.1, ['implant', 'rootcanal'].includes(m) ? 7.4 : 9.6); orbit.update(); };
  chips.forEach(b => b.addEventListener('click', () => set(b.dataset.mode)));

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const b = canvas.getBoundingClientRect();
    ptr.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(all)[0]; if (!hit) return;
    if (mode !== 'anatomy') set('anatomy');
    if (picked) picked.material.emissive.set('#000');
    picked = hit.object; mark(picked);
    const [name, what] = KINDS[picked.userData.kind];
    say(`${name} (${picked.userData.no})`, `${picked.userData.jaw === 'upper' ? 'Upper' : 'Lower'} jaw. ${what}`);
  });

  set('anatomy');
  loop(t => { orbit.update(); if (!calm) mouth.rotation.y = Math.sin(t * .4) * .12;
    camera.zoom = state.portrait ? 1.08 : 1; camera.updateProjectionMatrix(); });
  window.__teeth = set; // for checking
}

for (const [sel, fn] of [['.tour', clinic], ['.explorer', teeth]]) {
  const el = document.querySelector(sel);
  if (el) try { fn(el); } catch (e) { console.error(e); el.classList.add('nogl'); }
}
