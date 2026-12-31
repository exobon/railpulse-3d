import { initRailScene } from './scene.js';
import { createRailDataAdapter } from './data/liveAdapter.js';
import { INDIA_OUTLINE, INDIA_STATIONS } from './data/indianCorridors.js';

const adapter = createRailDataAdapter(import.meta?.env?.VITE_RAIL_PROXY_URL || '');
let activeTrain = '12952';
let activeScenario = 'clear';
let searchQuery = '';
let liveSnapshot = adapter.getStaticStatus(activeTrain);

const canvas = document.getElementById('rail-canvas');
const telSpeed = document.getElementById('tel-speed');
const telEta = document.getElementById('tel-eta');
const telConf = document.getElementById('tel-conf');
const telHalt = document.getElementById('tel-halt');
const signalChip = document.getElementById('signal-chip');
const signalText = document.getElementById('signal-text');
const crossingReadout = document.getElementById('crossing-readout');
const dataSourceBadge = document.getElementById('data-source-badge');
const trainSelect = document.getElementById('train-select');
const proxyConfig = document.getElementById('proxy-config');
const proxyUrlInput = document.getElementById('proxy-url-input');
const btnToggleProxy = document.getElementById('btn-toggle-proxy');
const btnSaveProxy = document.getElementById('btn-save-proxy');
const btnAutoStop = document.getElementById('btn-autostop');
const speedSlider = document.getElementById('speed-slider');
const speedReadout = document.getElementById('speed-readout');
const istClockEl = document.getElementById('ist-clock');
const indiaMapSvg = document.getElementById('india-map-svg');
const mapSelectedBar = document.getElementById('map-selected-bar');
const trainSearch = document.getElementById('train-search');
const trackerList = document.getElementById('tracker-list');

let lastBoardingState = false;

const rail = initRailScene(canvas, {
  onTelemetry({ speed, signalState, crossingSecs, boarding }) {
    telSpeed.innerHTML = `${speed} <small>km/h</small>`;
    const baseDelay = liveSnapshot.delayMins;
    const speedAdjust = speed > 140 ? -3 : speed > 100 ? 0 : speed > 40 ? 11 : 24;
    const delayMins = Math.max(0, baseDelay + speedAdjust);
    const conf = speed > 120 ? liveSnapshot.confidence : Math.max(68, liveSnapshot.confidence - 8);

    telEta.innerHTML = `${liveSnapshot.eta} <small>+${delayMins}m</small>`;
    telConf.textContent = `${conf}%`;
    telHalt.innerHTML = `${liveSnapshot.nextHalt} <small>${liveSnapshot.platform}</small>`;

    signalText.textContent = signalState;
    signalChip.classList.toggle('caution', signalState !== 'CLEAR');

    crossingReadout.textContent =
      crossingSecs <= 3 ? 'Oncoming: Shatabdi · PASSING' : `Oncoming: Shatabdi · ${crossingSecs}s`;

    if (boarding !== lastBoardingState) {
      lastBoardingState = boarding;
      syncStationBoard(boarding ? 'BOARDING NOW' : `ON TRACK  ${conf}% CONF`, boarding ? '#f59e0b' : '#10b981');
    }
  },
});

function syncStationBoard(statusText, statusColor = '#10b981') {
  const corridor = adapter.getCorridor(activeTrain);
  rail.updateBoard({
    title: `${corridor.number}  ${corridor.from} → ${corridor.to}`,
    subtitle: `ETA ${liveSnapshot.eta}  ·  ${liveSnapshot.platform}  ·  ${liveSnapshot.speed} KM/H`,
    status: statusText || `IST LIVE  ${liveSnapshot.progressPct}%`,
    statusColor,
  });
}

function setWeatherUI(mode) {
  document.querySelectorAll('[data-weather]').forEach((b) => {
    b.classList.toggle('active', b.dataset.weather === mode);
  });
  rail.setWeather(mode);
}

