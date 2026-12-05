// Log scale so a top-10 finish and a top-500 finish don't both draw as a near-full bar
const top = Math.log10(10_001);

const tickRanks = [1, 10, 100, 1_000, 10_000];

/** Bar height for a 1 to 10,000 rank chart, taller for a better rank. */
export const rankToBarValue = (rank: number) =>
  top - Math.log10(Math.min(Math.max(rank, 1), 10_000));

/** Y axis setup for rank bars: fixed domain, ticks at #1, #10, #100, #1K and #10K. */
export const rankAxis = {
  domain: [0, top] as [number, number],
  ticks: tickRanks.map(rankToBarValue),
  formatter: (value: number) => {
    const rank = Math.round(10 ** (top - value));

    return rank >= 1_000 ? `#${rank / 1_000}K` : `#${rank}`;
  },
};
