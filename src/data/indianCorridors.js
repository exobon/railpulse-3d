// Real public-data-style Indian Railways station coordinates & timetable dataset
// (Unlimited offline use, zero API keys required).
// Live position is computed via real-time IST (Asia/Kolkata) schedule interpolation.
// For live delay overrides, attach an optional RailRadar / RailCore backend proxy.

export const INDIA_STATIONS = {
  NDLS: { code: 'NDLS', name: 'New Delhi', lat: 28.6429, lng: 77.2191, zone: 'NR' },
  ASR: { code: 'ASR', name: 'Amritsar Jn', lat: 31.6331, lng: 74.8671, zone: 'NR' },
  LDH: { code: 'LDH', name: 'Ludhiana Jn', lat: 30.9124, lng: 75.8477, zone: 'NR' },
  JP: { code: 'JP', name: 'Jaipur Jn', lat: 26.9196, lng: 75.7878, zone: 'NWR' },
  MTJ: { code: 'MTJ', name: 'Mathura Jn', lat: 27.4761, lng: 77.6745, zone: 'NCR' },
  AGC: { code: 'AGC', name: 'Agra Cantt', lat: 27.1578, lng: 77.9901, zone: 'NCR' },
  GWL: { code: 'GWL', name: 'Gwalior Jn', lat: 26.2165, lng: 78.1828, zone: 'NCR' },
  VGLJ: { code: 'VGLJ', name: 'Jhansi Jn', lat: 25.4426, lng: 78.5567, zone: 'NCR' },
  CNB: { code: 'CNB', name: 'Kanpur Central', lat: 26.4539, lng: 80.3511, zone: 'NCR' },
  LKO: { code: 'LKO', name: 'Lucknow NR', lat: 26.8318, lng: 80.9191, zone: 'NR' },
  PRYJ: { code: 'PRYJ', name: 'Prayagraj Jn', lat: 25.4484, lng: 81.8300, zone: 'NCR' },
  BSB: { code: 'BSB', name: 'Varanasi Jn', lat: 25.3268, lng: 82.9862, zone: 'NR' },
  DDU: { code: 'DDU', name: 'Pt. DD Upadhyaya', lat: 25.2804, lng: 83.1165, zone: 'ECR' },
  PNBE: { code: 'PNBE', name: 'Patna Jn', lat: 25.6033, lng: 85.1376, zone: 'ECR' },
  HWH: { code: 'HWH', name: 'Howrah Jn', lat: 22.5839, lng: 88.3426, zone: 'ER' },
  KOTA: { code: 'KOTA', name: 'Kota Jn', lat: 25.2233, lng: 75.8810, zone: 'WCR' },
  RTM: { code: 'RTM', name: 'Ratlam Jn', lat: 23.3418, lng: 75.0493, zone: 'WR' },
  ADI: { code: 'ADI', name: 'Ahmedabad Jn', lat: 23.0268, lng: 72.6009, zone: 'WR' },
  BRC: { code: 'BRC', name: 'Vadodara Jn', lat: 22.3106, lng: 73.1806, zone: 'WR' },
  ST: { code: 'ST', name: 'Surat', lat: 21.2051, lng: 72.8407, zone: 'WR' },
  BCT: { code: 'BCT', name: 'Mumbai Central', lat: 18.9696, lng: 72.8194, zone: 'WR' },
  CSMT: { code: 'CSMT', name: 'Mumbai CSMT', lat: 18.9398, lng: 72.8355, zone: 'CR' },
  PUNE: { code: 'PUNE', name: 'Pune Jn', lat: 18.5289, lng: 73.8744, zone: 'CR' },
  BPL: { code: 'BPL', name: 'Bhopal Jn', lat: 23.2673, lng: 77.4125, zone: 'WCR' },
  NGP: { code: 'NGP', name: 'Nagpur Jn', lat: 21.1528, lng: 79.0888, zone: 'CR' },
  SC: { code: 'SC', name: 'Secunderabad Jn', lat: 17.4344, lng: 78.5015, zone: 'SCR' },
  BZA: { code: 'BZA', name: 'Vijayawada Jn', lat: 16.5186, lng: 80.6199, zone: 'SCR' },
  VSKP: { code: 'VSKP', name: 'Visakhapatnam', lat: 17.7222, lng: 83.2896, zone: 'ECoR' },
  SBC: { code: 'SBC', name: 'KSR Bengaluru', lat: 12.9784, lng: 77.5696, zone: 'SWR' },
  MAS: { code: 'MAS', name: 'Chennai Central', lat: 13.0827, lng: 80.2755, zone: 'SR' },
};

