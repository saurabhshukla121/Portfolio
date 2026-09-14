import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import type { GithubContributionDay, GithubStatsError, GithubStatsResponse } from '../../types/github';

export const prerender = false;

const GITHUB_USERNAME = 'saurabhshukla121';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const CACHE_CONTROL = 'public, max-age=0, s-maxage=43200, stale-while-revalidate=86400';

interface CacheEntry {
  data: GithubStatsResponse;
  expiresAt: number;
}

interface GithubGraphqlResponse {
  data?: {
    user: {
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: number;
          weeks: Array<{
            contributionDays: Array<{
              date: string;
              contributionCount: number;
              weekday: number;
            }>;
          }>;
        };
      };
    } | null;
  };
  errors?: Array<{ message: string }>;
}

const cache = new Map<string, CacheEntry>();

const query = `
  query ContributionCalendar($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              weekday
            }
          }
        }
      }
    }
  }
`;

function json(body: GithubStatsResponse | GithubStatsError, status = 200, source = 'live') {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': status === 200 ? CACHE_CONTROL : 'no-store',
      'X-Github-Data-Source': source,
    },
  });
}

function getToken() {
  const runtimeToken = (env as unknown as Record<string, unknown>).GITHUB_TOKEN;
  return (typeof runtimeToken === 'string' && runtimeToken) || import.meta.env.GITHUB_TOKEN;
}

async function fetchGithubStats(token: string): Promise<GithubStatsResponse> {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'saurabhshukla121-portfolio',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({ query, variables: { login: GITHUB_USERNAME } }),
  });

  if (!response.ok) throw new Error(`GitHub responded with ${response.status}`);
  const payload = await response.json() as GithubGraphqlResponse;
  if (payload.errors?.length) throw new Error(payload.errors.map(error => error.message).join('; '));

  const calendar = payload.data?.user?.contributionsCollection.contributionCalendar;
  if (!calendar) throw new Error('GitHub returned an incomplete contribution calendar');

  const weeks: GithubContributionDay[] = calendar.weeks.flatMap(week =>
    week.contributionDays.map(day => ({
      date: day.date,
      count: day.contributionCount,
      weekday: day.weekday,
    })),
  );

  return {
    totalContributions: calendar.totalContributions,
    weeks,
    generatedAt: new Date().toISOString(),
  };
}

export const GET: APIRoute = async () => {
  const token = getToken();
  if (!token) {
    return json({
      error: {
        code: 'CONFIGURATION_ERROR',
        message: 'Live GitHub stats are not configured yet.',
        retryable: false,
      },
      generatedAt: new Date().toISOString(),
    }, 503, 'configuration-error');
  }

  const cached = cache.get(GITHUB_USERNAME);
  if (cached && cached.expiresAt > Date.now()) return json(cached.data, 200, 'memory-cache');

  try {
    const data = await fetchGithubStats(token);
    cache.set(GITHUB_USERNAME, { data, expiresAt: Date.now() + CACHE_TTL_MS });
    return json(data);
  } catch (error) {
    if (cached) {
      console.warn('GitHub request failed; serving stale contribution data.', error);
      return json(cached.data, 200, 'stale-cache');
    }

    console.warn('GitHub contribution request failed.', error);
    return json({
      error: {
        code: 'GITHUB_ERROR',
        message: 'Could not load live GitHub stats.',
        retryable: true,
      },
      generatedAt: new Date().toISOString(),
    }, 502, 'upstream-error');
  }
};
