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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070a10);
  scene.fog = new THREE.FogExp2(0x070a10, 0.0042);

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 500);
  camera.position.set(0, 68, 76);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minDistance = 14;
  controls.maxDistance = 175;
  controls.target.set(0, 0, 0);

  // Lighting
  scene.add(new THREE.HemisphereLight(0x7ca2d6, 0x141922, 1.05));
  const dirLight = new THREE.DirectionalLight(0xffdfb8, 1.7);
  dirLight.position.set(55, 85, 45);
  scene.add(dirLight);

  // Ground Map Base
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(210, 64),
    new THREE.MeshStandardMaterial({ color: 0x0d121b, roughness: 0.95, metalness: 0.05 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.15;
  scene.add(ground);

  // Subtle radial city grid rings centered on New Delhi
  const grid = new THREE.PolarGridHelper(135, 16, 8, 64, 0x1f2a3a, 0x141c28);
  grid.position.y = -0.08;
  scene.add(grid);

  const cityCfg = STATES_AND_CITIES['Delhi'].cities['New Delhi (NCR)'];
  const { center, zoomScale, stations, waterway, tracks } = cityCfg;

  // Map Station World Positions
  const stationPositions = {};
  Object.values(stations).forEach((st) => {
    const { x, z } = projectGeo(st.lat, st.lng, center, zoomScale);
    stationPositions[st.code] = new THREE.Vector3(x, 0.25, z);
  });

  // Stylized urban blocks around Delhi NCR hubs
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x151d29, roughness: 0.85, metalness: 0.1 });
  const cityBlocks = new THREE.Group();
  Object.values(stationPositions).forEach((sp) => {
    for (let i = 0; i < 14; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 2.6 + Math.random() * 7.5;
      const w = 0.8 + Math.random() * 2.0;
      const h = 0.6 + Math.random() * 3.8;
      const d = 0.8 + Math.random() * 2.0;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), blockMat);
      b.position.set(sp.x + Math.cos(ang) * dist, h * 0.5 - 0.1, sp.z + Math.sin(ang) * dist);
      cityBlocks.add(b);
    }
  });
  scene.add(cityBlocks);

  // Yamuna River Ribbon
  const riverPts = waterway.map(([lat, lng]) => {
    const { x, z } = projectGeo(lat, lng, center, zoomScale);
    return new THREE.Vector3(x, -0.04, z);
  });
  const riverCurve = new THREE.CatmullRomCurve3(riverPts);
  const riverMesh = new THREE.Mesh(
    new THREE.TubeGeometry(riverCurve, 48, 1.35, 6, false),
    new THREE.MeshStandardMaterial({ color: 0x12324d, roughness: 0.25, metalness: 0.35 })
  );
  riverMesh.scale.y = 0.12;
  scene.add(riverMesh);

  // Real Delhi Railway Track Corridors
  const trackBedMat = new THREE.MeshStandardMaterial({ color: 0x262f3d, roughness: 0.85 });
  const trackGlowMat = new THREE.MeshBasicMaterial({ color: 0x4b5c74 });

  tracks.forEach((codes) => {
    const pts = codes.map((c) => stationPositions[c]).filter(Boolean);
    if (pts.length < 2) return;
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.25);
    const bed = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.38, 6, false), trackBedMat);
    bed.scale.y = 0.35;
    const rail = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.11, 5, false), trackGlowMat);
    rail.position.y = 0.12;
    scene.add(bed, rail);
  });

  // Station Beacons + Code Labels
  Object.values(stations).forEach((st) => {
    const pos = stationPositions[st.code];
    const isHub = st.code === 'NDLS' || st.code === 'NZM' || st.code === 'DLI' || st.code === 'ANVT';
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(isHub ? 0.65 : 0.42, isHub ? 0.65 : 0.42, 0.5, 16),
      new THREE.MeshStandardMaterial({
        color: isHub ? 0xf59e0b : 0x64748b,
        emissive: isHub ? 0xf59e0b : 0x334155,
        emissiveIntensity: isHub ? 0.55 : 0.25,
      })
    );
    pin.position.set(pos.x, 0.25, pos.z);
    scene.add(pin);

    const lbl = createLabelSprite(st.code, isHub ? '#f59e0b' : 'rgba(244,241,234,0.35)', isHub ? 0.95 : 0.78);
    lbl.position.set(pos.x, 2.35, pos.z);
    scene.add(lbl);
  });

  // Build Live 3D Trains
  const trainActors = [];
  const pickTargets = [];

  DELHI_TRAINS.forEach((train) => {
    const pts = train.path.map((c) => stationPositions[c]).filter(Boolean);
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);

    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: train.color,
      emissive: train.color,
      emissiveIntensity: 0.32,
      roughness: 0.3,
      metalness: 0.4,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f1520, roughness: 0.4 });

    // 3-unit articulated mini-express consist
    const lead = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.85, 2.1), bodyMat);
    lead.position.y = 0.62;
    lead.userData.trainNumber = train.number;

    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.55), darkMat);
    cab.position.set(0, 0.78, 0.86);

    const coach1 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.8, 1.9), bodyMat);
    coach1.position.set(0, 0.6, -2.25);
    coach1.userData.trainNumber = train.number;

    const coach2 = coach1.clone();
    coach2.position.z = -4.35;
    coach2.userData.trainNumber = train.number;

    const noseGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
    );
    noseGlow.position.set(0, 0.55, 1.12);

    const badge = createLabelSprite(train.number, `#${train.color.toString(16).padStart(6, '0')}`, 0.76);
    badge.position.set(0, 2.45, -1.2);

    const pulseRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.55, 24),
      new THREE.MeshBasicMaterial({ color: train.color, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
    );
    pulseRing.rotation.x = -Math.PI * 0.5;
    pulseRing.position.set(0, 0.16, -1.2);

    group.add(lead, cab, coach1, coach2, noseGlow, badge, pulseRing);
    scene.add(group);

    pickTargets.push(lead, coach1, coach2);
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
      desiredCam.copy(actor.group.position).add(new THREE.Vector3(16, 22, 24));
    }
    if (onSelectTrain) onSelectTrain(trainNo);
  }

  function resetOverview() {
    selectedTrainNo = null;
    followMode = false;
    desiredTarget.set(0, 0, 0);
    desiredCam.set(0, 68, 76);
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
        desiredCam.copy(actor.group.position).add(new THREE.Vector3(15, 20, 22));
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