// Simplified India mainland outline [lat, lng] for the interactive SVG corridor map
export const INDIA_OUTLINE = [
  [35.0, 74.5], [34.2, 77.8], [32.5, 79.2], [30.4, 80.5], [29.0, 80.2],
  [28.1, 82.0], [27.0, 84.8], [26.8, 88.0], [27.8, 89.2], [26.6, 89.8],
  [27.2, 92.2], [28.2, 94.8], [27.6, 97.1], [25.6, 95.4], [24.2, 94.5],
  [22.4, 93.0], [23.5, 92.1], [22.0, 91.2], [22.5, 89.2], [21.6, 88.1],
  [21.5, 87.1], [20.1, 86.3], [19.0, 84.8], [17.7, 83.3], [16.5, 82.2],
  [15.6, 80.2], [13.1, 80.3], [10.4, 79.9], [8.1, 77.5], [8.5, 76.9],
  [10.0, 76.2], [12.9, 74.8], [15.4, 73.8], [18.9, 72.8], [21.0, 72.6],
  [20.8, 70.9], [22.2, 69.0], [23.6, 68.4], [24.4, 71.0], [26.8, 69.8],
  [28.5, 71.2], [30.0, 73.6], [31.6, 74.5], [33.2, 74.1], [35.0, 74.5],
];

function makeScenarios(baseDelay, stops, noteClear, noteFog, noteCong) {
  const fmtOff = (t) => t;
  const addMins = (hhmm, mins) => {
    const [h, m] = hhmm.split(':').map(Number);
    const total = (h * 60 + m + mins + 1440) % 1440;
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  };
  const pick = stops.length >= 4
    ? [stops[0], stops[Math.floor((stops.length - 1) / 3)], stops[Math.floor((2 * (stops.length - 1)) / 3)], stops[stops.length - 1]]
    : stops;

  return {
    clear: {
      insight: noteClear,
      badge: `LOW DELAY RISK · +${baseDelay}m MAX`,
      stops: pick.map((s, idx) => {
        const d = idx === 0 ? 0 : Math.max(0, Math.round(baseDelay * (idx / (pick.length - 1))));
        return {
          code: s.code,
          name: INDIA_STATIONS[s.code]?.name || s.code,
          off: fmtOff(s.time),
          ai: addMins(s.time, d),
          delta: d === 0 ? 'On time' : `+${d}m predicted`,
          level: d >= 15 ? 'warn' : 'ok',
        };
      }),
    },
    fog: {
      insight: noteFog,
      badge: `FOG BELT ACTIVE · +${baseDelay + 42}m`,
      stops: pick.map((s, idx) => {
        const d = idx === 0 ? 0 : Math.round((baseDelay + 42) * (idx === pick.length - 1 ? 0.85 : idx / (pick.length - 1)));
        return {
          code: s.code,
          name: INDIA_STATIONS[s.code]?.name || s.code,
          off: fmtOff(s.time),
          ai: addMins(s.time, d),
          delta: d === 0 ? 'On time' : `+${d}m fog slow`,
          level: d >= 35 ? 'risk' : d >= 15 ? 'warn' : 'ok',
        };
      }),
    },
    congestion: {
      insight: noteCong,
      badge: `CROSSING QUEUE · +${baseDelay + 22}m`,
      stops: pick.map((s, idx) => {
        const d = idx === 0 ? 0 : Math.round((baseDelay + 22) * (idx / (pick.length - 1)));
        return {
          code: s.code,
          name: INDIA_STATIONS[s.code]?.name || s.code,
          off: fmtOff(s.time),
          ai: addMins(s.time, d),
          delta: d === 0 ? 'On time' : `+${d}m loop wait`,
          level: d >= 28 ? 'risk' : d >= 12 ? 'warn' : 'ok',
        };
      }),
    },
  };
}