// --- Lat/Lng → SVG projection for India corridor map ---
function project(lat, lng) {
  const minLng = 67.2;
  const maxLng = 97.6;
  const minLat = 7.4;
  const maxLat = 35.8;
  const x = ((lng - minLng) / (maxLng - minLng)) * 380 + 20;
  const y = ((maxLat - lat) / (maxLat - minLat)) * 420 + 20;
  return [x.toFixed(1), y.toFixed(1)];
}

function renderIndiaMapAndList() {
  const { istText, trains } = adapter.getAllLivePositions();
  if (istClockEl) istClockEl.textContent = istText;

  // Outline path
  const outlinePoints = INDIA_OUTLINE.map(([lat, lng]) => project(lat, lng).join(',')).join(' ');

  // Route polylines
  const routeLines = trains
    .map(({ corridor }) => {
      const isSelected = corridor.number === activeTrain;
      const pts = corridor.stops
        .map((s) => {
          const st = INDIA_STATIONS[s.code];
          return st ? project(st.lat, st.lng).join(',') : null;
        })
        .filter(Boolean)
        .join(' ');
      return `<polyline points="${pts}" fill="none" stroke="${
        isSelected ? '#f59e0b' : 'rgba(244,241,234,0.16)'
      }" stroke-width="${isSelected ? 2.8 : 1.1}" stroke-linecap="round" stroke-linejoin="round" />`;
    })
    .join('');

  // Major station hub markers for active train + key hubs
  const activeCorridor = adapter.getCorridor(activeTrain);
  const activeStopSet = new Set(activeCorridor.stops.map((s) => s.code));
  const hubCodes = new Set(['NDLS', 'BCT', 'HWH', 'MAS', 'SBC', 'SC', 'ADI', 'PNBE', ...activeStopSet]);
  const stationMarkers = Array.from(hubCodes)
    .map((code) => {
      const st = INDIA_STATIONS[code];
      if (!st) return '';
      const [x, y] = project(st.lat, st.lng);
      const isAct = activeStopSet.has(code);
      return `
        <g>
          <circle cx="${x}" cy="${y}" r="${isAct ? 3.5 : 2.1}" fill="${isAct ? '#f4f1ea' : 'rgba(244,241,234,0.4)'}" />
          <text x="${Number(x) + 5}" y="${Number(y) + 3}" fill="${
            isAct ? '#f4f1ea' : 'rgba(244,241,234,0.48)'
          }" font-size="${isAct ? 9.5 : 8}" font-family="JetBrains Mono, monospace">${code}</text>
        </g>`;
    })
    .join('');

  // Live train dots
  const trainDots = trains
    .map(({ corridor, pos }) => {
      const [x, y] = project(pos.lat, pos.lng);
      const isSel = corridor.number === activeTrain;
      return `
        <g class="map-train-dot" data-select-train="${corridor.number}">
          ${
            isSel
              ? `<circle cx="${x}" cy="${y}" r="11" fill="rgba(245,158,11,0.25)" />`
              : ''
          }
          <circle cx="${x}" cy="${y}" r="${isSel ? 5.8 : 4.1}" fill="${isSel ? '#f59e0b' : '#10b981'}" stroke="#080b10" stroke-width="1.5" />
          <title>${corridor.number} ${corridor.name} — ${pos.sectionLabel} (${pos.progressPct}%)</title>
        </g>`;
    })
    .join('');

  if (indiaMapSvg) {
    indiaMapSvg.innerHTML = `
      <polygon points="${outlinePoints}" fill="rgba(22,30,43,0.72)" stroke="rgba(244,241,234,0.22)" stroke-width="1.2" />
      ${routeLines}
      ${stationMarkers}
      ${trainDots}
    `;
    indiaMapSvg.querySelectorAll('[data-select-train]').forEach((el) => {
      el.addEventListener('click', () => {
        trainSelect.value = el.dataset.selectTrain;
        refreshTrainData(el.dataset.selectTrain);
      });
    });
  }

  // Selected train bar under the map
  const activeEntry = trains.find((t) => t.corridor.number === activeTrain) || trains[0];
  if (mapSelectedBar && activeEntry) {
    const { corridor, pos } = activeEntry;
    mapSelectedBar.innerHTML = `
      <div><span class="map-stat-label">SECTION</span><span class="map-stat-val">${pos.sectionLabel}</span></div>
      <div><span class="map-stat-label">PROGRESS</span><span class="map-stat-val">${pos.kmCovered}/${corridor.totalKm} km (${pos.progressPct}%)</span></div>
      <div><span class="map-stat-label">NEXT HALT</span><span class="map-stat-val">${pos.nextHalt} · ${pos.nextEta}</span></div>
      <div><span class="map-stat-label">EST. GPS</span><span class="map-stat-val">${pos.lat.toFixed(2)}, ${pos.lng.toFixed(2)}</span></div>
    `;
  }

  // Searchable live train list
  if (trackerList) {
    const q = searchQuery.trim().toLowerCase();
    const filtered = trains.filter(({ corridor, pos }) => {
      if (!q) return true;
      return (
        corridor.number.includes(q) ||
        corridor.name.toLowerCase().includes(q) ||
        corridor.from.toLowerCase().includes(q) ||
        corridor.to.toLowerCase().includes(q) ||
        corridor.stops.some((s) => s.code.toLowerCase().includes(q) || (INDIA_STATIONS[s.code]?.name || '').toLowerCase().includes(q)) ||
        pos.sectionLabel.toLowerCase().includes(q)
      );
    });

    trackerList.innerHTML =
      filtered.length === 0
        ? `<p class="mono-small" style="padding:1rem;text-align:center;">No matching train found. Try 12952, Vande, HWH, or MAS.</p>`
        : filtered
            .map(
              ({ corridor, pos }) => `
            <button type="button" class="train-row ${corridor.number === activeTrain ? 'active' : ''}" data-list-train="${corridor.number}">
              <div class="train-row-top">
                <span class="train-row-name">${corridor.number} · ${corridor.name}</span>
                <span class="mono-small accent-text">${pos.progressPct}%</span>
              </div>
              <div class="train-row-sub">
                <span>${pos.sectionLabel} · ${pos.speedKmh} km/h</span>
                <span>Next: ${pos.nextHalt} ${pos.nextEta}</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${pos.progressPct}%"></div>
              </div>
            </button>`
            )
            .join('');

    trackerList.querySelectorAll('[data-list-train]').forEach((btn) => {
      btn.addEventListener('click', () => {
        trainSelect.value = btn.dataset.listTrain;
        refreshTrainData(btn.dataset.listTrain);
      });
    });
  }
}

