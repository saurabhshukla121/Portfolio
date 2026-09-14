import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import type {
  LeetcodeBadge,
  LeetcodeStatsError,
  LeetcodeStatsResponse,
} from '../../types/leetcode';

export const prerender = false;

const LEETCODE_USERNAME = '_SithCoder_';
const DEFAULT_API_BASE_URL = 'https://alfa-leetcode-api.onrender.com';
const CACHE_TTL_SECONDS = 24 * 60 * 60;
const CACHE_TTL_MS = CACHE_TTL_SECONDS * 1000;
const STALE_TTL_SECONDS = 7 * 24 * 60 * 60;
const STALE_TTL_MS = STALE_TTL_SECONDS * 1000;
const FETCH_TIMEOUT_MS = 9_000;
const CACHE_SCHEMA_VERSION = 'v3';

interface MemoryCacheEntry {
  data: LeetcodeStatsResponse;
  expiresAt: number;
  staleUntil: number;
}

interface EdgeCacheStorage extends CacheStorage {
  default?: Cache;
}

type JsonObject = Record<string, unknown>;
type EndpointName = 'contest' | 'history' | 'solved' | 'badges' | 'profile';

const memoryCache = new Map<string, MemoryCacheEntry>();

function runtimeValue(name: string) {
  const runtime = (env as unknown as Record<string, unknown>)[name];
  if (typeof runtime === 'string' && runtime.trim()) return runtime.trim();
  const buildTime = import.meta.env[name];
  return typeof buildTime === 'string' && buildTime.trim() ? buildTime.trim() : undefined;
}

function apiBaseUrl() {
  return (runtimeValue('LEETCODE_API_BASE_URL') ?? DEFAULT_API_BASE_URL).replace(/\/+$/, '');
}

