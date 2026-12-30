// Static open-format Indian Railways corridor sample (offline, zero API limits).
// Replace or extend with full GeoJSON / GTFS exports from DataMeet or OSM.

export const INDIAN_CORRIDORS = {
  '12952': {
    number: '12952',
    name: 'Rajdhani Exp',
    from: 'NDLS',
    to: 'BCT',
    cruiseSpeed: 130,
    baseEta: '04:12',
    nextHalt: 'KOTA',
    platform: 'PF 2',
    baseDelay: 7,
    confidence: 94,
    routeLabel: '12952 · Mumbai Rajdhani',
    scenarios: {
      clear: {
        insight: 'Clear visibility across Mathura–Kota corridor. AI predicts minor +7m signal dwell near Sawai Madhopur—94% on-time arrival confidence.',
        badge: 'LOW DELAY RISK · +7m MAX',
        stops: [
          { code: 'NDLS', name: 'New Delhi', off: '16:55', ai: '16:55', delta: 'On time', level: 'ok' },
          { code: 'KOTA', name: 'Kota Jn', off: '21:30', ai: '21:35', delta: '+5m predicted', level: 'ok' },
          { code: 'BRC', name: 'Vadodara Jn', off: '03:40', ai: '03:47', delta: '+7m predicted', level: 'ok' },
          { code: 'BCT', name: 'Mumbai Central', off: '08:35', ai: '08:40', delta: '+5m recovery', level: 'ok' },
        ],
      },
      fog: {
        insight: 'Dense December fog forecast between Ghaziabad & Agra Cantt (03:00–07:30). Speed restriction to 60 km/h expected—AI forecasts +52m before official status updates.',
        badge: 'FOG BELT ACTIVE · +52m',
        stops: [
          { code: 'NDLS', name: 'New Delhi', off: '16:55', ai: '16:55', delta: 'On time', level: 'ok' },
          { code: 'KOTA', name: 'Kota Jn', off: '21:30', ai: '22:08', delta: '+38m fog slow', level: 'warn' },
          { code: 'BRC', name: 'Vadodara Jn', off: '03:40', ai: '04:32', delta: '+52m peak lag', level: 'risk' },
          { code: 'BCT', name: 'Mumbai Central', off: '08:35', ai: '09:16', delta: '+41m adjusted', level: 'warn' },
        ],
      },
      congestion: {
        insight: 'Two freight crossings queued ahead of Nagda Jn. Historical Thursday data shows +28m loop-line halt before Rajdhani regains priority.',
        badge: 'CROSSING QUEUE · +28m',
        stops: [
          { code: 'NDLS', name: 'New Delhi', off: '16:55', ai: '16:55', delta: 'On time', level: 'ok' },
          { code: 'KOTA', name: 'Kota Jn', off: '21:30', ai: '21:44', delta: '+14m loop wait', level: 'warn' },
          { code: 'BRC', name: 'Vadodara Jn', off: '03:40', ai: '04:08', delta: '+28m freight queue', level: 'risk' },
          { code: 'BCT', name: 'Mumbai Central', off: '08:35', ai: '08:54', delta: '+19m slack used', level: 'warn' },
        ],
      },
    },
  },
  '22436': {
    number: '22436',
    name: 'Vande Bharat',
    from: 'NDLS',
    to: 'BSB',
    cruiseSpeed: 130,
    baseEta: '10:08',
    nextHalt: 'CNB',
    platform: 'PF 1',
    baseDelay: 4,
    confidence: 96,
    routeLabel: '22436 · Varanasi Vande Bharat',
    scenarios: {
      clear: {
        insight: 'Priority path cleared across Aligarh–Kanpur high-speed section. High arrival reliability with minimal +4m dwell.',
        badge: 'HIGH PRIORITY · +4m MAX',
        stops: [
          { code: 'NDLS', name: 'New Delhi', off: '06:00', ai: '06:00', delta: 'On time', level: 'ok' },
          { code: 'CNB', name: 'Kanpur Central', off: '10:08', ai: '10:12', delta: '+4m predicted', level: 'ok' },
          { code: 'PRYJ', name: 'Prayagraj Jn', off: '12:08', ai: '12:11', delta: '+3m predicted', level: 'ok' },
          { code: 'BSB', name: 'Varanasi Jn', off: '14:00', ai: '14:02', delta: '+2m recovery', level: 'ok' },
        ],
      },
      fog: {
        insight: 'Heavy NCR–Etawah fog advisory active until 09:00. Automatic braking & signal cautions typically add +36m before Kanpur.',
        badge: 'FOG ADVISORY · +36m',
        stops: [
          { code: 'NDLS', name: 'New Delhi', off: '06:00', ai: '06:00', delta: 'On time', level: 'ok' },
          { code: 'CNB', name: 'Kanpur Central', off: '10:08', ai: '10:44', delta: '+36m fog slow', level: 'risk' },
          { code: 'PRYJ', name: 'Prayagraj Jn', off: '12:08', ai: '12:38', delta: '+30m adjusted', level: 'warn' },
          { code: 'BSB', name: 'Varanasi Jn', off: '14:00', ai: '14:22', delta: '+22m slack used', level: 'warn' },
        ],
      },
      congestion: {
        insight: 'Minor platform hold predicted at Kanpur Central due to inbound Shatabdi crossover.',
        badge: 'JUNCTION HOLD · +15m',
        stops: [
          { code: 'NDLS', name: 'New Delhi', off: '06:00', ai: '06:00', delta: 'On time', level: 'ok' },
          { code: 'CNB', name: 'Kanpur Central', off: '10:08', ai: '10:23', delta: '+15m platform wait', level: 'warn' },
          { code: 'PRYJ', name: 'Prayagraj Jn', off: '12:08', ai: '12:18', delta: '+10m predicted', level: 'ok' },
          { code: 'BSB', name: 'Varanasi Jn', off: '14:00', ai: '14:06', delta: '+6m recovery', level: 'ok' },
        ],
      },
    },
  },
  '12627': {
    number: '12627',
    name: 'Karnataka Exp',
    from: 'SBC',
    to: 'NDLS',
    cruiseSpeed: 110,
    baseEta: '09:00',
    nextHalt: 'AGC',
    platform: 'PF 4',
    baseDelay: 22,
    confidence: 83,
    routeLabel: '12627 · Karnataka Express',
    scenarios: {
      clear: {
        insight: 'Steady run past Bhopal–Jhansi. Moderate +14m buffer erosion typical on northern approach into Agra & New Delhi.',
        badge: 'MODERATE VARIANCE · +14m',
        stops: [
          { code: 'BPL', name: 'Bhopal Jn', off: '23:15', ai: '23:24', delta: '+9m predicted', level: 'ok' },
          { code: 'VGLJ', name: 'Jhansi Jn', off: '03:05', ai: '03:17', delta: '+12m predicted', level: 'warn' },
          { code: 'AGC', name: 'Agra Cantt', off: '06:10', ai: '06:24', delta: '+14m predicted', level: 'warn' },
          { code: 'NDLS', name: 'New Delhi', off: '09:00', ai: '09:14', delta: '+14m arrival', level: 'warn' },
        ],
      },
      fog: {
        insight: 'High winter fog impact along Gwalior–Agra–Mathura. Historical p85 lag jumps to +58m—alerting transfer passengers early.',
        badge: 'SEVERE FOG · +58m',
        stops: [
          { code: 'BPL', name: 'Bhopal Jn', off: '23:15', ai: '23:28', delta: '+13m predicted', level: 'warn' },
          { code: 'VGLJ', name: 'Jhansi Jn', off: '03:05', ai: '03:49', delta: '+44m fog belt', level: 'risk' },
          { code: 'AGC', name: 'Agra Cantt', off: '06:10', ai: '07:08', delta: '+58m peak lag', level: 'risk' },
          { code: 'NDLS', name: 'New Delhi', off: '09:00', ai: '09:52', delta: '+52m adjusted', level: 'risk' },
        ],
      },
      congestion: {
        insight: 'Frequent freight precedence near Mathura Jn outer signal. Expect +34m delay affecting tight Shatabdi connections.',
        badge: 'OUTER SIGNAL LAG · +34m',
        stops: [
          { code: 'BPL', name: 'Bhopal Jn', off: '23:15', ai: '23:26', delta: '+11m predicted', level: 'ok' },
          { code: 'VGLJ', name: 'Jhansi Jn', off: '03:05', ai: '03:25', delta: '+20m loop wait', level: 'warn' },
          { code: 'AGC', name: 'Agra Cantt', off: '06:10', ai: '06:44', delta: '+34m outer hold', level: 'risk' },
          { code: 'NDLS', name: 'New Delhi', off: '09:00', ai: '09:31', delta: '+31m transfer risk', level: 'risk' },
        ],
      },
    },
  },
};