const RAW_TRAINS = [
  {
    number: '12952',
    name: 'Mumbai Tejas Rajdhani',
    shortName: 'Rajdhani Exp',
    from: 'NDLS',
    to: 'BCT',
    cruiseSpeed: 130,
    platform: 'PF 2',
    baseDelay: 7,
    confidence: 94,
    totalKm: 1384,
    stops: [
      { code: 'NDLS', day: 0, time: '16:55', km: 0 },
      { code: 'KOTA', day: 0, time: '21:30', km: 465 },
      { code: 'RTM', day: 1, time: '00:25', km: 732 },
      { code: 'BRC', day: 1, time: '03:40', km: 992 },
      { code: 'ST', day: 1, time: '05:15', km: 1121 },
      { code: 'BCT', day: 1, time: '08:35', km: 1384 },
    ],
  },
  {
    number: '22436',
    name: 'Varanasi Vande Bharat',
    shortName: 'Vande Bharat',
    from: 'NDLS',
    to: 'BSB',
    cruiseSpeed: 130,
    platform: 'PF 16',
    baseDelay: 4,
    confidence: 96,
    totalKm: 759,
    stops: [
      { code: 'NDLS', day: 0, time: '06:00', km: 0 },
      { code: 'CNB', day: 0, time: '10:08', km: 440 },
      { code: 'PRYJ', day: 0, time: '12:08', km: 634 },
      { code: 'BSB', day: 0, time: '14:00', km: 759 },
    ],
  },
  {
    number: '12302',
    name: 'Howrah Rajdhani Express',
    shortName: 'Howrah Rajdhani',
    from: 'NDLS',
    to: 'HWH',
    cruiseSpeed: 130,
    platform: 'PF 9',
    baseDelay: 9,
    confidence: 92,
    totalKm: 1451,
    stops: [
      { code: 'NDLS', day: 0, time: '16:50', km: 0 },
      { code: 'CNB', day: 0, time: '21:32', km: 440 },
      { code: 'PRYJ', day: 0, time: '23:43', km: 634 },
      { code: 'DDU', day: 1, time: '01:55', km: 787 },
      { code: 'PNBE', day: 1, time: '04:40', km: 999 },
      { code: 'HWH', day: 1, time: '09:55', km: 1451 },
    ],
  },
  {
    number: '12627',
    name: 'Karnataka Express',
    shortName: 'Karnataka Exp',
    from: 'SBC',
    to: 'NDLS',
    cruiseSpeed: 110,
    platform: 'PF 4',
    baseDelay: 22,
    confidence: 83,
    totalKm: 2403,
    stops: [
      { code: 'SBC', day: 0, time: '19:20', km: 0 },
      { code: 'SC', day: 1, time: '06:50', km: 660 },
      { code: 'NGP', day: 1, time: '15:30', km: 1240 },
      { code: 'BPL', day: 1, time: '23:15', km: 1698 },
      { code: 'VGLJ', day: 2, time: '03:05', km: 1991 },
      { code: 'AGC', day: 2, time: '06:10', km: 2208 },
      { code: 'NDLS', day: 2, time: '09:00', km: 2403 },
    ],
  },
  {
    number: '12002',
    name: 'Bhopal Shatabdi Express',
    shortName: 'Bhopal Shatabdi',
    from: 'NDLS',
    to: 'BPL',
    cruiseSpeed: 150,
    platform: 'PF 1',
    baseDelay: 5,
    confidence: 95,
    totalKm: 707,
    stops: [
      { code: 'NDLS', day: 0, time: '06:00', km: 0 },
      { code: 'MTJ', day: 0, time: '07:20', km: 141 },
      { code: 'AGC', day: 0, time: '07:57', km: 195 },
      { code: 'GWL', day: 0, time: '09:23', km: 313 },
      { code: 'VGLJ', day: 0, time: '10:45', km: 411 },
      { code: 'BPL', day: 0, time: '14:40', km: 707 },
    ],
  },
  {
    number: '12958',
    name: 'Swarna Jayanti Rajdhani',
    shortName: 'Swarna Rajdhani',
    from: 'ADI',
    to: 'NDLS',
    cruiseSpeed: 130,
    platform: 'PF 3',
    baseDelay: 8,
    confidence: 93,
    totalKm: 934,
    stops: [
      { code: 'ADI', day: 0, time: '19:05', km: 0 },
      { code: 'JP', day: 1, time: '02:45', km: 626 },
      { code: 'NDLS', day: 1, time: '07:30', km: 934 },
    ],
  },
  {
    number: '12840',
    name: 'Chennai–Howrah Mail',
    shortName: 'Howrah Mail',
    from: 'MAS',
    to: 'HWH',
    cruiseSpeed: 105,
    platform: 'PF 6',
    baseDelay: 18,
    confidence: 86,
    totalKm: 1662,
    stops: [
      { code: 'MAS', day: 0, time: '19:00', km: 0 },
      { code: 'BZA', day: 1, time: '02:05', km: 431 },
      { code: 'VSKP', day: 1, time: '08:15', km: 781 },
      { code: 'HWH', day: 1, time: '22:50', km: 1662 },
    ],
  },
  {
    number: '12724',
    name: 'Telangana Express',
    shortName: 'Telangana Exp',
    from: 'NDLS',
    to: 'SC',
    cruiseSpeed: 115,
    platform: 'PF 5',
    baseDelay: 14,
    confidence: 89,
    totalKm: 1668,
    stops: [
      { code: 'NDLS', day: 0, time: '16:00', km: 0 },
      { code: 'AGC', day: 0, time: '18:05', km: 195 },
      { code: 'GWL', day: 0, time: '19:50', km: 313 },
      { code: 'BPL', day: 1, time: '01:25', km: 707 },
      { code: 'NGP', day: 1, time: '07:20', km: 1096 },
      { code: 'SC', day: 1, time: '17:00', km: 1668 },
    ],
  },
  {
    number: '12951',
    name: 'New Delhi Tejas Rajdhani',
    shortName: 'NDLS Rajdhani',
    from: 'BCT',
    to: 'NDLS',
    cruiseSpeed: 130,
    platform: 'PF 1',
    baseDelay: 6,
    confidence: 95,
    totalKm: 1384,
    stops: [
      { code: 'BCT', day: 0, time: '17:00', km: 0 },
      { code: 'ST', day: 0, time: '19:48', km: 263 },
      { code: 'BRC', day: 0, time: '21:16', km: 392 },
      { code: 'RTM', day: 1, time: '00:28', km: 652 },
      { code: 'KOTA', day: 1, time: '03:20', km: 919 },
      { code: 'NDLS', day: 1, time: '08:32', km: 1384 },
    ],
  },
  {
    number: '12497',
    name: 'Shane Punjab Express',
    shortName: 'Shane Punjab',
    from: 'NDLS',
    to: 'ASR',
    cruiseSpeed: 110,
    platform: 'PF 12',
    baseDelay: 12,
    confidence: 90,
    totalKm: 448,
    stops: [
      { code: 'NDLS', day: 0, time: '06:40', km: 0 },
      { code: 'LDH', day: 0, time: '11:45', km: 312 },
      { code: 'ASR', day: 0, time: '14:15', km: 448 },
    ],
  },
];

