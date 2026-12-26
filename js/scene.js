// Dua adegan Three.js: tuts logo di hero, dan proyektor hologram untuk tiap game.
(() => {
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp;

function makeView(canvas, tone) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = tone;
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new THREE.RoomEnvironment(), .04).texture;
  return { renderer, scene, camera: new THREE.PerspectiveCamera(30, 1, .1, 60) };
}

// Render hanya saat kanvas terlihat.
function run(canvas, view, layout, tick) {
  let seen = false, last = 0;
  const frame = now => {
    if (!seen) return;
    const dt = Math.min((now - last) / 1000, .05); last = now;
    tick(dt, now / 1000);
    view.renderer.render(view.scene, view.camera);
    requestAnimationFrame(frame);
  };
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    view.renderer.setSize(w, h, false);
    view.camera.aspect = w / h;
    layout(w, h, w / h < .95);
    view.camera.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(canvas); size();
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !seen) { seen = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!e.isIntersecting) seen = false;
  }).observe(canvas);
}

/* ---------- HERO: dua tuts ---------- */
function hero() {
  const canvas = document.getElementById('keys');
  const view = makeView(canvas, THREE.NoToneMapping), { scene, camera, renderer } = view;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  scene.environmentIntensity = .42;
  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.set(-3, 5, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 14; sun.shadow.blurSamples = 24; sun.shadow.bias = -.0006;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
  scene.add(sun);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ opacity: .34, color: 0x5a3c00 }));
  wall.position.z = -2; wall.receiveShadow = true; scene.add(wall);

  const black = new THREE.MeshPhysicalMaterial({ color: 0x060605, roughness: .38, clearcoat: .6, clearcoatRoughness: .22 });
  const yellow = new THREE.MeshPhysicalMaterial({ color: 0xfdb003, roughness: .5, clearcoat: .25, clearcoatRoughness: .3 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x2b2a27, roughness: .5, metalness: .4 });
  const add = (p, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m;
  };
  const plate = (w, r) => {
    const s = new THREE.Shape(), a = w / 2;
    s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a);
    s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a);
    return s;
  };
  const extrude = (s, depth, bevel) => THREE.toCreasedNormals(new THREE.ExtrudeGeometry(s, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 20 }), .7);
  const body = extrude(plate(2.5, .55), 1.15, .14);
  for (let p = body.attributes.position, i = 0; i < p.count; i++) { // melebar ke bawah seperti keycap
    const k = 1.24 - .24 * clamp((p.getZ(i) + .14) / 1.43, 0, 1);
    p.setXY(i, p.getX(i) * k, p.getY(i) * k);
  }
  const face = extrude(plate(2.02, .42), .1, .07);
  const stroke = (p, x1, y1, x2, y2, r = .1) => {
    const d = Math.hypot(x2 - x1, y2 - y1), m = add(p, new THREE.CapsuleGeometry(r, d, 6, 16), black, (x1 + x2) / 2, (y1 + y2) / 2);
    m.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2; m.scale.z = .5; return m;
  };
  const rig = new THREE.Group(); scene.add(rig);
  const keys = [0, 1].map(n => {
    const slot = new THREE.Group(), cap = new THREE.Group(), eyes = new THREE.Group(), mood = new THREE.Group();
    slot.position.set(n ? 1.56 : -1.52, n ? .3 : -.22, n ? .15 : 0);
    slot.rotation.set(-.5, 0, n ? -.16 : .03, 'ZXY');
    add(slot, extrude(plate(2.3, .2), .6, .06), steel, 0, 0, -1.15);
    add(slot, new THREE.BoxGeometry(.8, .8, .9), yellow, 0, 0, -.3);
    add(cap, body, black); add(cap, face, yellow, 0, 0, 1.23);
    mood.position.z = 1.42; eyes.position.set(0, .3, 0); mood.add(eyes); cap.add(mood); slot.add(cap); rig.add(slot);
    if (!n) {
      stroke(eyes, -.24, -.14, -.24, .14); stroke(eyes, .26, -.14, .26, .14);
      const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(.18, -.44, 0), new THREE.Vector3(.52, -.42, 0), new THREE.Vector3(.76, -.2, 0));
      const t = add(mood, new THREE.TubeGeometry(c, 20, .095, 12), black); t.scale.z = .5;
      [c.v0, c.v2].forEach(v => { add(mood, new THREE.SphereGeometry(.095, 16, 12), black, v.x, v.y).scale.z = .5; });
    } else {
      stroke(eyes, -.5, .3, -.18, .08); stroke(eyes, -.5, -.12, -.18, .08);
      const m = new THREE.Shape(); m.moveTo(-.22, .02); m.lineTo(.7, .02); m.bezierCurveTo(.7, -.78, -.22, -.78, -.22, .02);
      add(mood, extrude(m, .02, .035), black);
      const g = new THREE.Shape(); g.moveTo(0, -.3); g.quadraticCurveTo(.24, -.14, .48, -.3); g.quadraticCurveTo(.24, -.6, 0, -.3);
      add(mood, extrude(g, .02, .015), yellow, 0, 0, .05);
    }
    return { slot, cap, eyes, down: false, z: 0, v: 0, blink: 1 + n * 1.7 };
  });

  const tap = k => { k.down = true; setTimeout(() => k.down = false, 150); };
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), look = new THREE.Vector2();
  const hit = e => {
    const r = canvas.getBoundingClientRect();
    ptr.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(ptr, camera);
    return keys.find(k => ray.intersectObject(k.cap, true).length);
  };
  canvas.addEventListener('pointerdown', e => { const k = hit(e); k && tap(k); });
  canvas.addEventListener('pointermove', e => { canvas.style.cursor = hit(e) ? 'pointer' : ''; });
  addEventListener('pointermove', e => look.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1));
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const i = 'dr'.indexOf(e.key.toLowerCase()); if (e.key.length === 1 && i >= 0) tap(keys[i]);
  });

  run(canvas, view, (w, h, tall) => {
    camera.position.set(0, 0, tall ? clamp(12.8 / (w / h), 15, 34) : clamp(28 / (w / h), 14.5, 20));
    camera.setViewOffset(w, h, tall ? 0 : -w * .215, tall ? h * .2 : h * -.01, w, h);
  }, (dt, t) => {
    const s = calm ? 0 : 1;
    rig.rotation.y = damp(rig.rotation.y, look.x * .28 * s, 4, dt);
    rig.rotation.x = damp(rig.rotation.x, look.y * .18 * s, 4, dt);
    keys.forEach((k, n) => {
      const goal = k.down ? -.62 : 0;
      k.v += ((goal - k.z) * 420 - k.v * 20) * dt; k.z += k.v * dt;
      k.cap.position.z = k.z;
      k.slot.position.y = (n ? .3 : -.22) + Math.sin(t * 1.1 + n * 1.9) * .07 * s;
      k.blink -= dt; if (k.blink < -.13) k.blink = 2 + Math.random() * 3.5;
      k.eyes.scale.y = k.down || (s && k.blink < 0) ? .16 : 1;
    });
  });
}

