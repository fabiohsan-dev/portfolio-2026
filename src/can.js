// The Pieroni label as a real object: a flat sheet that curls into a can.
import { WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, TextureLoader, SRGBColorSpace, PlaneGeometry, MeshPhysicalMaterial, MeshStandardMaterial, Mesh, Group, LatheGeometry, Vector2, TorusGeometry, CylinderGeometry, DirectionalLight, NeutralToneMapping, FrontSide, BackSide } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// The artwork is 2:1, so a full turn gives the real proportions of a 350 ml can.
const W = 2, R = W / (2 * Math.PI), FRONT = 0.4975, SEG = 200;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = t => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

export async function mountCan(canvas, { scrub = false, still = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 0.1, 20);
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.62;
  const key = new DirectionalLight(0xfff1d8, 2.1); key.position.set(-2.2, 1.8, 3); scene.add(key);
  const rim = new DirectionalLight(0xeda22e, 3.2); rim.position.set(3, 0.6, -1.6); scene.add(rim);

  const map = await new TextureLoader().loadAsync(canvas.dataset.label);
  map.colorSpace = SRGBColorSpace; map.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const geo = new PlaneGeometry(W, 1, SEG, 1), pos = geo.attributes.position, nor = geo.attributes.normal;
  const paper = new MeshPhysicalMaterial({ map, roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.3, side: FrontSide });
  const back = new MeshStandardMaterial({ color: 0xe9dcb4, roughness: 0.85, side: BackSide });
  const sheet = new Group(); sheet.add(new Mesh(geo, paper), new Mesh(geo, back));

  const metal = new MeshStandardMaterial({ color: 0xd9dadb, metalness: 1, roughness: 0.17, envMap: scene.environment, envMapIntensity: 1.9 });
  const lathe = p => new LatheGeometry(p.map(([x, y]) => new Vector2(x * R, y)), 96);
  const top = new Group(), bottom = new Group();
  top.add(new Mesh(lathe([[1, .499], [1, .508], [.985, .522], [.83, .592], [.815, .602], [.815, .612], [.85, .618], [.86, .626], [.845, .634], [.81, .632], [.79, .618], [.775, .596], [.74, .592], [.7, .6], [0.0001, .6]].reverse()), metal));
  const tab = new Mesh(new TorusGeometry(.2 * R, .055 * R, 10, 32), metal); tab.rotation.x = -Math.PI / 2; tab.scale.set(.8, 1.15, .8); tab.position.set(0, .607, .12 * R);
  const rivet = new Mesh(new CylinderGeometry(.08 * R, .08 * R, .012, 20), metal); rivet.position.set(0, .606, -.1 * R); top.add(tab, rivet);
  bottom.add(new Mesh(lathe([[0.0001, -.53], [.7, -.55], [.76, -.566], [.8, -.57], [.84, -.562], [.97, -.52], [1, -.508], [1, -.499]]), metal));

  const can = new Group(); can.add(sheet, top, bottom);
  const lean = new Group(); lean.add(can); scene.add(lean);

  function curl(c) {
    const k = c / R;
    for (let i = 0; i < pos.count; i++) {
      const s = ((i % (SEG + 1)) / SEG - FRONT) * W, a = s * k;
      const x = c < 1e-3 ? s : Math.sin(a) / k, z = c < 1e-3 ? 0 : (Math.cos(a) - 1) / k;
      pos.setX(i, x); pos.setZ(i, z + R * c); nor.setXYZ(i, Math.sin(a), 0, Math.cos(a));
    }
    pos.needsUpdate = nor.needsUpdate = true;
    geo.computeBoundingSphere();
  }

  let progress = still ? 1 : 0, spin = 0, vel = 0, idle = 0, drag = null, seen = true, last = 0, drawn = -1;
  function pose(p) {
    const c = smooth(clamp(p / 0.78)), close = smooth(clamp((p - 0.66) / 0.34));
    if (Math.abs(c - drawn) > 1e-4) { curl(c); drawn = c; }
    sheet.position.x = (FRONT - 0.5) * W * (1 - c);
    aim(c);
    // Flat paper faces the key light head on: dim it there so the artwork keeps its own colors
    key.intensity = mix(1.15, 2.1, c); scene.environmentIntensity = mix(0.42, 0.62, c); paper.clearcoat = 0.35 * c;
    top.visible = bottom.visible = close > 0.001;
    top.position.y = 0.55 * (1 - close); bottom.position.y = -0.55 * (1 - close);
    top.scale.setScalar(mix(0.6, 1, close)); bottom.scale.copy(top.scale);
    lean.rotation.set(mix(-0.12, 0.13, c), mix(-0.2, 0, c), mix(0.035, -0.1, c));
    can.rotation.y = (spin + Math.sin(idle * 0.7) * 0.3) * close + Math.sin(c * Math.PI) * -0.35;
  }
  // Frame the whole flat label first, then move in as it closes into a can
  function aim(c) {
    const view = mix(Math.max(1.3, 2.16 / camera.aspect), Math.max(scrub ? 1.68 : 1.5, 0.95 / camera.aspect), c);
    camera.position.z = view / 2 / Math.tan(camera.fov * Math.PI / 360);
  }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (still) draw();
  }
  function draw() { pose(progress); renderer.render(scene, camera); }
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    if (drag === null) { spin += vel * dt; vel *= Math.exp(-2.2 * dt); if (!scrub && progress === 1) idle += dt; }
    draw();
  }
  new ResizeObserver(size).observe(canvas); size();
  const loop = () => renderer.setAnimationLoop(seen && !still && !document.hidden ? frame : null);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; loop(); }).observe(canvas);
  document.addEventListener("visibilitychange", loop);

  canvas.addEventListener("pointerdown", e => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => { if (drag === null) return; const d = (e.clientX - drag) * 0.011; drag = e.clientX; spin += d; vel = d * 40; if (still) draw(); });
  for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, () => { drag = null; });
  canvas.addEventListener("keydown", e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); if (still) { spin += d * .4; draw(); } else vel += d * 2.4; } });
  draw(); canvas.classList.add("ready");
  return { set progress(v) { progress = v; }, get progress() { return progress; }, set spin(v) { spin = v; }, push(v) { vel += v; }, face() { vel = 0; spin = Math.atan2(Math.sin(spin), Math.cos(spin)); }, draw };
}
