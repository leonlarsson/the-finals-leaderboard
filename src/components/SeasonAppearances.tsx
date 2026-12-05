import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  getSeasonGroup,
  type Leaderboard,
  seasonOrder,
} from "@/utils/leaderboards";

/** Leaderboard name without its season prefix, e.g. "Season 12 World Tour" becomes "World Tour". */
export const shortLeaderboardName = (lb: Leaderboard) => {
  const group = getSeasonGroup(lb.id);

  if (!lb.name.startsWith(group)) return lb.name;

  const rest = lb.name.slice(group.length).replace(/^[\s-]+/, "");

  if (!rest) return group.startsWith("Season") ? "Ranked" : lb.name;

  // "Closed Beta 1" would shrink to a bare number
  return /^\d+$/.test(rest) ? lb.name : rest;
};

export const appearanceChipClass =
  "inline-flex items-baseline gap-1.5 border bg-background px-2 py-1 text-xs leading-none transition-colors hover:border-brand-red";

/** Chip content: muted leaderboard name, bold rank, red for a podium finish. */
export const AppearanceChipBody = ({
  lb,
  rank,
}: {
  lb: Leaderboard;
  rank: number;
}) => (
  <>
    <span className="text-muted-foreground">{shortLeaderboardName(lb)}</span>

    <span className={cn("font-bold", rank <= 3 && "text-brand-red")}>
      #{rank.toLocaleString("en")}
    </span>
  </>
);

/** Groups appearances into one labelled row per season, newest season first. */
export const SeasonAppearances = <T,>({
  items,
  getLeaderboard,
  getRank,
  renderChip,
}: {
  items: T[];
  getLeaderboard: (item: T) => Leaderboard;
  getRank: (item: T) => number;
  renderChip: (item: T) => ReactNode;
}) => {
  const groups = new Map<string, T[]>();

  for (const item of items) {
    const group = getSeasonGroup(getLeaderboard(item).id);

    groups.set(group, [...(groups.get(group) ?? []), item]);
  }

  const order = (group: string) => {
    const i = seasonOrder.indexOf(group);

    return i === -1 ? seasonOrder.length : i;
  };

  return (
    <div className="flex flex-col gap-2.5 sm:gap-2">
      {[...groups.entries()]
        .sort(([a], [b]) => order(a) - order(b))
        .map(([group, groupItems]) => (
          <div
            key={group}
            className="grid gap-1.5 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-3"
          >
            <span className="pt-1 text-[11px] font-bold uppercase leading-none tracking-wide text-muted-foreground">
              {group}
            </span>

            <div className="flex flex-wrap gap-1.5">
              {groupItems
                .toSorted((a, b) => getRank(a) - getRank(b))
                .map(renderChip)}
            </div>
          </div>
        ))}
    </div>
  );
};

/** Shared shell for player and club result cards: big best-rank column, header, body. */
export const ResultCardShell = ({
  bestRank,
  header,
  actions,
  children,
}: {
  bestRank: number;
  header: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) => (
  <article className="group/card border bg-card">
    <div className="flex min-h-20 items-stretch border-b">
      <div className="flex w-[4.75rem] shrink-0 flex-col items-center justify-center gap-1 border-r bg-muted/40 px-1 py-3 sm:w-24">
        <span className="text-[10px] font-bold uppercase leading-none tracking-wide text-muted-foreground">
          Best
        </span>

        <span
          className={cn(
            "max-w-full truncate font-[850] italic leading-none tracking-[-0.04em]",
            bestRank === Infinity
              ? "text-2xl text-muted-foreground"
              : bestRank >= 1000
                ? "text-base sm:text-xl"
                : bestRank >= 100
                  ? "text-xl sm:text-2xl"
                  : "text-2xl sm:text-3xl",
            bestRank <= 3 && "text-brand-red",
          )}
        >
          {bestRank === Infinity ? "–" : `#${bestRank.toLocaleString("en")}`}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 px-3 py-3 sm:px-4">
        {header}
      </div>

      {actions && (
        <div className="flex shrink-0 items-center gap-2 pr-3 sm:pr-4">
          {actions}
        </div>
      )}
    </div>

    <div className="p-3 sm:p-4">{children}</div>
  </article>
);
