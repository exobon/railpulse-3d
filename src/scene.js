import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const MOODS = {
  dusk: {
    skyTop: 0x070b14,
    skyMid: 0x162235,
    skyHorizon: 0x3b3538,
    fogColor: 0x151c29,
    fogDensity: 0.0052,
    sunColor: 0xffc68a,
    sunIntensity: 2.1,
    sunPos: new THREE.Vector3(65, 34, 48),
    hemiSky: 0x4f6d9a,
    hemiGround: 0x1a1e24,
    hemiIntensity: 0.9,
    rimColor: 0x7aa2d4,
    rimIntensity: 1.0,
    starsOpacity: 0.55,
    exposure: 1.16,
    windowEmissive: 1.5,
  },
  night: {
    skyTop: 0x020408,
    skyMid: 0x080f1c,
    skyHorizon: 0x121b2b,
    fogColor: 0x090e18,
    fogDensity: 0.0064,
    sunColor: 0x89a9d8,
    sunIntensity: 1.1,
    sunPos: new THREE.Vector3(-55, 58, 42),
    hemiSky: 0x263959,
    hemiGround: 0x0c0f14,
    hemiIntensity: 0.65,
    rimColor: 0xf59e0b,
    rimIntensity: 0.6,
    starsOpacity: 0.95,
    exposure: 1.24,
    windowEmissive: 2.3,
  },
  golden: {
    skyTop: 0x1d3557,
    skyMid: 0x4f6478,
    skyHorizon: 0xd98a4e,
    fogColor: 0x5c4a46,
    fogDensity: 0.0044,
    sunColor: 0xffb366,
    sunIntensity: 2.8,
    sunPos: new THREE.Vector3(85, 22, 20),
    hemiSky: 0x8faac7,
    hemiGround: 0x3b302a,
    hemiIntensity: 1.05,
    rimColor: 0xffe0b2,
    rimIntensity: 0.85,
    starsOpacity: 0.05,
    exposure: 1.08,
    windowEmissive: 0.9,
  },
};

const ELEV = 5.4;
const SECOND_TRACK_OFFSET = 3.8; // parallel outer express track

function createTrackCurve() {
  const pts = [
    new THREE.Vector3(-42, ELEV, 30),
    new THREE.Vector3(0, ELEV, 30),
    new THREE.Vector3(42, ELEV, 30),
    new THREE.Vector3(66, ELEV, 18),
    new THREE.Vector3(70, ELEV, 0),
    new THREE.Vector3(66, ELEV, -20),
    new THREE.Vector3(40, ELEV, -34),
    new THREE.Vector3(0, ELEV, -38),
    new THREE.Vector3(-40, ELEV, -34),
    new THREE.Vector3(-66, ELEV, -20),
    new THREE.Vector3(-70, ELEV, 0),
    new THREE.Vector3(-66, ELEV, 18),
  ];
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.5);
}

function getFrameAt(curve, u, targetPos, targetTan, targetRight) {
  const t = ((u % 1) + 1) % 1;
  curve.getPointAt(t, targetPos);
  curve.getTangentAt(t, targetTan).normalize();
  targetRight.set(-targetTan.z, 0, targetTan.x).normalize();
}