async function refreshTrainData(trainNo) {
  activeTrain = trainNo;
  const corridor = adapter.getCorridor(trainNo);
  dataSourceBadge.textContent = adapter.getProxyUrl() ? 'SYNCING...' : 'PUBLIC IST LIVE';
  liveSnapshot = await adapter.fetchLiveStatus(trainNo);

  dataSourceBadge.textContent = liveSnapshot.cached ? `${liveSnapshot.source} · CACHED` : liveSnapshot.source;
  speedSlider.value = liveSnapshot.speed;
  speedReadout.textContent = `${liveSnapshot.speed} km/h`;
  rail.setSpeed(liveSnapshot.speed);

  document.getElementById('predict-from').textContent = corridor.from;
  document.getElementById('predict-to').textContent = corridor.to;
  document.getElementById('predict-route-label').textContent = corridor.routeLabel;
  syncStationBoard();
  renderScenario(activeScenario);
  renderIndiaMapAndList();
}

trainSelect.addEventListener('change', () => {
  refreshTrainData(trainSelect.value);
});

trainSearch?.addEventListener('input', () => {
  searchQuery = trainSearch.value;
  renderIndiaMapAndList();
});

btnToggleProxy.addEventListener('click', () => {
  proxyConfig.hidden = !proxyConfig.hidden;
  if (!proxyConfig.hidden) {
    proxyUrlInput.value = adapter.getProxyUrl();
    proxyUrlInput.focus();
  }
});

