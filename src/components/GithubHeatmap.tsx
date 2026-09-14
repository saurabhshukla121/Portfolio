import React, { Component, lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import type { GithubContributionDay, GithubStatsError, GithubStatsResponse } from '../types/github';

const GithubHeatmapScene = lazy(() => import('./GithubHeatmapScene'));

interface BoundaryProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
}

class HeatmapErrorBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function canUseWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function levelColor(count: number, max: number) {
  if (count === 0) return '#17231f';
  const intensity = Math.log1p(count) / Math.log1p(Math.max(1, max));
  return `hsl(141 65% ${24 + intensity * 34}%)`;
}

function TwoDimensionalHeatmap({ days }: { days: GithubContributionDay[] }) {
  const max = Math.max(1, ...days.map(day => day.count));
  return (
    <div className="github-heatmap-2d" role="img" aria-label="GitHub contribution calendar">
      {days.map(day => (
        <span
          key={day.date}
          title={`${day.count} contributions on ${day.date}`}
          style={{ backgroundColor: levelColor(day.count, max) }}
        />
      ))}
    </div>
  );
}

function AccessibleContributionTable({ days }: { days: GithubContributionDay[] }) {
  return (
    <table className="sr-only">
      <caption>GitHub contributions by date</caption>
      <thead><tr><th>Date</th><th>Contributions</th></tr></thead>
      <tbody>
        {days.map(day => <tr key={day.date}><td>{day.date}</td><td>{day.count}</td></tr>)}
      </tbody>
    </table>
  );
}

export default function GithubHeatmap() {
  const [data, setData] = useState<GithubStatsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [webglSupported, setWebglSupported] = useState<boolean | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setWebglSupported(canUseWebGL());
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    fetch('/api/github-stats', { signal: controller.signal, headers: { Accept: 'application/json' } })
      .then(async response => {
        const payload = await response.json() as GithubStatsResponse | GithubStatsError;
        if (!response.ok || 'error' in payload) {
          throw new Error('error' in payload ? payload.error.message : 'Could not load live GitHub stats.');
        }
        return payload;
      })
      .then(setData)
      .catch(fetchError => {
        if (fetchError instanceof DOMException && fetchError.name === 'AbortError') return;
        setError(fetchError instanceof Error ? fetchError.message : 'Could not load live GitHub stats.');
      });
    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    setData(null);
    setAttempt(value => value + 1);
  }, []);
  const fallback = useMemo(() => data ? <TwoDimensionalHeatmap days={data.weeks} /> : null, [data]);

  if (error) {
    return (
      <div className="github-heatmap-error" role="alert">
        <span aria-hidden="true">!</span>
        <div><strong>Couldn’t load live stats</strong><p>{error}</p></div>
        <button type="button" onClick={retry}>Retry</button>
      </div>
    );
  }

  if (!data || webglSupported === null) {
    return (
      <div className="github-heatmap-loading" aria-label="Loading GitHub contribution data" aria-busy="true">
        <div className="github-heatmap-skeleton" />
        <span>Loading live contribution data…</span>
      </div>
    );
  }

  return (
    <div className="github-heatmap">
      <div className="github-heatmap-summary">
        <div><strong>{data.totalContributions.toLocaleString()}</strong><span>contributions in the last year</span></div>
        <time dateTime={data.generatedAt}>Updated {new Date(data.generatedAt).toLocaleDateString()}</time>
      </div>

      <div className="github-heatmap-stage">
        {webglSupported ? (
          <HeatmapErrorBoundary fallback={fallback}>
            <Suspense fallback={<div className="github-heatmap-skeleton" />}>
              <GithubHeatmapScene
                days={data.weeks}
                reducedMotion={reducedMotion}
                onUnavailable={() => setWebglSupported(false)}
              />
            </Suspense>
          </HeatmapErrorBoundary>
        ) : fallback}
      </div>

      <div className="github-heatmap-legend" aria-hidden="true">
        <span>Less</span><i /><i /><i /><i /><i /><span>More</span>
      </div>
      <AccessibleContributionTable days={data.weeks} />
    </div>
  );
}
