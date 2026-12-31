import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DELHI_TRAINS, STATES_AND_CITIES, getISTTime, getTrainLiveState, projectGeo } from './data/delhiMapData.js';

function createLabelSprite(text, accent = '#f59e0b', scale = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 220;
  canvas.height = 68;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(9, 13, 20, 0.88)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(10, 10, 200, 48, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f4f1ea';
  ctx.font = '700 24px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 110, 35);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(5.4 * scale, 1.68 * scale, 1);
  return sprite;
}

export function initCityRailMap(canvas, { onSelectTrain, onTick } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b101b, 0.0034);

  const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.5, 650);
  camera.position.set(0, 62, 74);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.maxPolarAngle = Math.PI * 0.465;
  controls.minDistance = 10;
  controls.maxDistance = 180;
  controls.target.set(0, 0, 0);

  // Atmospheric Dusk Sky Dome
  const skyGeo = new THREE.SphereGeometry(320, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x050811) },
      midColor: { value: new THREE.Color(0x111c2e) },
      horizonColor: { value: new THREE.Color(0x2a2733) },
    },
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
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.05, 0.22, h));
        col = mix(col, topColor, smoothstep(0.18, 0.8, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Subtle Starfield
  const starCount = 700;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(Math.random() * 0.8 + 0.16);
    const r = 240 + Math.random() * 35;
    starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    starPos[i * 3 + 1] = r * Math.cos(ph);
    starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.7, transparent: true, opacity: 0.65 })));

  // Lighting
  scene.add(new THREE.HemisphereLight(0x6c8ec4, 0x161b24, 0.95));
  const sunLight = new THREE.DirectionalLight(0xffcf96, 1.9);
  sunLight.position.set(70, 95, 55);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  const sBound = 95;
  sunLight.shadow.camera.left = -sBound;
  sunLight.shadow.camera.right = sBound;
  sunLight.shadow.camera.top = sBound;
  sunLight.shadow.camera.bottom = -sBound;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x7aa2d4, 0.75);
  rimLight.position.set(-75, 35, -60);
  scene.add(rimLight);

  // Ground Terrain
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(280, 72),
    new THREE.MeshStandardMaterial({ color: 0x0b1017, roughness: 0.96, metalness: 0.04 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.18;
  ground.receiveShadow = true;
  scene.add(ground);

  const cityCfg = STATES_AND_CITIES['Delhi'].cities['New Delhi (NCR)'];
  const { center, zoomScale, stations, waterway, tracks } = cityCfg;

  // Map Station World Positions
  const stationPositions = {};
  Object.values(stations).forEach((st) => {
    const { x, z } = projectGeo(st.lat, st.lng, center, zoomScale);
    stationPositions[st.code] = new THREE.Vector3(x, 0.35, z);
  });

  // Delhi Landmarks: Green Parks (Ridge, Lodhi Garden, Yamuna Floodplain)
  const parkMat = new THREE.MeshStandardMaterial({ color: 0x10231b, roughness: 0.98 });
  [
    { lat: 28.618, lng: 77.175, r: 9.5 },  // Central Ridge Forest
    { lat: 28.593, lng: 77.219, r: 4.5 },  // Lodhi / Central Vista Greens
    { lat: 28.645, lng: 77.265, r: 6.0 },  // Yamuna Bank Greens
  ].forEach((pk) => {
    const p = projectGeo(pk.lat, pk.lng, center, zoomScale);
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(pk.r, 24), parkMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(p.x, -0.12, p.z);
    mesh.receiveShadow = true;
    scene.add(mesh);
  });

  // Connaught Place (CP) Iconic Circular Ring near NDLS
  const cpGeo = projectGeo(28.6315, 77.2167, center, zoomScale);
  const cpRing = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.8, 36),
    new THREE.MeshStandardMaterial({ color: 0xd6cfc2, emissive: 0xf59e0b, emissiveIntensity: 0.12, side: THREE.DoubleSide })
  );
  cpRing.rotation.x = -Math.PI / 2;
  cpRing.position.set(cpGeo.x, -0.06, cpGeo.z);
  scene.add(cpRing);

  // Ring Road & Arterial Avenues with subtle warm street-light glow
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x1b222e, roughness: 0.9 });
  const ringRoadPts = [
    [28.69, 77.20], [28.67, 77.25], [28.60, 77.26],
    [28.56, 77.21], [28.58, 77.15], [28.64, 77.14], [28.69, 77.20],
  ].map(([lat, lng]) => {
    const p = projectGeo(lat, lng, center, zoomScale);
    return new THREE.Vector3(p.x, -0.08, p.z);
  });
  const ringRoad = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ringRoadPts, true), 72, 0.42, 6, true), roadMat);
  ringRoad.scale.y = 0.2;
  scene.add(ringRoad);

  // Realistic Urban Skyline Clusters (with occasional lit windows)
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x161e2b, roughness: 0.85, metalness: 0.1 });
  const litBlockMat = new THREE.MeshStandardMaterial({
    color: 0x1c2536,
    emissive: 0xf6ad55,
    emissiveIntensity: 0.22,
    roughness: 0.6,
  });
  const cityBlocks = new THREE.Group();
  Object.values(stationPositions).forEach((sp) => {
    for (let i = 0; i < 18; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 3.2 + Math.random() * 9.5;
      const w = 0.7 + Math.random() * 2.1;
      const h = 0.7 + Math.random() * 4.4;
      const d = 0.7 + Math.random() * 2.1;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), i % 5 === 0 ? litBlockMat : blockMat);
      b.position.set(sp.x + Math.cos(ang) * dist, h * 0.5 - 0.15, sp.z + Math.sin(ang) * dist);
      b.castShadow = true;
      b.receiveShadow = true;
      cityBlocks.add(b);
    }
  });
  scene.add(cityBlocks);

  // Reflective Yamuna River
  const riverPts = waterway.map(([lat, lng]) => {
    const { x, z } = projectGeo(lat, lng, center, zoomScale);
    return new THREE.Vector3(x, -0.09, z);
  });
  const riverCurve = new THREE.CatmullRomCurve3(riverPts);
  const riverMesh = new THREE.Mesh(
    new THREE.TubeGeometry(riverCurve, 56, 1.75, 8, false),
    new THREE.MeshStandardMaterial({ color: 0x0f314d, roughness: 0.14, metalness: 0.65 })
  );
  riverMesh.scale.y = 0.08;
  riverMesh.receiveShadow = true;
  scene.add(riverMesh);

  // Yamuna Rail Bridges (Old Yamuna Bridge / Nizamuddin Bridge)
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.7 });
  [
    [28.662, 77.253], // Loha Pul (DLI -> ANVT)
    [28.600, 77.265], // Nizamuddin Yamuna Bridge
  ].forEach(([lat, lng]) => {
    const p = projectGeo(lat, lng, center, zoomScale);
    const truss = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.1, 1.4), bridgeMat);
    truss.position.set(p.x, 0.55, p.z);
    truss.rotation.y = 0.18;
    truss.castShadow = true;
    scene.add(truss);
  });

  // Realistic Railway Corridors (Ballast + Steel Rails + Instanced Sleepers + Catenary Masts)
  const ballastMat = new THREE.MeshStandardMaterial({ color: 0x1d222b, roughness: 0.96 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x9fb0c7, roughness: 0.25, metalness: 0.88 });
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.5, metalness: 0.7 });
  const sleeperGeo = new THREE.BoxGeometry(0.95, 0.06, 0.16);
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x3b424f, roughness: 0.9 });

  const dummy = new THREE.Object3D();
  const tmpV = new THREE.Vector3();
  const tmpTanV = new THREE.Vector3();
  const tmpLookV = new THREE.Vector3();

  tracks.forEach((codes) => {
    const pts = codes.map((c) => stationPositions[c]).filter(Boolean);
    if (pts.length < 2) return;
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.25);

    const bed = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.52, 6, false), ballastMat);
    bed.scale.y = 0.25;
    bed.receiveShadow = true;
    scene.add(bed);

    const rail = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.12, 6, false), railMat);
    rail.position.y = 0.12;
    scene.add(rail);

    // Instanced concrete sleepers along corridor
    const count = 90;
    const inst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, count);
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      curve.getPointAt(u, tmpV);
      curve.getTangentAt(u, tmpTanV);
      dummy.position.set(tmpV.x, 0.08, tmpV.z);
      tmpLookV.copy(dummy.position).add(tmpTanV);
      dummy.lookAt(tmpLookV);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    scene.add(inst);

    // Sparse OHE Catenary Masts
    for (let u = 0.1; u <= 0.9; u += 0.2) {
      curve.getPointAt(u, tmpV);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.85, 6), mastMat);
      pole.position.set(tmpV.x, 0.92, tmpV.z);
      scene.add(pole);
    }
  });

  // Realistic Station Canopies + Platform Lights + Code Labels
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x242e3d, roughness: 0.4, metalness: 0.65 });
  const platMat = new THREE.MeshStandardMaterial({ color: 0x333c4a, roughness: 0.85 });
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xffd084 });

  Object.values(stations).forEach((st) => {
    const pos = stationPositions[st.code];
    const isHub = st.code === 'NDLS' || st.code === 'NZM' || st.code === 'DLI' || st.code === 'ANVT';

    if (isHub) {
      const shed = new THREE.Group();
      shed.position.set(pos.x, 0, pos.z);
      const plat = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.3, 1.6), platMat);
      plat.position.y = 0.15;
      plat.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 1.9), canopyMat);
      roof.position.y = 1.45;
      roof.castShadow = true;
      const lightBar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 0.16), stripMat);
      lightBar.position.y = 1.36;
      shed.add(plat, roof, lightBar);
      scene.add(shed);
    } else {
      const pin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.45, 16),
        new THREE.MeshStandardMaterial({ color: 0x64748b, emissive: 0x334155, emissiveIntensity: 0.3 })
      );
      pin.position.set(pos.x, 0.22, pos.z);
      scene.add(pin);
    }

    const lbl = createLabelSprite(st.code, isHub ? '#f59e0b' : 'rgba(244,241,234,0.35)', isHub ? 0.95 : 0.78);
    lbl.position.set(pos.x, 2.75, pos.z);
    scene.add(lbl);
  });

  // Build Realistic Articulated 4-Unit Express Trains
  const trainActors = [];
  const pickTargets = [];

  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffe0a3,
    emissive: 0xffb84d,
    emissiveIntensity: 1.6,
    roughness: 0.15,
  });
  const darkBandMat = new THREE.MeshStandardMaterial({ color: 0x0d131d, roughness: 0.25, metalness: 0.6 });
  const roofPodMat = new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.55 });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe8ba,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  DELHI_TRAINS.forEach((train) => {
    const pts = train.path.map((c) => stationPositions[c]).filter(Boolean);
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);

    const group = new THREE.Group();
    const shellMat = new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.28, metalness: 0.3 });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: train.color,
      emissive: train.color,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });

    const coachOffsets = [0, -2.05, -4.1, -6.15];
    coachOffsets.forEach((zOff, cIdx) => {
      const unit = new THREE.Group();
      unit.position.z = zOff;

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.72, 1.85), shellMat);
      body.position.y = 0.55;
      body.castShadow = true;
      body.userData.trainNumber = train.number;

      const band = new THREE.Mesh(new THREE.BoxGeometry(0.87, 0.22, 1.78), darkBandMat);
      band.position.y = 0.62;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.89, 0.12, 1.5), winMat);
      win.position.y = 0.62;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.1, 1.84), stripeMat);
      stripe.position.y = 0.4;
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 0.65), roofPodMat);
      hvac.position.y = 0.95;

      unit.add(body, band, win, stripe, hvac);

      if (cIdx === 0) {
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.43, 14, 12), shellMat);
        nose.scale.set(0.96, 0.85, 1.45);
        nose.position.set(0, 0.5, 0.92);
        const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.35), darkBandMat);
        windshield.position.set(0, 0.68, 1.05);
        const headlamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
        headlamp.position.set(0, 0.44, 1.5);

        const beamGeo = new THREE.ConeGeometry(1.1, 5.2, 14, 1, true);
        beamGeo.rotateX(-Math.PI * 0.5);
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.set(0, 0.4, 4.1);

        unit.add(nose, windshield, headlamp, beam);
      }

      group.add(unit);
      pickTargets.push(body);
    });

    const badge = createLabelSprite(train.number, `#${train.color.toString(16).padStart(6, '0')}`, 0.76);
    badge.position.set(0, 2.35, -1.5);

    const pulseRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.6, 24),
      new THREE.MeshBasicMaterial({ color: train.color, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    pulseRing.rotation.x = -Math.PI * 0.5;
    pulseRing.position.set(0, 0.16, -1.5);

    group.add(badge, pulseRing);
    scene.add(group);
    trainActors.push({ train, curve, group, badge, pulseRing });
  });

  // Raycaster for clicking any 3D train
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = { x: 0, y: 0 };

  canvas.addEventListener('pointerdown', (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  });

  canvas.addEventListener('pointerup', (e) => {
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    if (dist > 6) return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickTargets, false);
    if (hits.length > 0 && hits[0].object.userData.trainNumber) {
      focusTrain(hits[0].object.userData.trainNumber);
    }
  });

  let selectedTrainNo = null;
  let followMode = false;
  let speedMultiplier = 25;
  const startPerfMs = performance.now();
  const desiredCam = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();

  function focusTrain(trainNo) {
    selectedTrainNo = trainNo;
    followMode = true;
    const actor = trainActors.find((a) => a.train.number === trainNo);
    if (actor) {
      desiredTarget.copy(actor.group.position);
      desiredCam.copy(actor.group.position).add(new THREE.Vector3(14, 18, 20));
    }
    if (onSelectTrain) onSelectTrain(trainNo);
  }

  function resetOverview() {
    selectedTrainNo = null;
    followMode = false;
    desiredTarget.set(0, 0, 0);
    desiredCam.set(0, 62, 74);
  }

  controls.addEventListener('start', () => {
    followMode = false;
  });

  const tmpPos = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();
  let lastTick = 0;

  function animate(nowMs) {
    requestAnimationFrame(animate);
    const ist = getISTTime();
    const simElapsedSec = (nowMs - startPerfMs) / 1000;

    trainActors.forEach((actor, idx) => {
      const state = getTrainLiveState(actor.train, ist.exactSeconds, speedMultiplier, simElapsedSec);
      actor.curve.getPointAt(state.t, tmpPos);
      actor.curve.getTangentAt(state.t, tmpTan);
      actor.group.position.copy(tmpPos);
      tmpLook.copy(tmpPos).add(tmpTan);
      actor.group.lookAt(tmpLook);

      const isSel = actor.train.number === selectedTrainNo;
      actor.badge.scale.set(isSel ? 5.1 : 3.9, isSel ? 1.6 : 1.22, 1);

      const pulse = 1 + 0.35 * Math.sin(simElapsedSec * 3.5 + idx);
      actor.pulseRing.scale.set(pulse, pulse, 1);
    });

    if (followMode && selectedTrainNo) {
      const actor = trainActors.find((a) => a.train.number === selectedTrainNo);
      if (actor) {
        controls.target.lerp(actor.group.position, 0.08);
        desiredCam.copy(actor.group.position).add(new THREE.Vector3(13, 17, 19));
        camera.position.lerp(desiredCam, 0.05);
      }
    } else if (!selectedTrainNo && camera.position.distanceTo(desiredCam) > 0.5 && followMode) {
      camera.position.lerp(desiredCam, 0.06);
      controls.target.lerp(desiredTarget, 0.06);
    }

    controls.update();
    renderer.render(scene, camera);

    if (onTick && nowMs - lastTick > 250) {
      lastTick = nowMs;
      onTick(ist, selectedTrainNo, speedMultiplier, simElapsedSec);
    }
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  requestAnimationFrame(animate);

  return {
    focusTrain,
    resetOverview,
    setSpeedMultiplier(val) {
      speedMultiplier = Number(val) || 1;
    },
    setVisibleTrains(numbersSet) {
      trainActors.forEach((a) => {
        a.group.visible = numbersSet.has(a.train.number);
      });
    },
  };
}