btnSaveProxy.addEventListener('click', async () => {
  adapter.setProxyUrl(proxyUrlInput.value);
  await refreshTrainData(activeTrain);
  proxyConfig.hidden = true;
});

// Sticky navbar blur on scroll
const topbar = document.getElementById('topbar');
window.addEventListener('scroll', () => {
  topbar.classList.toggle('scrolled', window.scrollY > 40);
});

// Camera mode presets
document.querySelectorAll('[data-cam]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-cam]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    rail.setCameraMode(btn.dataset.cam);
  });
});

// Lighting mood presets
document.querySelectorAll('[data-mood]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-mood]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    rail.setMood(btn.dataset.mood);
  });
});

// Weather mode presets
document.querySelectorAll('[data-weather]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setWeatherUI(btn.dataset.weather);
  });
});

// Auto-Stop at station canopy toggle
let autoStopEnabled = false;
btnAutoStop.addEventListener('click', () => {
  autoStopEnabled = !autoStopEnabled;
  btnAutoStop.setAttribute('aria-pressed', String(autoStopEnabled));
  btnAutoStop.textContent = autoStopEnabled ? 'Auto-Stop: ON' : 'Auto-Stop';
  rail.setAutoStop(autoStopEnabled);
});

// Speed throttle slider
speedSlider.addEventListener('input', () => {
  const val = speedSlider.value;
  speedReadout.textContent = `${val} km/h`;
  rail.setSpeed(val);
});

// Toggle 3D predictive network arcs
const toggleArcsBtn = document.getElementById('btn-toggle-arcs');
let arcsVisible = true;
toggleArcsBtn.addEventListener('click', () => {
  arcsVisible = !arcsVisible;
  toggleArcsBtn.setAttribute('aria-pressed', String(arcsVisible));
  rail.setArcsVisible(arcsVisible);
});

// Focus train CTA button
document.getElementById('btn-focus-train').addEventListener('click', () => {
  document.querySelectorAll('[data-cam]').forEach((b) => b.classList.toggle('active', b.dataset.cam === 'trackside'));
  rail.setCameraMode('trackside');
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// --- Section 2: Predictive Skill Interactive Timeline ---
const timelineGrid = document.getElementById('timeline-grid');
const predictInsight = document.getElementById('predict-insight');

function renderScenario(key) {
  activeScenario = key;
  const corridor = adapter.getCorridor(activeTrain);
  const data = corridor.scenarios[key] || corridor.scenarios.clear;

  timelineGrid.innerHTML = data.stops
    .map(
      (s) => `
      <div class="station-node ${s.level === 'risk' ? 'critical' : s.level === 'warn' ? 'delayed' : ''}">
        <div class="station-code">${s.code}</div>
        <div class="station-name">${s.name}</div>
        <div class="eta-pair">
          <span class="eta-official">Sched ${s.off}</span>
          <span class="eta-ai">AI ${s.ai}</span>
        </div>
        <div class="eta-delta ${s.level}">${s.delta}</div>
      </div>`
    )
    .join('');

  predictInsight.innerHTML = `
    <span>${data.insight}</span>
    <span class="mono-small accent-text">${data.badge}</span>
  `;
}

document.querySelectorAll('[data-scenario]').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('[data-scenario]').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    renderScenario(tab.dataset.scenario);
    if (tab.dataset.scenario === 'fog') {
      setWeatherUI('fog');
    } else if (tab.dataset.scenario === 'clear') {
      setWeatherUI('clear');
    }
  });
});

refreshTrainData(activeTrain);
// Keep IST clock & live train map positions smoothly updated every second
setInterval(renderIndiaMapAndList, 1000);

