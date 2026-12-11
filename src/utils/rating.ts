// ELO rating change calculation (Glicko-2 simplified)
export function calculateRatingChange(
  rating1: number,
  rating2: number,
  result: 'win' | 'loss' | 'draw'
): number {
  const K = 32; // K-factor
  const expected = 1 / (1 + Math.pow(10, (rating2 - rating1) / 400));
  let actual: number;

  if (result === 'win') actual = 1;
  else if (result === 'loss') actual = 0;
  else actual = 0.5;

  return Math.round(K * (actual - expected));
}

export function formatRating(rating: number): string {
  return rating.toString();
}

export function formatDelta(delta: number): string {
  if (delta > 0) return `+${delta}`;
  return delta === 0 ? '0' : `${delta}`;
}