export const INDIAN_CORRIDORS = Object.fromEntries(
  RAW_TRAINS.map((t) => [
    t.number,
    {
      ...t,
      routeLabel: `${t.number} · ${t.name}`,
      baseEta: t.stops[1]?.time || t.stops[t.stops.length - 1].time,
      nextHalt: t.stops[1]?.code || t.to,
      scenarios: makeScenarios(
        t.baseDelay,
        t.stops,
        `Clear corridor conditions across ${t.from} → ${t.to}. Public timetable shows high reliability with max +${t.baseDelay}m dwell.`,
        `Winter fog advisory on the northern/central belt of ${t.from} → ${t.to}. Historical speed restrictions typically add +${t.baseDelay + 42}m.`,
        `Peak junction & freight crossing congestion expected ahead of major halts on ${t.from} → ${t.to}.`
      ),
    },
  ])
);

export function getISTNow() {
  const now = new Date();
  const istStr = now.toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const [h, m, s] = istStr.split(':').map(Number);
  return {
    text: `${istStr} IST`,
    minutes: h * 60 + m + s / 60,
  };
}

function stopToMinutes(stop) {
  const [h, m] = stop.time.split(':').map(Number);
  return stop.day * 1440 + h * 60 + m;
}

/**
 * Computes the live position of a real train at the current IST minute
 * by interpolating across its real daily scheduled stops.
 */
