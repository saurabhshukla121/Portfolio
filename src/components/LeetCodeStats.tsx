import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  LeetcodeBadge,
  LeetcodeContestHistoryPoint,
  LeetcodeSection,
  LeetcodeStatsError,
  LeetcodeStatsResponse,
} from '../types/leetcode';

const number = new Intl.NumberFormat('en-US');

function Metric({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <div className={accent ? 'leetcode-metric is-accent' : 'leetcode-metric'}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function ModuleHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <header className="leetcode-module-heading">
      <span>{eyebrow}</span>
      <h4>{title}</h4>
    </header>
  );
}

function SectionError({ section, message }: { section: LeetcodeSection; message?: string }) {
  return (
    <section className={`leetcode-module leetcode-${section} leetcode-module-error`} role="status">
      <span aria-hidden="true">!</span>
      <div>
        <strong>{section === 'contest' ? 'Contest data' : `${section[0].toUpperCase()}${section.slice(1)} data`} unavailable</strong>
        <p>{message ?? 'This part of the profile could not be loaded.'}</p>
      </div>
    </section>
  );
}

function LoadingDashboard() {
  return (
    <div className="leetcode-dashboard is-loading" aria-label="Loading live LeetCode stats" aria-busy="true">
      {['solved', 'ranking', 'contest', 'badges'].map(section => (
        <div className={`leetcode-module leetcode-${section} leetcode-module-skeleton`} key={section}>
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}

function ContestChart({ history }: { history: LeetcodeContestHistoryPoint[] }) {
  const chart = useMemo(() => {
    if (history.length < 2) return null;
    const ratings = history.map(point => point.rating);
    const min = Math.min(...ratings);
    const max = Math.max(...ratings);
    const range = Math.max(1, max - min);
    const points = history.map((point, index) => ({
      ...point,
      x: 8 + (index / (history.length - 1)) * 464,
      y: 102 - ((point.rating - min) / range) * 88,
    }));
    return {
      points,
      line: points.map(point => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' '),
      area: `M ${points[0].x} 112 L ${points.map(point => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' L ')} L ${points.at(-1)?.x} 112 Z`,
      min,
      max,
    };
  }, [history]);

  if (!chart) return <p className="leetcode-chart-empty">Rating history will appear after more contests.</p>;

  return (
    <div className="leetcode-chart" role="img" aria-label={`Contest rating rose from ${Math.round(history[0].rating)} to ${Math.round(history.at(-1)?.rating ?? 0)} across ${history.length} contests`}>
      <div className="leetcode-chart-scale" aria-hidden="true">
        <span>{Math.round(chart.max)}</span>
        <span>{Math.round(chart.min)}</span>
      </div>
      <svg viewBox="0 0 480 120" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="leetcode-rating-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fbbf24" stopOpacity=".38" />
            <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="8" y1="15" x2="472" y2="15" className="leetcode-chart-grid" />
        <line x1="8" y1="58" x2="472" y2="58" className="leetcode-chart-grid" />
        <line x1="8" y1="102" x2="472" y2="102" className="leetcode-chart-grid" />
        <path d={chart.area} fill="url(#leetcode-rating-area)" />
        <polyline points={chart.line} className="leetcode-chart-line" />
        {chart.points.map((point, index) => (
          <circle key={`${point.contestName}-${index}`} cx={point.x} cy={point.y} r={index === chart.points.length - 1 ? 4 : 2}>
            <title>{`${point.contestName}: ${Math.round(point.rating)} rating, rank ${number.format(point.rank)}`}</title>
          </circle>
        ))}
      </svg>
      <span className="leetcode-chart-caption">{history.length} contest rating history</span>
    </div>
  );
}

function BadgeIcon({ badge }: { badge: LeetcodeBadge }) {
  return (
    <div className="leetcode-badge" title={`${badge.name}${badge.earnedDate ? ` · earned ${badge.earnedDate}` : ''}`}>
      <div className="leetcode-badge-art" aria-hidden="true">
        <span>◆</span>
        {badge.icon && (
          <img
            src={badge.icon}
            alt=""
            width={64}
            height={64}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={event => { event.currentTarget.hidden = true; }}
          />
        )}
      </div>
      <small>{badge.name}</small>
    </div>
  );
}

export default function LeetCodeStats() {
  const [data, setData] = useState<LeetcodeStatsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    fetch('/api/leetcode-stats', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      credentials: 'omit',
    })
      .then(async response => {
        const payload = await response.json() as LeetcodeStatsResponse | LeetcodeStatsError;
        if (!response.ok || 'error' in payload) {
          throw new Error('error' in payload ? payload.error.message : 'LeetCode stats are temporarily unavailable.');
        }
        return payload;
      })
      .then(setData)
      .catch(fetchError => {
        if (fetchError instanceof DOMException && fetchError.name === 'AbortError') return;
        setError(fetchError instanceof Error ? fetchError.message : 'LeetCode stats are temporarily unavailable.');
      });
    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    setData(null);
    setAttempt(value => value + 1);
  }, []);

  if (error) {
    return (
      <div className="leetcode-global-error" role="alert">
        <span aria-hidden="true">!</span>
        <div><strong>Stats temporarily unavailable</strong><p>{error}</p></div>
        <button type="button" onClick={retry}>Retry</button>
      </div>
    );
  }

  if (!data) return <LoadingDashboard />;

  const solvedTotal = data.solved?.total || 1;
  const otherBadges = data.badges?.all.filter(badge => badge.name.toLowerCase() !== 'guardian') ?? [];

  return (
    <div className="leetcode-stats-content">
      <div className="leetcode-status-line">
        <time dateTime={data.generatedAt}>Updated {new Date(data.generatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time>
        {data.stale && <span className="leetcode-stale-note">Cached data · live refresh unavailable</span>}
        {!data.stale && data.partial && <span className="leetcode-partial-note">Some live feeds used fallback data</span>}
      </div>

      <div className="leetcode-dashboard">
        {data.solved ? (
          <section className="leetcode-module leetcode-solved">
            <ModuleHeading eyebrow="Progress" title="Problems solved" />
            <div className="leetcode-solved-summary">
              <div><strong>{number.format(data.solved.total)}</strong><span>of {data.solved.totalQuestions ? number.format(data.solved.totalQuestions) : 'all'} challenges</span></div>
              <small>{number.format(data.solved.totalAcceptedSubmissions)} accepted submissions</small>
            </div>
            <div className="leetcode-solved-bar" aria-label={`${data.solved.easy} easy, ${data.solved.medium} medium, and ${data.solved.hard} hard problems solved`}>
              <span className="is-easy" style={{ width: `${(data.solved.easy / solvedTotal) * 100}%` }} />
              <span className="is-medium" style={{ width: `${(data.solved.medium / solvedTotal) * 100}%` }} />
              <span className="is-hard" style={{ width: `${(data.solved.hard / solvedTotal) * 100}%` }} />
            </div>
            <div className="leetcode-difficulty-list">
              <Metric value={number.format(data.solved.easy)} label="Easy" />
              <Metric value={number.format(data.solved.medium)} label="Medium" />
              <Metric value={number.format(data.solved.hard)} label="Hard" />
            </div>
          </section>
        ) : <SectionError section="solved" message={data.errors.solved} />}

        {data.ranking ? (
          <section className="leetcode-module leetcode-ranking">
            <ModuleHeading eyebrow="Standing" title="Global ranking" />
            <Metric value={`#${number.format(data.ranking.overallRanking)}`} label="Overall rank" accent />
            <div className="leetcode-ranking-details">
              <span>{data.ranking.topPercentage !== null ? `Top ${data.ranking.topPercentage.toFixed(2)}% in contests` : 'Contest percentile unavailable'}</span>
              {data.ranking.reputation !== null && <span>{number.format(data.ranking.reputation)} reputation</span>}
            </div>
          </section>
        ) : <SectionError section="ranking" message={data.errors.ranking} />}

        {data.contest ? (
          <section className="leetcode-module leetcode-contest">
            <ModuleHeading eyebrow="Competitive" title="Contest rating" />
            <div className="leetcode-contest-metrics">
              <Metric value={number.format(Math.round(data.contest.rating))} label="Current rating" accent />
              <Metric value={`#${number.format(data.contest.globalRanking)}`} label="Global rank" />
              <Metric value={number.format(data.contest.attendedContests)} label="Contests" />
            </div>
            <ContestChart history={data.contest.history} />
            {data.errors.contest && <p className="leetcode-inline-error">{data.errors.contest}</p>}
          </section>
        ) : <SectionError section="contest" message={data.errors.contest} />}

        {data.badges ? (
          <section className="leetcode-module leetcode-badges">
            <ModuleHeading eyebrow="Milestones" title={`${number.format(data.badges.all.length)} badges earned`} />
            <div className="leetcode-badge-layout">
              {data.badges.guardian ? (
                <div className="leetcode-guardian" title="Guardian marks elite contest performance on LeetCode.">
                  <div className="leetcode-guardian-art" aria-hidden="true">
                    <span>✦</span>
                    {data.badges.guardian.icon && <img src={data.badges.guardian.icon} alt="" width={96} height={96} loading="lazy" referrerPolicy="no-referrer" onError={event => { event.currentTarget.hidden = true; }} />}
                  </div>
                  <div><span>Flagship badge</span><strong>Guardian</strong><small>{data.badges.guardian.earnedDate ? `Earned ${data.badges.guardian.earnedDate}` : 'Earned'}</small></div>
                </div>
              ) : (
                <div className="leetcode-guardian is-locked"><span aria-hidden="true">◇</span><div><strong>Guardian</strong><small>Not earned yet</small></div></div>
              )}
              <div className="leetcode-badge-strip" aria-label="Other LeetCode badges">
                {otherBadges.map((badge, index) => <BadgeIcon badge={badge} key={`${badge.name}-${badge.earnedDate}-${index}`} />)}
              </div>
            </div>
          </section>
        ) : <SectionError section="badges" message={data.errors.badges} />}
      </div>
    </div>
  );
}
