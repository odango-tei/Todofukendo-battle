export const RANKS = ["C", "N", "NR", "R", "RR", "RRR", "SR", "SSR", "UR"] as const;
export type Rank = (typeof RANKS)[number];

export const TEN_COST = 200;
export const POINTS_PER_PACK = 1;
export const POINTS_NEW_CARD = 5;

// 人口によるランク（令和7年国勢調査）
export const RANK_THRESHOLDS: { rank: Rank; min: number }[] = [
  { rank: "UR", min: 1_500_000 },
  { rank: "SSR", min: 500_000 },
  { rank: "SR", min: 250_000 },
  { rank: "RRR", min: 100_000 },
  { rank: "RR", min: 50_000 },
  { rank: "R", min: 10_000 },
  { rank: "NR", min: 5_000 },
  { rank: "N", min: 1_000 },
  { rank: "C", min: 0 },
];

export function rankOf(pop: number): Rank {
  for (const t of RANK_THRESHOLDS) if (pop >= t.min) return t.rank;
  return "C";
}

export function rankIndex(rank: Rank): number {
  return RANKS.indexOf(rank);
}

export function boostedRank(base: Rank, boost: number): Rank {
  return RANKS[Math.min(RANKS.length - 1, rankIndex(base) + boost)];
}

export function nextRank(rank: Rank): Rank | null {
  const i = rankIndex(rank);
  return i >= RANKS.length - 1 ? null : RANKS[i + 1];
}