export function computeLiveTrainPosition(train, istMinutes = getISTNow().minutes) {
  const stops = train.stops;
  const startMin = stopToMinutes(stops[0]);
  const endMin = stopToMinutes(stops[stops.length - 1]);
  const duration = endMin - startMin;

  // Map current IST time onto the repeating daily run of this train
  let elapsed = (istMinutes - (startMin % 1440) + 1440) % 1440;
  // For multi-day trains, cycle cleanly within total duration so every train is trackable live
  if (duration > 1440) {
    const dayShift = Math.floor(Date.now() / 86_400_000) % Math.ceil(duration / 1440);
    elapsed = Math.min(duration - 1, elapsed + dayShift * 1440);
  }

  if (elapsed >= duration) {
    const last = stops[stops.length - 1];
    const st = INDIA_STATIONS[last.code];
    return {
      trainNumber: train.number,
      runningState: 'ARRIVED',
      progressPct: 100,
      prevHalt: stops[stops.length - 2]?.code || last.code,
      nextHalt: last.code,
      nextHaltName: st.name,
      nextEta: last.time,
      sectionLabel: `At ${last.code} (${st.name})`,
      lat: st.lat,
      lng: st.lng,
      kmCovered: train.totalKm,
      speedKmh: 0,
      platform: train.platform,
    };
  }

  const currentAbsMin = startMin + elapsed;
  let segIdx = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stopToMinutes(stops[i]);
    const b = stopToMinutes(stops[i + 1]);
    if (currentAbsMin >= a && currentAbsMin <= b) {
      segIdx = i;
      break;
    }
  }

  const sA = stops[segIdx];
  const sB = stops[segIdx + 1];
  const aMin = stopToMinutes(sA);
  const bMin = stopToMinutes(sB);
  const segFrac = Math.max(0, Math.min(1, (currentAbsMin - aMin) / Math.max(1, bMin - aMin)));

  const stA = INDIA_STATIONS[sA.code];
  const stB = INDIA_STATIONS[sB.code];
  const lat = stA.lat + (stB.lat - stA.lat) * segFrac;
  const lng = stA.lng + (stB.lng - stA.lng) * segFrac;
  const kmCovered = Math.round(sA.km + (sB.km - sA.km) * segFrac);
  const progressPct = Math.round((kmCovered / Math.max(1, train.totalKm)) * 100);
  const segKm = Math.max(1, sB.km - sA.km);
  const segHrs = Math.max(0.1, (bMin - aMin) / 60);
  const estSpeed = Math.round(Math.min(train.cruiseSpeed, Math.max(60, segKm / segHrs)));

  return {
    trainNumber: train.number,
    runningState: 'IN TRANSIT',
    progressPct,
    prevHalt: sA.code,
    nextHalt: sB.code,
    nextHaltName: stB.name,
    nextEta: sB.time,
    sectionLabel: `${sA.code} → ${sB.code}`,
    lat,
    lng,
    kmCovered,
    speedKmh: estSpeed,
    platform: train.platform,
  };
}