// --- Section 3: Custom Alerts Preview + Web Audio Chime ---
const ALERT_MESSAGES = {
  wake: {
    tag: 'WAKE-UP RULE · 20:55',
    time: '40m before AI ETA',
    text: '12952 is running +38m late in fog. Your alarm moved automatically from 20:50 → 21:28 so you can keep sleeping.',
  },
  platform: {
    tag: 'PLATFORM SHIFT · 21:14',
    time: 'Kota Jn',
    text: 'Arrival switched from PF 1 → PF 2. Coach B4 is now 4th from the rear engine—use south footbridge.',
  },
  connection: {
    tag: 'CONNECTION GUARD · 06:40',
    time: 'NDLS Interchange',
    text: 'Inbound delay cut your transfer buffer to 18 mins. Recommend holding on 12045 (11:15) instead of 12011.',
  },
};

const notifStack = document.getElementById('notif-stack');
function renderAlerts() {
  const checked = {};
  document.querySelectorAll('[data-rule]').forEach((input) => {
    checked[input.dataset.rule] = input.checked;
  });

  notifStack.innerHTML = Object.entries(ALERT_MESSAGES)
    .map(
      ([key, msg]) => `
      <div class="notif-item ${checked[key] ? '' : 'off'}">
        <div class="notif-meta">
          <span>${msg.tag}</span>
          <span>${msg.time}</span>
        </div>
        <p>${msg.text}</p>
      </div>`
    )
    .join('');
}

document.querySelectorAll('[data-rule]').forEach((input) => {
  input.addEventListener('change', renderAlerts);
});
renderAlerts();

document.getElementById('btn-test-chime').addEventListener('click', () => {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const notes = [523.25, 659.25, 783.99];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const t0 = ctx.currentTime + i * 0.16;
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.exponentialRampToValueAtTime(0.09, t0 + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.5);
  });
});

// --- Section 4: Connected Train Bottleneck Solver ---
const btnApplySwap = document.getElementById('btn-apply-swap');
const bufferVal = document.getElementById('buffer-val');
const bufferStatus = document.getElementById('buffer-status');
const leg2Name = document.getElementById('leg2-name');
const leg2Meta = document.getElementById('leg2-meta');
const leg2Fill = document.getElementById('leg2-fill');
const leg2Note = document.getElementById('leg2-note');
const solverSummary = document.getElementById('solver-summary');

let swapped = false;
btnApplySwap.addEventListener('click', () => {
  swapped = !swapped;
  if (swapped) {
    bufferVal.textContent = '1h 31m';
    bufferStatus.textContent = 'SAFE · 96%';
    bufferStatus.className = 'buffer-status safe';
    leg2Name.textContent = '12045 · Chandigarh Shatabdi';
    leg2Meta.innerHTML = 'Scheduled departure <strong>11:15</strong> · Boarding cutoff <strong>11:05</strong>';
    leg2Fill.style.width = '94%';
    leg2Note.textContent = '96% safe transfer probability over last 90 days';
    solverSummary.innerHTML = 'Optimized! <strong>12045 (11:15)</strong> absorbs typical Mathura–Agra fog delays with 47 mins to spare.';
    btnApplySwap.textContent = 'Revert to Original';
  } else {
    bufferVal.textContent = '18m';
    bufferStatus.textContent = 'HIGH RISK';
    bufferStatus.className = 'buffer-status risk';
    leg2Name.textContent = '12011 · Kalka Shatabdi';
    leg2Meta.innerHTML = 'Scheduled departure <strong>09:40</strong> · Boarding cutoff <strong>09:32</strong>';
    leg2Fill.style.width = '28%';
    leg2Note.textContent = '73% chance of missed connection during peak season';
    solverSummary.innerHTML = 'Switching Leg 2 to <strong>12045 · Chandigarh Shatabdi (11:15)</strong> raises your safe transfer probability from <strong>27% → 96%</strong> using historical delay overlap data.';
    btnApplySwap.textContent = 'Apply Safer Connection';
  }
});

// --- Waitlist form mockup ---
document.getElementById('waitlist-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const email = document.getElementById('waitlist-email').value.trim();
  document.getElementById('form-feedback').textContent = `Demo recorded for ${email} — RailPulse AI concept ready.`;
  e.target.reset();
});