function asObject(value: unknown): JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as JsonObject
    : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asNumber(value: unknown, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asString(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function optionalNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function badgeIconUrl(value: unknown) {
  const icon = asString(value);
  if (!icon) return '';
  try {
    return new URL(icon, 'https://leetcode.com').toString();
  } catch {
    return '';
  }
}

function historyDate(value: unknown) {
  const seconds = asNumber(value, Number.NaN);
  if (!Number.isFinite(seconds)) return '';
  return new Date(seconds * 1000).toISOString();
}

function acceptedSubmissionCount(payload: JsonObject) {
  const entry = asArray(payload.acSubmissionNum)
    .map(asObject)
    .find(item => asString(item.difficulty).toLowerCase() === 'all');
  return asNumber(entry?.submissions);
}

function errorMessage(endpoint: EndpointName) {
  if (endpoint === 'history') return 'Dedicated history feed unavailable; profile history shown.';
  return `${endpoint[0].toUpperCase()}${endpoint.slice(1)} stats are temporarily unavailable.`;
}

async function fetchUpstream(endpoint: string, signal: AbortSignal) {
  const response = await fetch(`${apiBaseUrl()}/${encodeURIComponent(LEETCODE_USERNAME)}/${endpoint}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`${endpoint} responded with ${response.status}`);
  return response.json() as Promise<unknown>;
}

async function fetchAggregatedStats(): Promise<LeetcodeStatsResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  const endpointEntries: Array<[EndpointName, string]> = [
    ['contest', 'contest'],
    ['history', 'contest/history'],
    ['solved', 'solved'],
    ['badges', 'badges'],
    ['profile', 'profile'],
  ];

  try {
    const settled = await Promise.allSettled(
      endpointEntries.map(([, endpoint]) => fetchUpstream(endpoint, controller.signal)),
    );
    const payloads = {} as Partial<Record<EndpointName, JsonObject>>;
    const failures = new Set<EndpointName>();

    settled.forEach((result, index) => {
      const endpoint = endpointEntries[index][0];
      if (result.status === 'fulfilled') {
        payloads[endpoint] = asObject(result.value);
      } else {
        failures.add(endpoint);
        console.warn(`LeetCode ${endpoint} request failed.`, result.reason);
      }
    });

    const solvedPayload = payloads.solved;
    const profilePayload = payloads.profile;
    const contestPayload = payloads.contest;
    const historyPayload = payloads.history;
    const badgesPayload = payloads.badges;
    const errors: LeetcodeStatsResponse['errors'] = {};

    if (failures.has('solved')) errors.solved = errorMessage('solved');
    if (failures.has('profile')) errors.ranking = errorMessage('profile');
    if (failures.has('contest')) errors.contest = errorMessage('contest');
    else if (failures.has('history')) errors.contest = errorMessage('history');
    if (failures.has('badges')) errors.badges = errorMessage('badges');

    const totalQuestions = profilePayload
      ? asNumber(profilePayload.totalQuestions, Number.NaN)
      : Number.NaN;
    const solved = solvedPayload ? {
      easy: asNumber(solvedPayload.easySolved),
      medium: asNumber(solvedPayload.mediumSolved),
      hard: asNumber(solvedPayload.hardSolved),
      total: asNumber(solvedPayload.solvedProblem),
      totalQuestions: Number.isFinite(totalQuestions) ? totalQuestions : null,
      totalAcceptedSubmissions: acceptedSubmissionCount(solvedPayload),
    } : null;

    const ranking = profilePayload ? {
      overallRanking: asNumber(profilePayload.ranking),
      topPercentage: contestPayload ? optionalNumber(contestPayload.contestTopPercentage) : null,
      reputation: optionalNumber(profilePayload.reputation),
    } : null;

    // The contest endpoint mirrors participation history. Use it only when the
    // dedicated history endpoint is rate-limited so the chart can still render,
    // while keeping the response marked partial and exposing the history error.
    const rawHistory = historyPayload
      ? asArray(historyPayload.contestHistory)
      : asArray(contestPayload?.contestParticipation);
    const history = rawHistory
      .map(item => {
          const entry = asObject(item);
          const contest = asObject(entry.contest);
          return {
            contestName: asString(contest.title, 'LeetCode contest'),
            rating: asNumber(entry.rating),
            rank: asNumber(entry.ranking),
            date: historyDate(contest.startTime),
          };
        })
      .filter(item => item.rating > 0);
    const contest = contestPayload ? {
      rating: asNumber(contestPayload.contestRating),
      globalRanking: asNumber(contestPayload.contestGlobalRanking),
      topPercentage: asNumber(contestPayload.contestTopPercentage),
      attendedContests: asNumber(contestPayload.contestAttend),
      history,
    } : null;

    const allBadges: LeetcodeBadge[] = badgesPayload
      ? asArray(badgesPayload.badges).map(item => {
          const badge = asObject(item);
          return {
            name: asString(badge.displayName || badge.name, 'LeetCode badge'),
            icon: badgeIconUrl(badge.icon),
            earnedDate: asString(badge.creationDate) || null,
          };
        })
      : [];
    const guardianBadge = allBadges.find(badge =>
      `${badge.name} ${badge.icon}`.toLowerCase().includes('guardian'),
    );
    const badges = badgesPayload ? {
      guardian: guardianBadge ? {
        earned: true,
        earnedDate: guardianBadge.earnedDate,
        icon: guardianBadge.icon || null,
      } : null,
      all: allBadges,
    } : null;

    return {
      username: LEETCODE_USERNAME,
      solved,
      ranking,
      contest,
      badges,
      partial: failures.size > 0,
      stale: false,
      errors,
      generatedAt: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timeout);
  }
}

function cacheKey(requestUrl: string, kind: 'fresh' | 'stale') {
  const url = new URL(requestUrl);
  url.pathname = `/__portfolio-cache/leetcode-${CACHE_SCHEMA_VERSION}/${encodeURIComponent(LEETCODE_USERNAME)}/${kind}`;
  url.search = '';
  return new Request(url.toString(), { method: 'GET' });
}

function edgeCache() {
  return (globalThis as typeof globalThis & { caches?: EdgeCacheStorage }).caches?.default;
}

async function readCached(requestUrl: string, allowStale: boolean) {
  const memory = memoryCache.get(LEETCODE_USERNAME);
  const now = Date.now();
  if (memory && (allowStale ? memory.staleUntil : memory.expiresAt) > now) {
    return { ...memory.data, stale: allowStale || memory.data.stale };
  }

  const cache = edgeCache();
  if (!cache) return null;
  try {
    const response = await cache.match(cacheKey(requestUrl, allowStale ? 'stale' : 'fresh'));
    if (!response) return null;
    const data = await response.json() as LeetcodeStatsResponse;
    return { ...data, stale: allowStale || data.stale };
  } catch (error) {
    console.warn('LeetCode edge cache read failed.', error);
    return null;
  }
}

async function writeCached(requestUrl: string, data: LeetcodeStatsResponse) {
  const now = Date.now();
  memoryCache.set(LEETCODE_USERNAME, {
    data,
    expiresAt: now + CACHE_TTL_MS,
    staleUntil: now + STALE_TTL_MS,
  });

  const cache = edgeCache();
  if (!cache) return;
  const body = JSON.stringify(data);
  const put = (kind: 'fresh' | 'stale', ttl: number) => cache.put(
    cacheKey(requestUrl, kind),
    new Response(body, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${ttl}`,
      },
    }),
  );
  const writes = await Promise.allSettled([
    put('fresh', CACHE_TTL_SECONDS),
    put('stale', STALE_TTL_SECONDS),
  ]);
  writes.forEach(result => {
    if (result.status === 'rejected') console.warn('LeetCode edge cache write failed.', result.reason);
  });
}

