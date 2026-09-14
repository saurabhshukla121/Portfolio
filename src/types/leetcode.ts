export type LeetcodeSection = 'solved' | 'ranking' | 'contest' | 'badges';

export interface LeetcodeSolvedStats {
  easy: number;
  medium: number;
  hard: number;
  total: number;
  totalQuestions: number | null;
  totalAcceptedSubmissions: number;
}

export interface LeetcodeRankingStats {
  overallRanking: number;
  topPercentage: number | null;
  reputation: number | null;
}

export interface LeetcodeContestHistoryPoint {
  contestName: string;
  rating: number;
  rank: number;
  date: string;
}

export interface LeetcodeContestStats {
  rating: number;
  globalRanking: number;
  topPercentage: number;
  attendedContests: number;
  history: LeetcodeContestHistoryPoint[];
}

export interface LeetcodeBadge {
  name: string;
  icon: string;
  earnedDate: string | null;
}

export interface LeetcodeBadgeStats {
  guardian: {
    earned: boolean;
    earnedDate: string | null;
    icon: string | null;
  } | null;
  all: LeetcodeBadge[];
}

export interface LeetcodeStatsResponse {
  username: string;
  solved: LeetcodeSolvedStats | null;
  ranking: LeetcodeRankingStats | null;
  contest: LeetcodeContestStats | null;
  badges: LeetcodeBadgeStats | null;
  partial: boolean;
  stale: boolean;
  errors: Partial<Record<LeetcodeSection, string>>;
  generatedAt: string;
}

export interface LeetcodeStatsError {
  error: {
    code: 'UPSTREAM_UNAVAILABLE' | 'REFRESH_UNAUTHORIZED';
    message: string;
    retryable: boolean;
  };
  generatedAt: string;
}