/* ---------- PANGGUNG: proyektor hologram ---------- */
function lab() {
  const canvas = document.getElementById('holo');
  const view = makeView(canvas, THREE.ACESFilmicToneMapping), { scene, camera, renderer } = view;
  renderer.localClippingEnabled = true; renderer.setClearColor(0x080807, 1);
  scene.environmentIntensity = .55;
  const U = { t: { value: 0 }, cut: { value: 0 }, boot: { value: 0 }, col: { value: new THREE.Color('#3dff9e') } };
  const LOW = .55, HIGH = 3.5;
  const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), LOW); // bagian di bawah garis = wujud asli

  const holoMat = map => new THREE.ShaderMaterial({
    uniforms: { ...U, map: { value: map }, has: { value: map ? 1 : 0 } }, blending: THREE.AdditiveBlending, transparent: true,
    vertexShader: `uniform float t; varying vec3 n, v, w; varying vec2 u;
      void main(){ u=uv; vec4 p=modelMatrix*vec4(position,1.);
        float g=step(.985,fract(sin(floor(p.y*7.)+floor(t*9.)*13.7)*43758.5)); p.x+=g*.09;
        w=p.xyz; vec4 q=viewMatrix*p; v=-normalize(q.xyz); n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*q; }`,
    fragmentShader: `uniform float t,cut,boot,has; uniform vec3 col; uniform sampler2D map; varying vec3 n, v, w; varying vec2 u;
      void main(){ if(w.y<cut||w.y>boot) discard;
        float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.7), s=.62+.38*sin(w.y*120.-t*5.);
        float band=smoothstep(.12,0.,abs(fract(w.y*.35-t*.16)-.5)*2.86);
        float edge=smoothstep(.07,0.,w.y-cut)*step(${(LOW + .01).toFixed(2)},cut)+smoothstep(.09,0.,boot-w.y)*step(boot,${(HIGH - .02).toFixed(2)});
        float l=has>.5?dot(texture2D(map,u).rgb,vec3(.35,.5,.15)):.16+.2*max(0.,normalize(n).y);
        vec3 c=col*(.2+l*1.45+f*1.35+band*.35)*s*(.94+.06*sin(t*31.));
        gl_FragColor=vec4(c+(col+.4)*edge*1.6,1.); }`,
  });
  const plainHolo = holoMat(null);
  const depthOnly = holoMat(null); depthOnly.colorWrite = false; // digambar lebih dulu supaya bagian dalam model tidak tembus
  // Setiap mesh punya kembaran hologram yang ikut bergerak bersamanya.
  const reals = [];
  const twin = root => {
    const list = []; root.traverse(o => o.isMesh && list.push(o));
    list.forEach(o => {
      const m = o.material = o.material.clone(); m.clippingPlanes = [plane]; reals.push(m);
      if (m.transparent) return;
      const d = new THREE.Mesh(o.geometry, depthOnly); d.renderOrder = -1;
      o.add(d, new THREE.Mesh(o.geometry, m.map ? holoMat(m.map) : plainHolo));
    });
  };
  // Ubah ukuran supaya pas di atas proyektor dan berpusat di sumbu putar.
  const fit = (o, size, y) => {
    const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    const k = size / Math.max(s.x, s.y, s.z), g = new THREE.Group();
    o.position.sub(c); g.add(o); g.scale.setScalar(k); g.position.y = y;
    const out = new THREE.Group(); out.add(g); return out;
  };

  const spin = new THREE.Group(); scene.add(spin);
  const models = {}, mixers = [];

  // Kartu
  const kartu = new THREE.Group(), tex = n => { const t = new THREE.TextureLoader().load(MODELS[n]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const back = tex('ukiran-koral');
  ['nusantara_1', 'delta_0', 'kacapatri_0', 'topeng_1', 'orbit_0'].forEach((n, i) => {
    const s = new THREE.Shape(), a = .5, b = .75, r = .055;
    s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b);
    s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
    const g = new THREE.ShapeGeometry(s, 8), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) g.attributes.uv.setXY(j, p.getX(j) + .5, p.getY(j) / 1.5 + .5);
    const c = new THREE.Group(), q = i - 2;
    const f = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: tex(n), roughness: .45, clearcoat: .5, clearcoatRoughness: .3 }));
    const k = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: back, roughness: .45, clearcoat: .5 }));
    k.rotation.y = Math.PI; k.position.z = -.012; c.add(f, k);
    c.position.set(q * .5, -Math.abs(q) * .13, .09 * i - .18); c.rotation.z = -q * .2; kartu.add(c);
  });
  twin(kartu); models.kartu = fit(kartu, 2.75, 2.02);

  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, gltf = new THREE.GLTFLoader();
  gltf.parse(bytes(MODELS.motor), '', ({ scene: o }) => {
    const look = { Cat: [0xc8120e, .22, .25], Krom: [0xdddddd, .12, 1], Logam: [0x8a8d92, .35, 1], Emas: [0xd9a02c, .25, 1], Plastik: [0x15161a, .55, 0], Karet: [0x0c0c0d, .85, 0], Jok: [0x1b1716, .7, 0], KacaMobil: [0x111820, .06, .3], LampuDepan: [0xffffff, .2, 0, 1.4], LampuBelakang: [0xff1a10, .3, 0, .8], Sein: [0xff8a00, .3, 0, .4], Plat: [0xf4f4f0, .5, 0] };
    o.traverse(m => {
      const d = m.isMesh && look[m.material.name.split('.')[0]]; if (!d) return;
      m.material = new THREE.MeshPhysicalMaterial({ color: d[0], roughness: d[1], metalness: d[2], emissive: d[3] ? d[0] : 0, emissiveIntensity: d[3] || 0, clearcoat: d[0] === 0xc8120e ? 1 : 0 });
    });
    twin(o); models.motor = fit(o, 3.5, 1.86); show();
  }, console.error);
  gltf.parse(bytes(MODELS.abyssal), '', g => {
    g.scene.traverse(m => { if (m.isLight) m.visible = false; });
    twin(g.scene); models.kaiju = fit(g.scene, 4, 2.1); models.kaiju.children[0].rotation.x = .5;
    if (g.animations.length) { const x = new THREE.AnimationMixer(g.scene); x.clipAction(g.animations[0]).play(); mixers.push(x); }
    show();
  }, console.error);

  // Proyektor
  const metal = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: .36, metalness: .9 });
  const glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pts = [[0, .3], [.78, .3], [.84, .34], [1.02, .34], [1.08, .28], [1.12, .16], [1.42, .12], [1.5, .05], [1.5, 0]].map(p => new THREE.Vector2(...p));
  scene.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 96), metal));
  [[.8, .33, .018], [1.27, .15, .012]].forEach(([r, y, w]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, w, 10, 96), glow); m.rotation.x = Math.PI / 2; m.position.y = y; scene.add(m); });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, m = new THREE.Mesh(new THREE.BoxGeometry(.16, .07, .1), metal); m.position.set(Math.cos(a) * 1.3, .15, Math.sin(a) * 1.3); m.rotation.y = -a; scene.add(m); }
  const fx = (frag, side = THREE.DoubleSide) => new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t; uniform vec3 col; varying vec2 u; void main(){${frag}}` });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.85, .72, 3.1, 96, 1, true), fx('float a=pow(1.-u.y,1.8)*(.11+.05*sin(u.x*190.+t)+.03*sin(u.x*61.-t*2.)); gl_FragColor=vec4(col*a,1.);'));
  cone.position.y = 1.86; scene.add(cone);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(.78, 64), fx('float d=length(u-.5)*2.; gl_FragColor=vec4(col*(.75*(1.-d)+.35*smoothstep(.06,0.,abs(fract(d*3.-t*.4)-.5)-.02)),1.);'));
  lens.rotation.x = -Math.PI / 2; lens.position.y = .31; scene.add(lens);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64), fx('float d=length(u-.5)*2.; float r=smoothstep(.006,0.,abs(fract(d*9.)-.5)-.004)*.1; gl_FragColor=vec4(col*(pow(max(0.,1.-d),5.)*.5+r*pow(max(0.,1.-d),2.)),1.);'));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const N = 150, pos = new Float32Array(N * 3), seed = [...Array(N)].map(() => [Math.random() * 6.28, .2 + Math.random() * 1.4, Math.random(), .1 + Math.random() * .22]);
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({ size: .028, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false }));
  dust.frustumCulled = false; scene.add(dust);
  const key = new THREE.DirectionalLight(0xfff4e0, 2.6); key.position.set(3, 6, 5); scene.add(key);
  const under = new THREE.PointLight(0xffffff, 9, 9); under.position.y = .7; scene.add(under);

  // Pergantian game mengikuti gulir halaman
  const intros = $$('.intro'), buttons = $$('[data-toggle]');
  let now = -1, solid = false, yaw = 0, vel = 0, pitch = 0, drag = null;
  const target = new THREE.Color();
  const show = () => {
    const name = intros[now]?.dataset.model;
    spin.clear(); if (models[name]) spin.add(models[name]);
  };
  const pick = () => {
    let i = 0; intros.forEach((e, n) => { if (e.getBoundingClientRect().top < innerHeight * .98) i = n; });
    if (i === now) return;
    now = i; target.set(getComputedStyle(intros[i]).getPropertyValue('--accent').trim() || '#3dff9e'); U.col.value.copy(target);
    setSolid(false); U.cut.value = 0; U.boot.value = calm ? HIGH : LOW; yaw = -.45; vel = 0; pitch = 0; show();
  };
  const setSolid = v => { solid = v; buttons.forEach(b => { b.setAttribute('aria-pressed', v); b.textContent = v ? 'Kembali ke hologram' : 'Lihat wujud aslinya'; }); };
  buttons.forEach(b => b.addEventListener('click', () => setSolid(!solid)));
  addEventListener('scroll', pick, { passive: true }); addEventListener('resize', pick); pick();

  canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = (e.clientX - drag[0]) * .008; yaw += dx; vel = dx * 60;
    pitch = clamp(pitch + (e.clientY - drag[1]) * .004, -.35, .5); drag = [e.clientX, e.clientY];
  });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => drag = null));

  run(canvas, view, (w, h, tall) => {
    camera.position.set(0, 2.5, tall ? clamp(7.9 / (w / h), 9.5, 21) : clamp(17.5 / (w / h), 9.4, 13)); camera.lookAt(0, 1.75, 0);
    camera.setViewOffset(w, h, tall ? 0 : -w * .215, tall ? h * .235 : 0, w, h);
  }, (dt, t) => {
    U.t.value = calm ? 0 : t;
    if (models[intros[now].dataset.model]) U.boot.value = Math.min(HIGH, U.boot.value + dt * 1.9);
    const goal = solid ? HIGH : LOW, c = Math.max(U.cut.value, LOW);
    U.cut.value = calm ? goal : c + clamp(goal - c, -dt * 2.1, dt * 2.1);
    plane.constant = U.cut.value; const on = U.cut.value > LOW + .01; reals.forEach(m => m.visible = on);
    if (!drag) { vel = damp(vel, calm || now === 0 ? 0 : .35, 1.6, dt); yaw += vel * dt;
      if (now === 0) yaw = damp(yaw, calm ? -.3 : Math.sin(t * .7) * .55, 1.5, dt); // kartu tipis: diayun supaya tidak terlihat dari tepinya
      pitch = damp(pitch, 0, 1.2, dt); }
    spin.rotation.set(pitch, yaw, 0); spin.position.y = calm ? 0 : Math.sin(t * 1.2) * .05;
    mixers.forEach(m => !calm && m.update(dt));
    [glow, dust.material, under].forEach(o => o.color.copy(U.col.value));
    if (!calm || !dust.done) seed.forEach(([a, r, o, s], i) => {
      const y = (o + (calm ? 0 : t * s * .35)) % 1; pos[i * 3] = Math.cos(a + y) * r * (.5 + y * .6); pos[i * 3 + 1] = .35 + y * 3; pos[i * 3 + 2] = Math.sin(a + y) * r * (.5 + y * .6);
    });
    dust.done = true; dust.geometry.attributes.position.needsUpdate = true;
  });
}

try { hero(); lab(); } catch (e) { console.error(e); document.documentElement.classList.add('no3d'); }
})();
