import { INDIAN_CORRIDORS } from './indianCorridors.js';

const CACHE_TTL_MS = 120_000; // 2 min cache to protect free-tier API quotas

/**
 * Pluggable hybrid live train data adapter.
 *
 * - Default ('static'): unlimited offline simulation using open corridor schedules.
 * - Optional ('proxy'): fetches live JSON from your own server-side proxy endpoint
 *   (e.g. Cloudflare Worker / Express route wrapping RailRadar or RailCore API key).
 *   Never embed raw API keys in frontend JS.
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
    // Supports common shapes from RailRadar / RailCore / custom proxies
    const speed = Number(payload?.speed ?? payload?.speedKmh ?? fallback.speed);
    const delayMins = Number(payload?.delayMins ?? payload?.delay ?? fallback.delayMins);
    const conf = Number(payload?.confidence ?? fallback.confidence);
    const nextHalt = payload?.nextHalt ?? payload?.currentStationCode ?? fallback.nextHalt;
    const platform = payload?.platform ? `PF ${String(payload.platform).replace(/^PF\s*/i, '')}` : fallback.platform;
    const eta = payload?.eta ?? payload?.aiEta ?? fallback.eta;

    return {
      source: 'LIVE PROXY',
      trainNumber: fallback.trainNumber,
      trainName: fallback.trainName,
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
    return {
      source: 'STATIC SIM',
      trainNumber: corridor.number,
      trainName: corridor.name,
      speed: corridor.cruiseSpeed,
      delayMins: corridor.baseDelay,
      confidence: corridor.confidence,
      nextHalt: corridor.nextHalt,
      platform: corridor.platform,
      eta: corridor.baseEta,
      cached: false,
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
      return { ...fallback, source: 'FALLBACK SIM' };
    }
  }

  return {
    getCorridor(trainNumber) {
      return INDIAN_CORRIDORS[trainNumber] || INDIAN_CORRIDORS['12952'];
    },
    getCorridorList() {
      return Object.values(INDIAN_CORRIDORS);
    },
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
