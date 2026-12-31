import { INDIAN_CORRIDORS, computeLiveTrainPosition, getISTNow } from './indianCorridors.js';

const CACHE_TTL_MS = 120_000; // 2 min cache to protect free-tier API quotas

/**
 * Hybrid live train data adapter.
 *
 * - Default ('PUBLIC IST LIVE'): free & unlimited real-time IST schedule interpolation
 *   across real Indian Railways station GPS coordinates & daily timetables.
 * - Optional ('LIVE PROXY'): fetches real-time delays/overrides from your own backend
 *   proxy URL wrapping RailRadar or RailCore (never embed raw API keys in frontend JS).
 */
export function createRailDataAdapter(initialProxyUrl = '') {
  let proxyUrl = initialProxyUrl.trim();
  const cache = new Map();

  function formatTodayDDMMYYYY() {
    const d = new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}-${mm}-${d.getFullYear()}`;
  }

  function normalizeProxyResponse(payload, fallback) {
    const speed = Number(payload?.speed ?? payload?.speedKmh ?? fallback.speed);
    const delayMins = Number(payload?.delayMins ?? payload?.delay ?? fallback.delayMins);
    const conf = Number(payload?.confidence ?? fallback.confidence);
    const nextHalt = payload?.nextHalt ?? payload?.currentStationCode ?? fallback.nextHalt;
    const platform = payload?.platform ? `PF ${String(payload.platform).replace(/^PF\s*/i, '')}` : fallback.platform;
    const eta = payload?.eta ?? payload?.aiEta ?? fallback.eta;

    return {
      ...fallback,
      source: 'LIVE PROXY',
      speed: Number.isFinite(speed) ? speed : fallback.speed,
      delayMins: Number.isFinite(delayMins) ? delayMins : fallback.delayMins,
      confidence: Number.isFinite(conf) ? conf : fallback.confidence,
      nextHalt,
      platform,
      eta,
      cached: false,
    };
  }

  function getStaticStatus(trainNumber) {
    const corridor = INDIAN_CORRIDORS[trainNumber] || INDIAN_CORRIDORS['12952'];
    const ist = getISTNow();
    const pos = computeLiveTrainPosition(corridor, ist.minutes);
    return {
      source: 'PUBLIC IST LIVE',
      trainNumber: corridor.number,
      trainName: corridor.shortName || corridor.name,
      fullName: corridor.name,
      speed: pos.speedKmh,
      delayMins: corridor.baseDelay,
      confidence: corridor.confidence,
      nextHalt: pos.nextHalt,
      nextHaltName: pos.nextHaltName,
      platform: pos.platform,
      eta: pos.nextEta,
      sectionLabel: pos.sectionLabel,
      progressPct: pos.progressPct,
      kmCovered: pos.kmCovered,
      totalKm: corridor.totalKm,
      lat: pos.lat,
      lng: pos.lng,
      runningState: pos.runningState,
      istText: ist.text,
      cached: false,
    };
  }

  function getAllLivePositions() {
    const ist = getISTNow();
    return {
      istText: ist.text,
      trains: Object.values(INDIAN_CORRIDORS).map((c) => ({
        corridor: c,
        pos: computeLiveTrainPosition(c, ist.minutes),
      })),
    };
  }

  async function fetchLiveStatus(trainNumber) {
    const fallback = getStaticStatus(trainNumber);
    if (!proxyUrl) return fallback;

    const cacheKey = `${proxyUrl}::${trainNumber}`;
    const hit = cache.get(cacheKey);
    if (hit && Date.now() - hit.ts < CACHE_TTL_MS) {
      return { ...hit.data, cached: true };
    }

    try {
      const sep = proxyUrl.includes('?') ? '&' : '?';
      const url = `${proxyUrl}${sep}train=${encodeURIComponent(trainNumber)}&date=${formatTodayDDMMYYYY()}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const normalized = normalizeProxyResponse(json, fallback);
      cache.set(cacheKey, { ts: Date.now(), data: normalized });
      return normalized;
    } catch {
      return { ...fallback, source: 'PUBLIC IST LIVE' };
    }
  }

  return {
    getCorridor(trainNumber) {
      return INDIAN_CORRIDORS[trainNumber] || INDIAN_CORRIDORS['12952'];
    },
    getCorridorList() {
      return Object.values(INDIAN_CORRIDORS);
    },
    getAllLivePositions,
    setProxyUrl(url) {
      proxyUrl = (url || '').trim();
      cache.clear();
    },
    getProxyUrl() {
      return proxyUrl;
    },
    getStaticStatus,
    fetchLiveStatus,
  };
}
