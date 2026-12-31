// Free, unlimited public Indian Railways & OpenStreetMap-derived station coordinates
// Focused on Delhi NCR as the primary live 3D city map, with State -> City selector support.

export const STATES_AND_CITIES = {
  'Delhi': {
    cities: {
      'New Delhi (NCR)': {
        center: { lat: 28.635, lng: 77.225 },
        zoomScale: 240, // degrees to 3D world units
        stations: {
          NDLS: { code: 'NDLS', name: 'New Delhi', lat: 28.6429, lng: 77.2191 },
          DLI:  { code: 'DLI',  name: 'Old Delhi Jn', lat: 28.6619, lng: 77.2279 },
          NZM:  { code: 'NZM',  name: 'H. Nizamuddin', lat: 28.5889, lng: 77.2535 },
          ANVT: { code: 'ANVT', name: 'Anand Vihar Trm', lat: 28.6469, lng: 77.3160 },
          GZB:  { code: 'GZB',  name: 'Ghaziabad Jn', lat: 28.6519, lng: 77.4326 },
          FDB:  { code: 'FDB',  name: 'Faridabad', lat: 28.4089, lng: 77.3072 },
          DEC:  { code: 'DEC',  name: 'Delhi Cantt', lat: 28.6095, lng: 77.1157 },
          GGN:  { code: 'GGN',  name: 'Gurgaon', lat: 28.4894, lng: 77.0118 },
          SZM:  { code: 'SZM',  name: 'Subzi Mandi', lat: 28.6725, lng: 77.2020 },
          PNP:  { code: 'PNP',  name: 'Narela / North', lat: 28.7650, lng: 77.1450 },
        },
        // Yamuna river polyline through Delhi (lat, lng)
        waterway: [
          [28.78, 77.22], [28.72, 77.23], [28.66, 77.25],
          [28.61, 77.26], [28.56, 77.29], [28.49, 77.33], [28.40, 77.36],
        ],
        // Real Delhi rail corridor segments
        tracks: [
          ['PNP', 'SZM', 'DLI', 'NDLS', 'NZM', 'FDB'],
          ['DLI', 'ANVT', 'GZB'],
          ['NDLS', 'ANVT', 'GZB'],
          ['NZM', 'ANVT'],
          ['DLI', 'DEC', 'GGN'],
        ],
      },
    },
  },
};

// Real public-timetable trains operating through Delhi NCR corridors
export const DELHI_TRAINS = [
  {
    number: '12952',
    name: 'Mumbai Tejas Rajdhani',
    color: 0xf59e0b,
    speedKmh: 130,
    route: 'NDLS → BCT',
    path: ['NDLS', 'NZM', 'FDB'],
    // Real NDLS dep 16:55 IST; local NCR transit window modeled for continuous live demo
    depIST: '16:55',
    durMin: 28,
  },
  {
    number: '22436',
    name: 'Varanasi Vande Bharat',
    color: 0x38bdf8,
    speedKmh: 130,
    route: 'NDLS → BSB',
    path: ['NDLS', 'ANVT', 'GZB'],
    depIST: '06:00',
    durMin: 24,
  },
  {
    number: '12302',
    name: 'Howrah Rajdhani',
    color: 0xef4444,
    speedKmh: 130,
    route: 'NDLS → HWH',
    path: ['NDLS', 'ANVT', 'GZB'],
    depIST: '16:50',
    durMin: 26,
  },
  {
    number: '12002',
    name: 'Bhopal Shatabdi',
    color: 0x10b981,
    speedKmh: 140,
    route: 'NDLS → BPL',
    path: ['NDLS', 'NZM', 'FDB'],
    depIST: '06:00',
    durMin: 22,
  },
  {
    number: '12497',
    name: 'Shane Punjab Exp',
    color: 0xa78bfa,
    speedKmh: 110,
    route: 'NDLS → ASR',
    path: ['NDLS', 'DLI', 'SZM', 'PNP'],
    depIST: '06:40',
    durMin: 25,
  },
  {
    number: '12958',
    name: 'Swarna Rajdhani',
    color: 0xfbbf24,
    speedKmh: 120,
    route: 'ADI → NDLS',
    path: ['GGN', 'DEC', 'DLI', 'NDLS'],
    depIST: '07:05',
    durMin: 30,
  },
  {
    number: '12627',
    name: 'Karnataka Express',
    color: 0x34d399,
    speedKmh: 110,
    route: 'SBC → NDLS',
    path: ['FDB', 'NZM', 'NDLS'],
    depIST: '08:30',
    durMin: 28,
  },
  {
    number: '12418',
    name: 'Prayagraj Express',
    color: 0x60a5fa,
    speedKmh: 115,
    route: 'PRYJ → NDLS',
    path: ['GZB', 'ANVT', 'NDLS'],
    depIST: '06:35',
    durMin: 27,
  },
];

export function getISTTime() {
  const now = new Date();
  const text = now.toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const [h, m, s] = text.split(':').map(Number);
  const ms = now.getMilliseconds() / 1000;
  return {
    text: `${text} IST`,
    totalSeconds: h * 3600 + m * 60 + s,
    exactSeconds: h * 3600 + m * 60 + s + ms,
  };
}

/**
 * Projects real lat/lng coordinates to 3D world (x, z) centered on the city.
 */
export function projectGeo(lat, lng, center, scale) {
  const cosLat = Math.cos((center.lat * Math.PI) / 180);
  const x = (lng - center.lng) * cosLat * scale;
  const z = -(lat - center.lat) * scale;
  return { x, z };
}

/**
 * Computes deterministic real-time IST progress [0..1] along a Delhi corridor
 * so trains move continuously and smoothly on the 3D map.
 */
export function getTrainLiveState(train, istSeconds, speedMultiplier = 1, simElapsedSec = 0) {
  const [dh, dm] = train.depIST.split(':').map(Number);
  const depSec = dh * 3600 + dm * 60;
  const cycleSec = train.durMin * 60;
  const effectiveSec = istSeconds + simElapsedSec * Math.max(0, speedMultiplier - 1);
  const elapsed = ((effectiveSec - depSec) % cycleSec + cycleSec) % cycleSec;
  const t = elapsed / cycleSec;

  const segCount = train.path.length - 1;
  const scaled = t * segCount;
  const segIdx = Math.min(segCount - 1, Math.floor(scaled));
  const segFrac = scaled - segIdx;

  return {
    t,
    fromCode: train.path[segIdx],
    toCode: train.path[segIdx + 1],
    segIdx,
    segFrac,
    progressPct: Math.round(t * 100),
  };
}
