import { initCityRailMap } from './mapScene.js';
import { DELHI_TRAINS, STATES_AND_CITIES, getTrainLiveState } from './data/delhiMapData.js';

const canvas = document.getElementById('map-canvas');
const stateSelect = document.getElementById('state-select');
const citySelect = document.getElementById('city-select');
const trainSearch = document.getElementById('train-search');
const searchDropdown = document.getElementById('search-dropdown');
const istClock = document.getElementById('ist-clock');
const trainPill = document.getElementById('train-pill');
const pillTitle = document.getElementById('pill-title');
const pillRoute = document.getElementById('pill-route');
const pillSection = document.getElementById('pill-section');
const pillSpeed = document.getElementById('pill-speed');
const pillPct = document.getElementById('pill-pct');
const pillClose = document.getElementById('pill-close');

const speedModeBtn = document.getElementById('btn-speed-mode');
let currentSelected = null;
let speedMode = 25;

function updatePill(trainNo, exactSeconds, simElapsedSec) {
  if (!trainNo) {
    trainPill.hidden = true;
    return;
  }
  const train = DELHI_TRAINS.find((t) => t.number === trainNo);
  if (!train) return;
  const st = getTrainLiveState(train, exactSeconds, speedMode, simElapsedSec);
  trainPill.hidden = false;
  pillTitle.textContent = `${train.number} · ${train.name}`;
  pillRoute.textContent = train.route;
  pillSection.textContent = `${st.fromCode} → ${st.toCode}`;
  pillSpeed.textContent = `${train.speedKmh} km/h`;
  pillPct.textContent = `${st.progressPct}%`;
}

const map = initCityRailMap(canvas, {
  onSelectTrain(trainNo) {
    currentSelected = trainNo;
    searchDropdown.hidden = true;
  },
  onTick(ist, selectedNo, mult, simElapsedSec) {
    istClock.textContent = ist.text;
    if (selectedNo) {
      currentSelected = selectedNo;
      updatePill(selectedNo, ist.exactSeconds, simElapsedSec);
    }
  },
});

speedModeBtn.addEventListener('click', () => {
  speedMode = speedMode === 25 ? 1 : 25;
  speedModeBtn.textContent = speedMode === 25 ? '25× LIVE' : '1× REAL';
  map.setSpeedMultiplier(speedMode);
});

function populateCities(stateKey) {
  const cities = Object.keys(STATES_AND_CITIES[stateKey]?.cities || {});
  citySelect.innerHTML = cities.map((c) => `<option value="${c}">${c}</option>`).join('');
}

stateSelect.addEventListener('change', () => {
  populateCities(stateSelect.value);
});

function renderDropdown(query) {
  const q = query.trim().toLowerCase();
  const matches = DELHI_TRAINS.filter(
    (t) =>
      !q ||
      t.number.includes(q) ||
      t.name.toLowerCase().includes(q) ||
      t.route.toLowerCase().includes(q) ||
      t.path.some((p) => p.toLowerCase().includes(q))
  );

  map.setVisibleTrains(new Set(matches.map((m) => m.number)));

  if (matches.length === 0) {
    searchDropdown.innerHTML = `<div class="dd-item"><span>No train found</span></div>`;
  } else {
    searchDropdown.innerHTML = matches
      .map(
        (t) => `
        <button type="button" class="dd-item" data-pick="${t.number}">
          <span>${t.number} · ${t.name}</span>
          <span class="dd-meta">${t.route}</span>
        </button>`
      )
      .join('');
  }

  searchDropdown.hidden = false;
  searchDropdown.querySelectorAll('[data-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const num = btn.dataset.pick;
      trainSearch.value = `${num}`;
      searchDropdown.hidden = true;
      map.focusTrain(num);
    });
  });
}

trainSearch.addEventListener('focus', () => renderDropdown(trainSearch.value));
trainSearch.addEventListener('input', () => renderDropdown(trainSearch.value));

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-input-wrap')) {
    searchDropdown.hidden = true;
  }
});

pillClose.addEventListener('click', () => {
  currentSelected = null;
  trainPill.hidden = true;
  trainSearch.value = '';
  map.setVisibleTrains(new Set(DELHI_TRAINS.map((t) => t.number)));
  map.resetOverview();
});