function mergeWithStale(current: LeetcodeStatsResponse, stale: LeetcodeStatsResponse) {
  return {
    ...current,
    solved: current.solved ?? stale.solved,
    ranking: current.ranking ?? stale.ranking,
    contest: current.contest ?? stale.contest,
    badges: current.badges ?? stale.badges,
    stale: true,
  } satisfies LeetcodeStatsResponse;
}

function json(body: LeetcodeStatsResponse | LeetcodeStatsError, status = 200, source = 'live') {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Leetcode-Data-Source': source,
    },
  });
}

function secretsMatch(provided: string | null, expected: string | undefined) {
  if (!provided || !expected || provided.length !== expected.length) return false;
  let mismatch = 0;
  for (let index = 0; index < provided.length; index += 1) {
    mismatch |= provided.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return mismatch === 0;
}

export const GET: APIRoute = async ({ request }) => {
  const url = new URL(request.url);
  const forceRefresh = url.searchParams.get('refresh') === 'true';
  if (forceRefresh && !secretsMatch(request.headers.get('X-Refresh-Secret'), runtimeValue('LEETCODE_REFRESH_SECRET'))) {
    return json({
      error: {
        code: 'REFRESH_UNAUTHORIZED',
        message: 'A valid refresh secret is required.',
        retryable: false,
      },
      generatedAt: new Date().toISOString(),
    }, 401, 'refresh-unauthorized');
  }

  if (!forceRefresh) {
    const fresh = await readCached(request.url, false);
    if (fresh) return json(fresh, 200, 'cache');
  }

  const stale = await readCached(request.url, true);
  try {
    const current = await fetchAggregatedStats();
    const hasData = current.solved || current.ranking || current.contest || current.badges;
    if (!hasData) throw new Error('Every LeetCode endpoint failed.');
    const data = current.partial && stale ? mergeWithStale(current, stale) : current;
    await writeCached(request.url, data);
    return json(data, 200, forceRefresh ? 'manual-refresh' : data.stale ? 'live-with-stale-sections' : 'live');
  } catch (error) {
    if (stale) {
      console.warn('LeetCode aggregation failed; serving stale stats.', error);
      return json({ ...stale, stale: true }, 200, 'stale-cache');
    }

    console.warn('LeetCode aggregation failed and no stale cache is available.', error);
    return json({
      error: {
        code: 'UPSTREAM_UNAVAILABLE',
        message: 'LeetCode stats are temporarily unavailable.',
        retryable: true,
      },
      generatedAt: new Date().toISOString(),
    }, 502, 'upstream-error');
  }
};