function createRibbonAlongCurve(curve, lateralOffset, width, height, yOffset, segments, material) {
  const positions = [];
  const normals = [];
  const indices = [];

  const p = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const right = new THREE.Vector3();

  const hw = width * 0.5;
  const hh = height * 0.5;
  const profile = [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ];

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    getFrameAt(curve, u, p, tan, right);
    const cx = p.x + right.x * lateralOffset;
    const cy = p.y + yOffset;
    const cz = p.z + right.z * lateralOffset;

    for (let j = 0; j < 4; j++) {
      const [px, py] = profile[j];
      positions.push(cx + right.x * px, cy + py, cz + right.z * px);
      const nx = right.x * (px > 0 ? 1 : -1) * 0.45;
      const nz = right.z * (px > 0 ? 1 : -1) * 0.45;
      const ny = py > 0 ? 0.88 : -0.45;
      const len = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / len, ny / len, nz / len);
    }
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 4;
    const b = (i + 1) * 4;
    for (let j = 0; j < 4; j++) {
      const jn = (j + 1) % 4;
      indices.push(a + j, b + j, b + jn);
      indices.push(a + j, b + jn, a + jn);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createTextSprite(text, subtext = '', accent = '#f59e0b') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(10, 14, 22, 0.86)';
  ctx.strokeStyle = 'rgba(244, 241, 234, 0.25)';
  ctx.lineWidth = 2;
  roundRect(ctx, 20, 16, 216, 64, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(46, 48, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f4f1ea';
  ctx.font = '700 26px "Space Grotesk", sans-serif';
  ctx.fillText(text, 64, subtext ? 45 : 57);

  if (subtext) {
    ctx.fillStyle = 'rgba(244, 241, 234, 0.65)';
    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.fillText(subtext, 64, 67);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(9.2, 3.45, 1);
  return sprite;
}

function createDynamicBoard() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function draw({ title = '12952  NDLS → BCT', subtitle = 'AI ETA 04:12  ·  PF 02  ·  130 KM/H', status = 'ON TRACK  94% CONF', statusColor = '#10b981' } = {}) {
    ctx.fillStyle = '#090d14';
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 1004, 236);

    ctx.fillStyle = '#f59e0b';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText('RAILPULSE AI · LIVE BOARD', 46, 66);

    ctx.fillStyle = statusColor;
    ctx.font = '600 25px "JetBrains Mono", monospace';
    ctx.fillText(`● ${status}`, 600, 66);

    ctx.fillStyle = '#f4f1ea';
    ctx.font = '700 54px "Space Grotesk", sans-serif';
    ctx.fillText(title, 46, 148);

    ctx.fillStyle = 'rgba(244, 241, 234, 0.8)';
    ctx.font = '500 31px "JetBrains Mono", monospace';
    ctx.fillText(subtitle, 46, 206);

    tex.needsUpdate = true;
  }

  draw();
  return { texture: tex, draw };
}

export function initRailScene(canvas, callbacks = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = MOODS.dusk.exposure;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(MOODS.dusk.fogColor, MOODS.dusk.fogDensity);

  const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.3, 600);
  camera.position.set(16, 13.5, 62);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.maxPolarAngle = Math.PI * 0.475;
  controls.minDistance = 10;
  controls.maxDistance = 155;
  controls.target.set(0, 6.2, 26);

  let userDragging = false;
  controls.addEventListener('start', () => {
    userDragging = true;
  });

  // Sky Dome Shader
  const skyGeo = new THREE.SphereGeometry(280, 32, 20);
  const skyUniforms = {
    topColor: { value: new THREE.Color(MOODS.dusk.skyTop) },
    midColor: { value: new THREE.Color(MOODS.dusk.skyMid) },
    horizonColor: { value: new THREE.Color(MOODS.dusk.skyHorizon) },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t1 = smoothstep(-0.08, 0.22, h);
        float t2 = smoothstep(0.18, 0.85, h);
        vec3 col = mix(horizonColor, midColor, t1);
        col = mix(col, topColor, t2);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Starfield
  const starCount = 900;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.82 + 0.14);
    const r = 210 + Math.random() * 35;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe6eefc,
    size: 0.75,
    transparent: true,
    opacity: MOODS.dusk.starsOpacity,
    depthWrite: false,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  // Rain particle streaks (LineSegments)
  const rainCount = 650;
  const rainPositions = new Float32Array(rainCount * 6);
  const rainSpeeds = new Float32Array(rainCount);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 160;
    const ry = Math.random() * 52;
    const rz = (Math.random() - 0.5) * 120;
    rainPositions[i * 6] = rx;
    rainPositions[i * 6 + 1] = ry;
    rainPositions[i * 6 + 2] = rz;
    rainPositions[i * 6 + 3] = rx - 0.35;
    rainPositions[i * 6 + 4] = ry - 2.3;
    rainPositions[i * 6 + 5] = rz + 0.15;
    rainSpeeds[i] = 36 + Math.random() * 22;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xb9d3f2,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  scene.add(rainLines);

  // Lights
  const hemiLight = new THREE.HemisphereLight(MOODS.dusk.hemiSky, MOODS.dusk.hemiGround, MOODS.dusk.hemiIntensity);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(MOODS.dusk.sunColor, MOODS.dusk.sunIntensity);
  sunLight.position.copy(MOODS.dusk.sunPos);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 220;
  const d = 92;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(MOODS.dusk.rimColor, MOODS.dusk.rimIntensity);
  rimLight.position.set(-70, 28, -50);
  scene.add(rimLight);

  // Ground Plane
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x10151d,
    roughness: 0.96,
    metalness: 0.04,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(290, 64), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Stylized urban skyline blocks
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x161d28, roughness: 0.88, metalness: 0.08 });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0x18202c,
    emissive: 0xf5b96b,
    emissiveIntensity: 0.45,
    roughness: 0.5,
  });
  const cityGroup = new THREE.Group();
  for (let i = 0; i < 42; i++) {
    const angle = (i / 42) * Math.PI * 2 + Math.random() * 0.1;
    const isOuter = i % 3 !== 0;
    const radius = isOuter ? 100 + Math.random() * 48 : 16 + Math.random() * 19;
    const bx = Math.cos(angle) * radius;
    const bz = Math.sin(angle) * radius * (isOuter ? 0.82 : 0.62);
    const w = 3.5 + Math.random() * 7;
    const h = isOuter ? 4 + Math.random() * 19 : 2.5 + Math.random() * 8;
    const dep = 3.5 + Math.random() * 7;
    const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, dep), i % 5 === 0 ? winGlowMat : blockMat);
    building.position.set(bx, h * 0.5, bz);
    building.rotation.y = Math.random() * Math.PI;
    building.receiveShadow = true;
    building.castShadow = true;
    cityGroup.add(building);
  }
  scene.add(cityGroup);

  // Distant Mountain Ridge Ring
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x0d121a, roughness: 1.0, flatShading: true });
  const ridgeGroup = new THREE.Group();
  for (let i = 0; i < 34; i++) {
    const ang = (i / 34) * Math.PI * 2;
    const r = 174 + Math.random() * 28;
    const h = 16 + Math.random() * 34;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(22 + Math.random() * 18, h, 5), ridgeMat);
    peak.position.set(Math.cos(ang) * r, h * 0.36, Math.sin(ang) * r);
    peak.rotation.y = Math.random() * Math.PI;
    ridgeGroup.add(peak);
  }
  scene.add(ridgeGroup);

  // --- Dual-Track Elevated Viaduct ---
  const trackCurve = createTrackCurve();

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.9, metalness: 0.08 });
  const parapetMat = new THREE.MeshStandardMaterial({ color: 0x323b49, roughness: 0.85, metalness: 0.12 });
  const ballastMat = new THREE.MeshStandardMaterial({ color: 0x1e222a, roughness: 0.98, metalness: 0.02 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xb2bcc9, roughness: 0.28, metalness: 0.88 });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x6f7c8e, roughness: 0.5, metalness: 0.7 });

  // Wider concrete deck supporting both inner hero track (0) and outer express track (+3.8)
  scene.add(createRibbonAlongCurve(trackCurve, 1.9, 9.2, 0.78, -0.58, 220, concreteMat));
  scene.add(createRibbonAlongCurve(trackCurve, 1.9, 7.9, 0.22, -0.15, 220, ballastMat));
  scene.add(createRibbonAlongCurve(trackCurve, -2.55, 0.34, 0.65, -0.05, 220, parapetMat));
  scene.add(createRibbonAlongCurve(trackCurve, 6.35, 0.34, 0.65, -0.05, 220, parapetMat));

  // Track 1 (Hero) rails
  scene.add(createRibbonAlongCurve(trackCurve, -0.82, 0.14, 0.18, 0.14, 260, railMat));
  scene.add(createRibbonAlongCurve(trackCurve, 0.82, 0.14, 0.18, 0.14, 260, railMat));
  // Track 2 (Oncoming Express) rails
  scene.add(createRibbonAlongCurve(trackCurve, SECOND_TRACK_OFFSET - 0.82, 0.14, 0.18, 0.14, 260, railMat));
  scene.add(createRibbonAlongCurve(trackCurve, SECOND_TRACK_OFFSET + 0.82, 0.14, 0.18, 0.14, 260, railMat));

  // Overhead catenary contact wires for both tracks
  scene.add(createRibbonAlongCurve(trackCurve, 0, 0.04, 0.04, 4.92, 180, wireMat));
  scene.add(createRibbonAlongCurve(trackCurve, SECOND_TRACK_OFFSET, 0.04, 0.04, 4.92, 180, wireMat));

  // Instanced Sleepers for both tracks
  const sleeperCount = 300;
  const sleeperGeo = new THREE.BoxGeometry(2.65, 0.12, 0.32);
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.92 });
  const sleepers1 = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
  const sleepers2 = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
  sleepers1.receiveShadow = true;
  sleepers2.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const p = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const right = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();

  for (let i = 0; i < sleeperCount; i++) {
    getFrameAt(trackCurve, i / sleeperCount, p, tan, right);
    dummy.position.set(p.x, p.y - 0.01, p.z);
    lookTarget.copy(dummy.position).add(tan);
    dummy.lookAt(lookTarget);
    dummy.updateMatrix();
    sleepers1.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x + right.x * SECOND_TRACK_OFFSET, p.y - 0.01, p.z + right.z * SECOND_TRACK_OFFSET);
    lookTarget.copy(dummy.position).add(tan);
    dummy.lookAt(lookTarget);
    dummy.updateMatrix();
    sleepers2.setMatrixAt(i, dummy.matrix);
  }
  sleepers1.instanceMatrix.needsUpdate = true;
  sleepers2.instanceMatrix.needsUpdate = true;
  scene.add(sleepers1, sleepers2);

  // Viaduct Piers
  const pierCount = 26;
  const pierGeo = new THREE.BoxGeometry(2.1, ELEV - 0.7, 2.6);
  const capGeo = new THREE.BoxGeometry(8.5, 0.55, 2.7);
  const piers = new THREE.InstancedMesh(pierGeo, concreteMat, pierCount);
  const pierCaps = new THREE.InstancedMesh(capGeo, parapetMat, pierCount);
  piers.castShadow = true;
  piers.receiveShadow = true;

  for (let i = 0; i < pierCount; i++) {
    getFrameAt(trackCurve, i / pierCount, p, tan, right);
    const cx = p.x + right.x * 1.9;
    const cz = p.z + right.z * 1.9;
    dummy.position.set(cx, (ELEV - 0.95) * 0.5, cz);
    lookTarget.copy(dummy.position).add(tan);
    dummy.lookAt(lookTarget);
    dummy.updateMatrix();
    piers.setMatrixAt(i, dummy.matrix);

    dummy.position.set(cx, ELEV - 1.15, cz);
    dummy.updateMatrix();
    pierCaps.setMatrixAt(i, dummy.matrix);
  }
  piers.instanceMatrix.needsUpdate = true;
  pierCaps.instanceMatrix.needsUpdate = true;
  scene.add(piers, pierCaps);

  // Wide Dual-Track Catenary Portals
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x465161, roughness: 0.55, metalness: 0.7 });
  const mastCount = 22;
  const mastGroup = new THREE.Group();
  for (let i = 0; i < mastCount; i++) {
    getFrameAt(trackCurve, i / mastCount, p, tan, right);
    const portal = new THREE.Group();
    portal.position.copy(p);
    lookTarget.copy(p).add(tan);
    portal.lookAt(lookTarget);

    const poleL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.5, 0.18), mastMat);
    poleL.position.set(-2.7, 2.75, 0);
    const poleR = poleL.clone();
    poleR.position.x = 6.5;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.16, 0.16), mastMat);
    beam.position.set(1.9, 5.25, 0);
    const dropper1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), railMat);
    dropper1.position.set(0, 5.05, 0);
    const dropper2 = dropper1.clone();
    dropper2.position.x = SECOND_TRACK_OFFSET;
    portal.add(poleL, poleR, beam, dropper1, dropper2);
    mastGroup.add(portal);
  }
  scene.add(mastGroup);

  // Dynamic Block Signals
  const signalUs = [0.06, 0.30, 0.58, 0.84];
  const signals = signalUs.map((u) => {
    getFrameAt(trackCurve, u, p, tan, right);
    const grp = new THREE.Group();
    grp.position.set(p.x - right.x * 2.2, p.y, p.z - right.z * 2.2);
    lookTarget.copy(grp.position).add(tan);
    grp.lookAt(lookTarget);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.8, 8), mastMat);
    post.position.y = 1.9;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.15, 0.32), new THREE.MeshStandardMaterial({ color: 0x0e1218, roughness: 0.6 }));
    head.position.set(0, 3.9, 0);

    const greenMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 3.2 });
    const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.1 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.1 });

    const gLens = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), greenMat);
    gLens.position.set(0, 4.2, -0.15);
    const aLens = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), amberMat);
    aLens.position.set(0, 3.9, -0.15);
    const rLens = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), redMat);
    rLens.position.set(0, 3.6, -0.15);

    const gBack = gLens.clone();
    gBack.position.z = 0.15;
    const aBack = aLens.clone();
    aBack.position.z = 0.15;
    const rBack = rLens.clone();
    rBack.position.z = 0.15;

    grp.add(post, head, gLens, aLens, rLens, gBack, aBack, rBack);
    scene.add(grp);
    return { u, greenMat, amberMat, redMat, state: 'CLEAR' };
  });

  // Central Station Canopy along inner side of front straightaway
  const stationGroup = new THREE.Group();
  stationGroup.position.set(-2, ELEV, 24.0);

  const platform = new THREE.Mesh(new THREE.BoxGeometry(36, 1.35, 6.2), new THREE.MeshStandardMaterial({ color: 0x2b3340, roughness: 0.85 }));
  platform.position.y = 0.25;
  platform.receiveShadow = true;
  platform.castShadow = true;
  stationGroup.add(platform);

  const edgeStrip = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.08, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.45 })
  );
  edgeStrip.position.set(0, 0.94, 2.85);
  stationGroup.add(edgeStrip);

  const canopyRoof = new THREE.Mesh(
    new THREE.BoxGeometry(35, 0.28, 7.6),
    new THREE.MeshStandardMaterial({ color: 0x1e2633, roughness: 0.38, metalness: 0.65 })
  );
  canopyRoof.position.set(0, 5.15, -0.2);
  canopyRoof.rotation.x = 0.07;
  canopyRoof.castShadow = true;
  stationGroup.add(canopyRoof);

  const lightStrip = new THREE.Mesh(
    new THREE.BoxGeometry(32, 0.08, 0.36),
    new THREE.MeshStandardMaterial({ color: 0xffe4b5, emissive: 0xffc266, emissiveIntensity: 2.2 })
  );
  lightStrip.position.set(0, 4.98, 0.8);
  stationGroup.add(lightStrip);

  for (let x = -14; x <= 14; x += 7) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 4.4, 10), parapetMat);
    col.position.set(x, 3.0, -1.3);
    col.castShadow = true;
    stationGroup.add(col);
  }

  const stationBoard = createDynamicBoard();
  const boardMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(8.8, 2.2),
    new THREE.MeshBasicMaterial({ map: stationBoard.texture, side: THREE.DoubleSide })
  );
  boardMesh.position.set(0, 4.1, 1.85);
  stationGroup.add(boardMesh);

  const stationLight = new THREE.PointLight(0xffcb80, 22, 36, 1.4);
  stationLight.position.set(0, 4.6, 2.2);
  stationGroup.add(stationLight);

  scene.add(stationGroup);

  // --- Shared Train Builder ---
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffd79a,
    emissive: 0xffbb5c,
    emissiveIntensity: MOODS.dusk.windowEmissive,
    roughness: 0.15,
    metalness: 0.3,
  });
  const underMat = new THREE.MeshStandardMaterial({ color: 0x181e28, roughness: 0.85, metalness: 0.4 });
  const roofPodMat = new THREE.MeshStandardMaterial({ color: 0x2a3340, roughness: 0.55, metalness: 0.45 });
  const darkBandMat = new THREE.MeshStandardMaterial({ color: 0x101620, roughness: 0.22, metalness: 0.65 });
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff5dc });
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe4b3,
    transparent: true,
    opacity: 0.11,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  function buildConsist({ count, bodyColor, stripeColor, withSpot = true }) {
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.26, metalness: 0.28 });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: stripeColor,
      emissive: stripeColor,
      emissiveIntensity: 0.28,
      roughness: 0.3,
      metalness: 0.35,
    });
    const coachLength = 8.4;
    const coachWidth = 2.68;
    const coachHeight = 2.85;
    const coaches = [];
    const wheels = [];

    for (let index = 0; index < count; index++) {
      const isLead = index === 0;
      const isTail = index === count - 1;
      const coach = new THREE.Group();

      const body = new THREE.Mesh(new THREE.BoxGeometry(coachWidth, coachHeight, coachLength), bodyMat);
      body.position.y = 2.25;
      body.castShadow = true;
      body.receiveShadow = true;
      coach.add(body);

      const roof = new THREE.Mesh(
        new THREE.CylinderGeometry(coachWidth * 0.495, coachWidth * 0.505, coachLength, 14, 1, false, 0, Math.PI),
        bodyMat
      );
      roof.rotation.z = Math.PI * 0.5;
      roof.rotation.y = Math.PI * 0.5;
      roof.scale.set(1, 0.32, 1);
      roof.position.y = 3.66;
      coach.add(roof);

      const bandL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.96, coachLength - 0.15), darkBandMat);
      bandL.position.set(-coachWidth * 0.5 - 0.01, 2.52, 0);
      const bandR = bandL.clone();
      bandR.position.x = coachWidth * 0.5 + 0.01;
      coach.add(bandL, bandR);

      const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, coachLength - 0.08), stripeMat);
      stripeL.position.set(-coachWidth * 0.5 - 0.015, 1.88, 0);
      const stripeR = stripeL.clone();
      stripeR.position.x = coachWidth * 0.5 + 0.015;
      coach.add(stripeL, stripeR);

      for (let w = -3.1; w <= 3.1; w += 1.24) {
        const winL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.92), winMat);
        winL.position.set(-coachWidth * 0.5 - 0.02, 2.54, w);
        const winR = winL.clone();
        winR.position.x = coachWidth * 0.5 + 0.02;
        coach.add(winL, winR);
      }

      const skirt = new THREE.Mesh(new THREE.BoxGeometry(coachWidth - 0.18, 0.65, coachLength - 0.4), underMat);
      skirt.position.y = 0.78;
      coach.add(skirt);

      const pod1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.3, 2.1), roofPodMat);
      pod1.position.set(0, 3.88, -1.9);
      const pod2 = pod1.clone();
      pod2.position.z = 1.9;
      coach.add(pod1, pod2);

      if (index === 1 || (count >= 5 && index === 4)) {
        const panto = new THREE.Group();
        panto.position.set(0, 3.85, 0);
        const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.1), mastMat);
        arm1.position.set(0, 0.4, -0.2);
        arm1.rotation.x = 0.48;
        const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.1), mastMat);
        arm2.position.set(0, 0.9, 0.15);
        arm2.rotation.x = -0.52;
        const collector = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.2), railMat);
        collector.position.set(0, 1.07, -0.15);
        panto.add(arm1, arm2, collector);
        coach.add(panto);
      }

      [-2.75, 2.75].forEach((bz) => {
        const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.32, 1.9), underMat);
        bogie.position.set(0, 0.56, bz);
        coach.add(bogie);
        [-0.65, 0.65].forEach((wz) => {
          const axle = new THREE.Group();
          axle.position.set(0, 0.44, bz + wz);
          const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.16, 14);
          wheelGeo.rotateZ(Math.PI * 0.5);
          const wL = new THREE.Mesh(wheelGeo, railMat);
          wL.position.x = -0.82;
          const wR = wL.clone();
          wR.position.x = 0.82;
          axle.add(wL, wR);
          coach.add(axle);
          wheels.push(axle);
        });
      });

      if (!isTail) {
        const gangway = new THREE.Mesh(
          new THREE.BoxGeometry(2.1, 2.45, 0.85),
          new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.95 })
        );
        gangway.position.set(0, 2.15, -coachLength * 0.5 - 0.3);
        coach.add(gangway);
      }

      if (isLead || isTail) {
        const dir = isLead ? 1 : -1;
        const nose = new THREE.Group();
        nose.position.set(0, 0, dir * coachLength * 0.5);

        const cone = new THREE.Mesh(new THREE.SphereGeometry(1.36, 20, 16), bodyMat);
        cone.scale.set(0.98, 1.06, 2.05);
        cone.position.set(0, 2.18, dir * 0.32);
        cone.castShadow = true;
        nose.add(cone);

        const windshield = new THREE.Mesh(new THREE.SphereGeometry(1.26, 16, 12), darkBandMat);
        windshield.scale.set(0.88, 0.65, 1.6);
        windshield.position.set(0, 2.68, dir * 0.55);
        nose.add(windshield);

        const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(coachWidth * 0.86, 0.16, 1.5), stripeMat);
        noseStripe.position.set(0, 1.88, dir * 1.45);
        nose.add(noseStripe);

        const lampMat = isLead ? headlightMat : taillightMat;
        [-0.78, 0.78].forEach((lx) => {
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.16), lampMat);
          lamp.position.set(lx, 1.62, dir * 2.55);
          nose.add(lamp);
        });

        if (isLead) {
          const beamGeo = new THREE.ConeGeometry(4.2, 24, 20, 1, true);
          beamGeo.rotateX(-Math.PI * 0.5);
          const beam = new THREE.Mesh(beamGeo, beamMat);
          beam.position.set(0, 1.5, 14.2);
          nose.add(beam);

          if (withSpot) {
            const spot = new THREE.SpotLight(0xffe7ba, 35, 58, 0.42, 0.65, 1.2);
            spot.position.set(0, 2.2, 2.6);
            spot.target.position.set(0, 0.4, 24);
            nose.add(spot, spot.target);
          }
        }
        coach.add(nose);
      }

      scene.add(coach);
      coaches.push(coach);
    }

    return { coaches, wheels };
  }

  // Hero train (Ivory / Amber Rajdhani-Vande Bharat livery)
  const heroTrain = buildConsist({ count: 6, bodyColor: 0xece8de, stripeColor: 0xf59e0b, withSpot: true });
  // Oncoming Shatabdi / Intercity train (Steel Blue / Sky livery)
  const oncomingTrain = buildConsist({ count: 5, bodyColor: 0x2a5487, stripeColor: 0x38bdf8, withSpot: false });

  // --- Toggleable 3D Predictive Network Arcs ---
  const arcsGroup = new THREE.Group();
  const hubs = [
    { name: 'NDLS', sub: 'ORIGIN · 98%', pos: new THREE.Vector3(-16, ELEV + 3.2, 0), color: 0x10b981 },
    { name: 'KOTA', sub: 'AI ETA 04:12', pos: new THREE.Vector3(6, ELEV + 3.2, 16), color: 0xf59e0b },
    { name: 'BCT', sub: 'DEST · +7m', pos: new THREE.Vector3(26, ELEV + 3.2, -16), color: 0xf59e0b },
    { name: 'HWH', sub: 'CONNECTED', pos: new THREE.Vector3(46, ELEV + 2.8, 12), color: 0x38bdf8 },
    { name: 'MAS', sub: 'BUFFER 54m', pos: new THREE.Vector3(-34, ELEV + 2.8, -18), color: 0x10b981 },
  ];

  hubs.forEach((h) => {
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 16), new THREE.MeshBasicMaterial({ color: h.color }));
    node.position.copy(h.pos);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.38, 28),
      new THREE.MeshBasicMaterial({ color: h.color, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.set(h.pos.x, h.pos.y - 0.1, h.pos.z);

    const label = createTextSprite(h.name, h.sub, `#${h.color.toString(16).padStart(6, '0')}`);
    label.position.set(h.pos.x, h.pos.y + 3.4, h.pos.z);
    arcsGroup.add(node, ring, label);
  });

  const arcPairs = [[0, 1], [1, 2], [0, 2], [2, 3], [0, 4], [4, 1]];
  const arcPulses = [];
  arcPairs.forEach(([aIdx, bIdx], idx) => {
    const a = hubs[aIdx].pos;
    const b = hubs[bIdx].pos;
    const mid = a.clone().lerp(b, 0.5);
    mid.y += 11 + a.distanceTo(b) * 0.16;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);

    const arcLine = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, 0.085, 6, false),
      new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0xf59e0b : 0x60a5fa, transparent: true, opacity: 0.42 })
    );
    arcsGroup.add(arcLine);

    const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
    arcsGroup.add(pulse);
    arcPulses.push({ mesh: pulse, curve, offset: idx * 0.19, speed: 0.16 + (idx % 3) * 0.05 });
  });
  scene.add(arcsGroup);

  // Runtime state
  const trackLength = trackCurve.getLength();
  const coachSpacing = 9.0;
  let trainU = 0.03;
  let oncomingU = 0.46;
  let targetSpeedKmh = 130;
  let effectiveSpeedKmh = 130;
  let autoStop = false;
  let stopTimer = 0;
  let weather = 'clear'; // 'clear' | 'fog' | 'rain'
  let cameraMode = 'cinematic';
  let targetMoodKey = 'dusk';

  const desiredCamPos = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  const tmpPos = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();

  function updateConsist(consist, headU, lateralOffset, direction, speedVal, dt) {
    const mps = (speedVal / 3.6) * 0.48;
    const wheelDelta = (mps * dt) / 0.38;
    for (let i = 0; i < consist.wheels.length; i++) {
      consist.wheels[i].rotation.x += wheelDelta;
    }

    for (let i = 0; i < consist.coaches.length; i++) {
      const cu = (headU - direction * ((i * coachSpacing) / trackLength) + 1) % 1;
      getFrameAt(trackCurve, cu, tmpPos, tmpTan, tmpRight);
      const px = tmpPos.x + tmpRight.x * lateralOffset;
      const pz = tmpPos.z + tmpRight.z * lateralOffset;
      consist.coaches[i].position.set(px, tmpPos.y, pz);
      tmpLook.set(px + tmpTan.x * direction, tmpPos.y, pz + tmpTan.z * direction);
      consist.coaches[i].lookAt(tmpLook);
    }
  }

  function updateSimulation(dt) {
    let boarding = false;
    if (autoStop) {
      const inStationZone = trainU > 0.085 && trainU < 0.14;
      if (stopTimer > 0) {
        stopTimer -= dt;
        effectiveSpeedKmh = 0;
        boarding = true;
      } else if (inStationZone && effectiveSpeedKmh > 5) {
        effectiveSpeedKmh = Math.max(0, effectiveSpeedKmh - 55 * dt);
        if (effectiveSpeedKmh <= 5) {
          effectiveSpeedKmh = 0;
          stopTimer = 2.6;
          boarding = true;
        }
      } else {
        effectiveSpeedKmh += (targetSpeedKmh - effectiveSpeedKmh) * Math.min(1, dt * 2.2);
      }
    } else {
      stopTimer = 0;
      effectiveSpeedKmh += (targetSpeedKmh - effectiveSpeedKmh) * Math.min(1, dt * 3.5);
    }

    const heroMps = (effectiveSpeedKmh / 3.6) * 0.48;
    trainU = (trainU + (heroMps * dt) / trackLength) % 1;
    updateConsist(heroTrain, trainU, 0, 1, effectiveSpeedKmh, dt);

    const oncomingSpeed = 115;
    const oncMps = (oncomingSpeed / 3.6) * 0.48;
    oncomingU = (oncomingU - (oncMps * dt) / trackLength + 1) % 1;
    updateConsist(oncomingTrain, oncomingU, SECOND_TRACK_OFFSET, -1, oncomingSpeed, dt);

    // Compute approximate oncoming crossing countdown
    const aheadDist = (oncomingU - trainU + 1) % 1;
    const relSpeed = Math.max(0.01, heroMps + oncMps);
    const crossingSecs = Math.round((aheadDist * trackLength) / relSpeed);

    // Dynamic signals
    let activeSignal = boarding ? 'BOARDING' : 'CLEAR';
    for (let i = 0; i < signals.length; i++) {
      const sig = signals[i];
      const distBehind = (trainU - sig.u + 1) % 1;
      if (distBehind < 0.075) {
        sig.redMat.emissiveIntensity = 3.6;
        sig.amberMat.emissiveIntensity = 0.08;
        sig.greenMat.emissiveIntensity = 0.08;
        sig.state = 'RESTRICTED';
      } else if (distBehind < 0.17) {
        sig.redMat.emissiveIntensity = 0.08;
        sig.amberMat.emissiveIntensity = 3.2;
        sig.greenMat.emissiveIntensity = 0.08;
        sig.state = 'CAUTION';
      } else {
        sig.redMat.emissiveIntensity = 0.08;
        sig.amberMat.emissiveIntensity = 0.08;
        sig.greenMat.emissiveIntensity = 3.2;
        sig.state = 'CLEAR';
      }

      if (!boarding) {
        const distAhead = (sig.u - trainU + 1) % 1;
        if (distAhead < 0.14 && sig.state !== 'CLEAR') activeSignal = sig.state;
      }
    }

    return { activeSignal, crossingSecs, boarding };
  }

  function updateWeather(dt) {
    rainLines.visible = weather === 'rain';
    if (rainLines.visible) {
      const arr = rainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i++) {
        const step = rainSpeeds[i] * dt;
        arr[i * 6 + 1] -= step;
        arr[i * 6 + 4] -= step;
        if (arr[i * 6 + 1] < 0) {
          const rx = (Math.random() - 0.5) * 160;
          const ry = 46 + Math.random() * 14;
          const rz = (Math.random() - 0.5) * 120;
          arr[i * 6] = rx;
          arr[i * 6 + 1] = ry;
          arr[i * 6 + 2] = rz;
          arr[i * 6 + 3] = rx - 0.35;
          arr[i * 6 + 4] = ry - 2.3;
          arr[i * 6 + 5] = rz + 0.15;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    const targetBeamOpacity = weather === 'fog' ? 0.25 : weather === 'rain' ? 0.17 : 0.11;
    beamMat.opacity += (targetBeamOpacity - beamMat.opacity) * Math.min(1, dt * 3);
    railMat.roughness += ((weather === 'rain' ? 0.14 : 0.28) - railMat.roughness) * Math.min(1, dt * 3);
  }

  function updateCameraPreset(dt) {
    if (userDragging && (cameraMode === 'cinematic' || cameraMode === 'aerial')) return;
    getFrameAt(trackCurve, trainU, tmpPos, tmpTan, tmpRight);
    const lerpAlpha = 1 - Math.exp(-3.4 * dt);

    if (cameraMode === 'cinematic') {
      desiredCamPos.copy(tmpPos).addScaledVector(tmpTan, 19).addScaledVector(tmpRight, 16);
      desiredCamPos.y = ELEV + 7.8;
      desiredTarget.copy(tmpPos).addScaledVector(tmpTan, -8);
      desiredTarget.y = ELEV + 2.6;
    } else if (cameraMode === 'trackside') {
      desiredCamPos.copy(tmpPos).addScaledVector(tmpTan, 10).addScaledVector(tmpRight, 9.6);
      desiredCamPos.y = ELEV + 2.1;
      desiredTarget.copy(tmpPos).addScaledVector(tmpTan, -12);
      desiredTarget.y = ELEV + 2.1;
    } else if (cameraMode === 'aerial') {
      desiredCamPos.set(12, 72, 78);
      desiredTarget.set(0, 4, 0);
    } else if (cameraMode === 'cab') {
      desiredCamPos.copy(tmpPos).addScaledVector(tmpTan, 1.4);
      desiredCamPos.y = ELEV + 4.4;
      desiredTarget.copy(tmpPos).addScaledVector(tmpTan, 28);
      desiredTarget.y = ELEV + 2.8;
    }

    camera.position.lerp(desiredCamPos, lerpAlpha);
    controls.target.lerp(desiredTarget, lerpAlpha);
  }

  function updateMoodTransition(dt) {
    const t = MOODS[targetMoodKey];
    const k = 1 - Math.exp(-3.5 * dt);
    const fogMult = weather === 'fog' ? 2.45 : weather === 'rain' ? 1.45 : 1.0;

    skyUniforms.topColor.value.lerp(new THREE.Color(t.skyTop), k);
    skyUniforms.midColor.value.lerp(new THREE.Color(t.skyMid), k);
    skyUniforms.horizonColor.value.lerp(new THREE.Color(t.skyHorizon), k);
    scene.fog.color.lerp(new THREE.Color(t.fogColor), k);
    scene.fog.density += (t.fogDensity * fogMult - scene.fog.density) * k;

    sunLight.color.lerp(new THREE.Color(t.sunColor), k);
    sunLight.intensity += (t.sunIntensity * (weather === 'rain' ? 0.65 : 1) - sunLight.intensity) * k;
    sunLight.position.lerp(t.sunPos, k);

    hemiLight.color.lerp(new THREE.Color(t.hemiSky), k);
    hemiLight.groundColor.lerp(new THREE.Color(t.hemiGround), k);
    hemiLight.intensity += (t.hemiIntensity - hemiLight.intensity) * k;

    rimLight.color.lerp(new THREE.Color(t.rimColor), k);
    rimLight.intensity += (t.rimIntensity - rimLight.intensity) * k;

    starMat.opacity += ((weather === 'clear' ? t.starsOpacity : 0.05) - starMat.opacity) * k;
    renderer.toneMappingExposure += (t.exposure - renderer.toneMappingExposure) * k;
    winMat.emissiveIntensity += (t.windowEmissive - winMat.emissiveIntensity) * k;
  }

  let elapsed = 0;
  let lastReport = 0;
  const clock = new THREE.Clock();
  let animId = 0;

  function animate() {
    animId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    const { activeSignal, crossingSecs, boarding } = updateSimulation(dt);
    updateWeather(dt);
    updateMoodTransition(dt);
    updateCameraPreset(dt);

    if (arcsGroup.visible) {
      for (let i = 0; i < arcPulses.length; i++) {
        const ap = arcPulses[i];
        const pt = (elapsed * ap.speed + ap.offset) % 1;
        ap.curve.getPoint(pt, ap.mesh.position);
      }
    }

    controls.update();
    renderer.render(scene, camera);

    if (callbacks.onTelemetry && elapsed - lastReport > 0.25) {
      lastReport = elapsed;
      callbacks.onTelemetry({
        speed: Math.round(effectiveSpeedKmh),
        signalState: activeSignal,
        crossingSecs,
        boarding,
      });
    }
  }

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', handleResize);

  animate();

  return {
    setCameraMode(mode) {
      cameraMode = mode;
      userDragging = false;
    },
    setMood(moodKey) {
      if (MOODS[moodKey]) targetMoodKey = moodKey;
    },
    setWeather(mode) {
      if (['clear', 'fog', 'rain'].includes(mode)) weather = mode;
    },
    setAutoStop(enabled) {
      autoStop = Boolean(enabled);
    },
    setSpeed(kmh) {
      targetSpeedKmh = Number(kmh);
    },
    setArcsVisible(visible) {
      arcsGroup.visible = Boolean(visible);
    },
    updateBoard(info) {
      stationBoard.draw(info);
    },
    dispose() {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
    },
  };
}
