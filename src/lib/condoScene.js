import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, Fog, Group, HemisphereLight,
  InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, Quaternion,
  Raycaster, RepeatWrapping, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { calm, gsap } from "./motion.js";

const TALL = 7.6; // the taller of the two buildings is always this high, so both share one scale
const RENT_X = -2.5;
const COST_X = 1.3;
const YOU = new Vector3(4.6, 0, 2.6);
const WIDE = 2.3;
const MOST_COINS = 60;

function windows(lit) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const draw = canvas.getContext("2d");
  draw.fillStyle = lit ? "#000" : "#fff";
  draw.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 2; row++) for (let column = 0; column < 2; column++) {
    draw.fillStyle = lit ? (row === column ? "#fff" : "#777") : "#5d6b75";
    draw.fillRect(column * 64 + 13, row * 64 + 14, 38, 36);
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

// A stretch of building whose height stands for an amount of money.
function makeBlock(color, id) {
  const map = windows(false);
  const emissiveMap = windows(true);
  const side = new MeshStandardMaterial({ color, map, emissiveMap, emissive: new Color("#ffcf7a"), emissiveIntensity: 0.1, roughness: 0.65 });
  const cap = new MeshStandardMaterial({ color: new Color(color).multiplyScalar(0.8), roughness: 0.9 });
  const mesh = new Mesh(new BoxGeometry(WIDE, 1, WIDE).translate(0, 0.5, 0), [side, side, cap, cap, side, side]);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData = { id, side, height: 0, target: 0, lit: 0, glow: 0 };
  return mesh;
}

export function createScene(host, { onPick, label }) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  host.prepend(canvas);

  const scene = new Scene();
  scene.fog = new Fog("#06222e", 20, 42);
  const camera = new PerspectiveCamera(34, 1, 0.1, 100);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: true, minPolarAngle: 0.75, maxPolarAngle: 1.5 });
  canvas.style.touchAction = "pan-y"; // a finger can still scroll the page

  scene.add(new HemisphereLight("#bfe4f2", "#17384a", 1.7));
  const sun = new DirectionalLight("#fff0dc", 2.6);
  sun.position.set(6, 13, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 11, bottom: -5 });
  scene.add(sun);

  const add = (geometry, color, x, y, z, more = {}) => {
    const mesh = new Mesh(geometry, new MeshStandardMaterial({ color, roughness: 1, ...more }));
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  add(new CylinderGeometry(7.6, 7.9, 0.4, 72), "#124052", 0, -0.2, 0);
  add(new CircleGeometry(7.2, 72).rotateX(-Math.PI / 2), "#174c60", 0, 0.01, 0);
  add(new BoxGeometry(12.6, 0.02, 1), "#0b2c3a", 0, 0.03, 3.4);
  for (let x = -5.4; x < 6; x += 1.35) add(new BoxGeometry(0.6, 0.02, 0.06), "#8fc3d4", x, 0.05, 3.4);
  // Neighbours and trees for a sense of place. They carry no data.
  for (const [x, z, h] of [[-5.4, -2.4, 1.6], [-3.6, -4.8, 2.4], [-0.8, -5.4, 1.3], [2.2, -5.1, 2], [5, -3.4, 1.4]]) add(new BoxGeometry(1.5, h, 1.5), "#1d566b", x, h / 2, z).castShadow = true;
  for (const [x, z] of [[-5.8, 1.6], [-4.7, 2.3], [-0.6, 2.2], [3.3, 2.1], [6.1, 0.4], [-0.6, -2.2], [5.7, -1.3]]) {
    add(new CylinderGeometry(0.05, 0.07, 0.4), "#4b3a30", x, 0.2, z);
    add(new ConeGeometry(0.34, 0.95, 9), "#3c8f7b", x, 0.8, z).castShadow = true;
  }

  const rent = makeBlock("#e9f3f6", "rent");
  rent.position.x = RENT_X;
  scene.add(rent);
  const costs = new Map();
  const pickable = [rent];
  const shortfall = new Mesh(new BoxGeometry(WIDE + 0.16, 1, WIDE + 0.16).translate(0, 0.5, 0), new MeshBasicMaterial({ color: "#ff2e7e", transparent: true, opacity: 0, depthWrite: false }));
  shortfall.position.x = COST_X;
  shortfall.userData = { height: 0, target: 0, base: 0 };
  scene.add(shortfall);
  const you = new Group();
  you.position.copy(YOU);
  const pad = new Mesh(new CylinderGeometry(0.75, 0.75, 0.12, 40), new MeshStandardMaterial({ color: "#ff2e7e", roughness: 0.6 }));
  pad.position.y = 0.07;
  pad.receiveShadow = true;
  you.add(pad);
  scene.add(you);

  const coins = new InstancedMesh(new CylinderGeometry(0.2, 0.2, 0.07, 20).rotateX(Math.PI / 2), new MeshStandardMaterial({ roughness: 0.35, metalness: 0.25 }), MOST_COINS);
  coins.castShadow = true;
  coins.count = 0;
  coins.frustumCulled = false;
  scene.add(coins);

  let state = { rent: 0, costs: [], total: 0, showGap: false, active: [] };
  let paid = 0; // dollars paid so far in the month being played
  let play = null;
  let hovered = null;
  const scale = () => TALL / Math.max(1, state.rent, state.total);

  function update(next) {
    state = next;
    stop();
    for (const { id, color } of next.costs) {
      if (costs.has(id)) continue;
      const block = makeBlock(color, id);
      block.position.x = COST_X;
      costs.set(id, block);
      pickable.push(block);
      scene.add(block);
    }
    rent.userData.target = next.rent * scale();
    for (const [id, block] of costs) block.userData.target = (next.costs.find((c) => c.id === id && c.shown)?.value ?? 0) * scale();
    shortfall.userData.target = next.showGap ? Math.max(0, next.total - next.rent) * scale() : 0;
    shortfall.userData.base = next.rent * scale();
    paid = next.showGap && next.total <= next.rent ? next.total : 0;
  }

  // One month: rent pays the floors from the bottom up, then you cover what is left.
  function run(tell) {
    stop();
    const { total } = state;
    const fromRent = Math.min(state.rent, total);
    const spare = Math.max(0, state.rent - total);
    const all = Math.max(state.rent, total);
    const worth = [50, 100, 250, 500, 1000, 2500, 5000].find((n) => all / n <= MOST_COINS - 4) ?? 10000;
    const list = [];
    for (const [amount, kind] of [[fromRent, "rent"], [total - fromRent, "you"], [spare, "spare"]]) {
      for (let left = amount; left > 0.5; left -= worth) list.push({ kind, value: Math.min(worth, left) });
    }
    list.forEach((coin, i) => coins.setColorAt(i, new Color(coin.kind === "you" ? "#ff2e7e" : "#ffc861")));
    if (coins.instanceColor) coins.instanceColor.needsUpdate = true;
    const report = (rentPaid, youPaid, kept, done) => tell({ worth, rentLeft: state.rent - rentPaid - kept, youPaid, kept, done });
    paid = 0;
    if (calm()) {
      paid = total;
      return report(fromRent, total - fromRent, spare, true);
    }
    coins.count = list.length;
    play = { list, time: 0, report, landed: 0, gap: Math.min(0.13, 5 / list.length) };
  }
  function stop() {
    play = null;
    coins.count = 0;
  }

  const FLIGHT = 0.95;
  const matrix = new Matrix4();
  const spin = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const at = new Vector3();
  const one = new Vector3(1, 1, 1);
  const none = new Vector3(0, 0, 0);
  function playCoins(step) {
    play.time += step;
    let before = 0;
    const sums = { rent: 0, you: 0, spare: 0 };
    play.list.forEach((coin, i) => {
      const t = (play.time - i * play.gap) / FLIGHT;
      const height = (before + coin.value / 2) * scale();
      if (coin.kind !== "spare") before += coin.value;
      if (t >= 1) sums[coin.kind] += coin.value;
      if (t <= 0 || t >= 1) matrix.compose(at, spin, none);
      else {
        const from = coin.kind === "you" ? [YOU.x, 0.4, YOU.z] : [RENT_X, rent.userData.height + 0.3, 0];
        const to = coin.kind === "spare" ? [YOU.x, 0.3, YOU.z] : [COST_X, height, WIDE / 2 + 0.1];
        const ease = t * t * (3 - 2 * t);
        at.set(MathUtils.lerp(from[0], to[0], ease), MathUtils.lerp(from[1], to[1], ease) + Math.sin(t * Math.PI) * 1.5, MathUtils.lerp(from[2], to[2], ease) + Math.sin(t * Math.PI) * 1.4);
        spin.setFromAxisAngle(up, t * 9 + i);
        matrix.compose(at, spin, one);
      }
      coins.setMatrixAt(i, matrix);
    });
    coins.instanceMatrix.needsUpdate = true;
    paid = sums.rent + sums.you;
    const landed = sums.rent + sums.you + sums.spare;
    const done = play.time > play.list.length * play.gap + FLIGHT;
    if (landed !== play.landed || done) {
      play.landed = landed;
      play.report(sums.rent, sums.you, sums.spare, done);
    }
    if (done) stop();
  }

  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const hit = (e) => {
    const box = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(pickable)[0]?.object.userData.id ?? null;
  };
  let pressed = null;
  const down = (e) => { pressed = [e.clientX, e.clientY]; };
  const move = (e) => { if (!e.buttons) { hovered = hit(e); canvas.style.cursor = hovered ? "pointer" : "grab"; } };
  const release = (e) => {
    if (pressed && Math.hypot(e.clientX - pressed[0], e.clientY - pressed[1]) < 6) onPick(hit(e));
    pressed = null;
  };
  const leave = () => { hovered = null; };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointerleave", leave);

  let size = { w: 1, h: 1 };
  const resize = () => {
    size = { w: host.clientWidth, h: host.clientHeight };
    renderer.setSize(size.w, size.h);
    camera.aspect = size.w / size.h;
    camera.updateProjectionMatrix();
    controls.target.x = camera.aspect < 1 ? 1.5 : 0.7; // leaves room for labels on a phone
  };
  const watchSize = new ResizeObserver(resize);
  watchSize.observe(host);
  resize();

  // Orbit angle, height and distance for a step. A tall, narrow screen stands further back.
  let angle = { turn: -0.35, high: 6.4, far: 19 };
  function look(turn, high, far) {
    const next = { turn, high, far: far * Math.max(1, 1.12 / camera.aspect) };
    const from = { turn: controls.getAzimuthalAngle(), high: camera.position.y, far: Math.hypot(camera.position.x - controls.target.x, camera.position.z - controls.target.z) };
    const place = () => camera.position.set(controls.target.x + Math.sin(angle.turn) * angle.far, angle.high, controls.target.z + Math.cos(angle.turn) * angle.far);
    gsap.killTweensOf(angle);
    if (calm()) { angle = next; return place(); }
    angle = from;
    gsap.to(angle, { ...next, duration: 1.5, ease: "power3.inOut", onUpdate: place });
  }
  controls.target.set(0.7, 3.3, 0);
  camera.position.set(-6, 9, 22);
  controls.addEventListener("start", () => gsap.killTweensOf(angle));

  const spot = new Vector3();
  function putLabels() {
    const placed = [];
    const put = (id, x, y, z, visible) => {
      const element = label(id);
      if (!element) return;
      spot.set(x, y, z).project(camera);
      placed.push({ element, id, visible, x: ((spot.x + 1) / 2) * size.w, y: ((1 - spot.y) / 2) * size.h });
    };
    // Cost labels hang off whichever corner is furthest right on screen.
    const turn = controls.getAzimuthalAngle();
    const reach = WIDE * 0.72;
    let base = 0;
    for (const { id } of state.costs) {
      const { height } = costs.get(id).userData;
      put(id, COST_X + Math.cos(turn) * reach, base + height / 2, -Math.sin(turn) * reach, height > 0.02);
      base += height;
    }
    const stacked = placed.filter((p) => p.visible);
    for (let i = 1; i < stacked.length; i++) stacked[i].y = Math.min(stacked[i].y, stacked[i - 1].y - 27);
    put("rent", RENT_X, rent.userData.height + 0.45, 0, rent.userData.height > 0.02);
    put("you", YOU.x, 0.1, YOU.z + 1, true);
    for (const p of placed) {
      // Keep cost labels inside the frame on narrow screens.
      if (p.id !== "rent" && p.id !== "you") p.x = Math.min(p.x, size.w - p.element.offsetWidth - 8);
      p.element.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
      p.element.style.visibility = p.visible ? "visible" : "hidden";
    }
  }

  let last = performance.now();
  function frame(now) {
    const step = Math.min(0.05, (now - last) / 1000);
    last = now;
    const quick = calm() ? 1000 : 5;
    const settle = (block) => {
      const d = block.userData;
      d.height = MathUtils.damp(d.height, d.target, quick, step);
      block.visible = d.height > 0.02;
      block.scale.y = Math.max(0.001, d.height);
    };
    if (play) playCoins(step);
    settle(rent);
    let base = 0;
    let dollars = 0;
    for (const { id, value } of state.costs) {
      const block = costs.get(id);
      settle(block);
      block.position.y = base;
      base += block.userData.height + 0.0001;
      block.userData.lit = value > 0 ? MathUtils.clamp((paid - dollars) / value, 0, 1) : 0;
      dollars += value;
    }
    for (const block of pickable) {
      const d = block.userData;
      const wanted = state.active.includes(d.id) || hovered === d.id ? 1 : 0;
      d.glow = MathUtils.damp(d.glow, wanted, 9, step);
      d.side.emissiveIntensity = 0.1 + d.glow * 0.35 + d.lit * 1.3;
      d.side.color.copy(d.color ??= d.side.color.clone()).multiplyScalar(state.active.length && !wanted ? 0.72 : 1 + d.glow * 0.12);
      const rows = Math.max(1, Math.round(d.height / 0.62));
      for (const texture of [d.side.map, d.side.emissiveMap]) texture.repeat.set(3, rows);
    }
    settle(shortfall);
    shortfall.position.y = MathUtils.damp(shortfall.position.y, shortfall.userData.base, quick, step);
    shortfall.material.opacity = 0.42 + Math.sin(now / 420) * 0.07 * (calm() ? 0 : 1);
    controls.update();
    renderer.render(scene, camera);
    putLabels();
  }
  // Only draw while the lesson is on screen.
  const watchView = new IntersectionObserver(([entry]) => {
    last = performance.now();
    renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
  });
  watchView.observe(host);

  return {
    update, run, look,
    destroy() {
      gsap.killTweensOf(angle);
      watchSize.disconnect();
      watchView.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material].flat()) { m?.map?.dispose(); m?.emissiveMap?.dispose(); m?.dispose(); }
      });
      renderer.dispose();
      canvas.remove();
    },
  };
}
