export interface GithubContributionDay {
  date: string;
  count: number;
  weekday: number;
}

export interface GithubStatsResponse {
  totalContributions: number;
  weeks: GithubContributionDay[];
  generatedAt: string;
}

export interface GithubStatsError {
  error: {
    code: 'CONFIGURATION_ERROR' | 'GITHUB_ERROR' | 'INVALID_RESPONSE';
    message: string;
    retryable: boolean;
  };
  generatedAt: string;
}
