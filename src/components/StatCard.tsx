import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronUp, Minus } from "lucide-react";
import LeagueImage from "@/components/LeagueImage";
import { shortLeaderboardName } from "@/components/SeasonAppearances";
import { SponsorImage } from "@/components/SponsorImage";
import { cn } from "@/lib/utils";
import type { BaseUserWithExtras } from "@/types";
import { panels } from "@/types";
import { type Leaderboard, LeaderboardId } from "@/utils/leaderboards";
import { formatRelativeTime } from "@/utils/relativeTime";

export const SkeletonCard = () => {
  return (
    <div className="flex animate-pulse flex-col border bg-card">
      <div className="flex items-center justify-between border-b px-3 py-2.5">
        <div className="h-3 w-24 bg-neutral-200 dark:bg-neutral-800" />

        <div className="h-3 w-8 bg-neutral-200 dark:bg-neutral-800" />
      </div>

      <div className="flex items-end justify-between p-3">
        <div className="h-9 w-24 bg-neutral-200 dark:bg-neutral-800" />

        <div className="size-10 bg-neutral-200 dark:bg-neutral-800" />
      </div>

      <div className="mx-3 mb-3 h-4 w-28 bg-neutral-200 dark:bg-neutral-800" />
    </div>
  );
};

export const SeasonSection = ({
  entries,
  playerName,
}: {
  entries: { lb: Leaderboard; user: BaseUserWithExtras }[];
  playerName: string;
}) => {
  return (
    <div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {entries.map(({ lb, user }) => (
          <StatCard key={lb.id} lb={lb} user={user} playerName={playerName} />
        ))}
      </div>
    </div>
  );
};

/** One-line summary of the leaderboard's headline stat, e.g. "Diamond 4 · 40,696 RS". */
const statSummary = (lb: Leaderboard, user: BaseUserWithExtras) => {
  const cols = lb.tableColumns;

  if (cols.includes("fame")) {
    const value = user.rankScore ?? user.fame;
    const unit = user.rankScore !== undefined ? "RS" : "fame";

    return [
      user.league,
      value !== undefined && `${value.toLocaleString("en")} ${unit}`,
    ]
      .filter(Boolean)
      .join(" · ");
  }

  if (cols.includes("fans") && user.fans !== undefined) {
    return `${user.fans.toLocaleString("en")} fans`;
  }

  if (cols.includes("cashouts") && user.cashouts !== undefined) {
    return user.cashouts.toLocaleString("en", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    });
  }

  if (cols.includes("points") && user.points !== undefined) {
    return `${user.points.toLocaleString("en")} pts`;
  }

  if (cols.includes("score") && user.score !== undefined) {
    return `${user.score.toLocaleString("en")} score`;
  }

  if (cols.includes("distance") && user.distance !== undefined) {
    return `${user.distance.toFixed(2)} km`;
  }

  return null;
};

/** Compact final-standing tile for a finished season. */
export const PastSeasonTile = ({
  lb,
  user,
  playerName,
}: {
  lb: Leaderboard;
  user: BaseUserWithExtras;
  playerName: string;
}) => {
  const summary = statSummary(lb, user);
  const showLeague = user.league && lb.tableColumns.includes("fame");
  const showSponsor = user.sponsor && lb.tableColumns.includes("fans");

  return (
    <Link
      to="/"
      search={{
        lb: lb.id as LeaderboardId,
        name: playerName,
        panel: panels.LEADERBOARD,
      }}
      className="group flex min-w-0 items-center gap-3 border bg-background px-3 py-2.5 transition-colors hover:border-brand-red"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="truncate text-[11px] font-bold uppercase leading-none tracking-wide text-muted-foreground transition-colors group-hover:text-foreground">
          {shortLeaderboardName(lb)}
        </span>

        <span
          className={cn(
            "text-[28px] font-[850] italic leading-[0.8] tracking-[-0.05em]",
            user.rank <= 3 && "text-brand-red",
          )}
        >
          <span className="mr-0.5 text-[0.5em] not-italic text-muted-foreground">
            #
          </span>

          {user.rank.toLocaleString("en")}
        </span>

        {summary && (
          <span className="truncate text-xs leading-none text-muted-foreground">
            {summary}
          </span>
        )}
      </div>

      {showLeague && (
        <span className="hidden shrink-0 sm:block">
          <LeagueImage league={user.league!} size={36} />
        </span>
      )}

      {!showLeague && showSponsor && (
        <span className="hidden shrink-0 sm:block">
          <SponsorImage sponsor={user.sponsor!} size={28} useIcon />
        </span>
      )}
    </Link>
  );
};

/** Finished seasons as one row each: season name and best rank, then a tile per leaderboard. */
export const PastSeasons = ({
  groups,
  playerName,
}: {
  groups: [string, { lb: Leaderboard; user: BaseUserWithExtras }[]][];
  playerName: string;
}) => (
  <div className="border bg-card">
    {groups.map(([season, entries]) => {
      const best = Math.min(...entries.map((e) => e.user.rank));

      return (
        <div
          key={season}
          className="grid gap-3 border-b p-3 last:border-b-0 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-4 sm:p-4"
        >
          <div className="flex items-baseline justify-between gap-2 sm:flex-col sm:justify-start sm:gap-2 sm:pt-1">
            <span className="tf-title text-base leading-none">{season}</span>

            <span className="text-xs leading-none text-muted-foreground">
              Best{" "}
              <span
                className={cn(
                  "font-bold text-foreground",
                  best <= 3 && "text-brand-red",
                )}
              >
                #{best.toLocaleString("en")}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 xl:grid-cols-4">
            {[...entries]
              .sort((a, b) => a.user.rank - b.user.rank)
              .map(({ lb, user }) => (
                <PastSeasonTile
                  key={lb.id}
                  lb={lb}
                  user={user}
                  playerName={playerName}
                />
              ))}
          </div>
        </div>
      );
    })}
  </div>
);

const RankChange = ({ change }: { change: number }) =>
  change > 0 ? (
    <span className="inline-flex items-center text-sm font-medium text-up">
      <ChevronUp className="size-4" />

      {change.toLocaleString("en")}
    </span>
  ) : change < 0 ? (
    <span className="inline-flex items-center text-sm font-medium text-brand-red">
      <ChevronDown className="size-4" />

      {Math.abs(change).toLocaleString("en")}
    </span>
  ) : (
    <span className="inline-flex items-center text-sm text-muted-foreground">
      <Minus className="size-4" />
    </span>
  );

export const StatCard = ({
  lb,
  user,
  playerName,
}: {
  lb: Leaderboard;
  user: BaseUserWithExtras;
  playerName: string;
}) => {
  const cols = lb.tableColumns;

  return (
    <Link
      to="/"
      search={{
        lb: lb.id as LeaderboardId,
        name: playerName,
        panel: panels.LEADERBOARD,
      }}
      className="group flex flex-col border bg-card transition-colors hover:border-foreground/50"
    >
      {/* Leaderboard name + rank change */}
      <div className="flex min-h-9 items-center justify-between gap-2 border-b px-3 py-2">
        <span className="text-[15px] font-semibold uppercase leading-none text-muted-foreground transition-colors group-hover:text-foreground">
          {lb.name}
        </span>

        {cols.includes("change") && <RankChange change={user.change} />}
      </div>

      {/* Rank + league badge */}
      <div className="flex items-end justify-between gap-2 px-3 pt-3">
        <span className="text-[46px] font-[850] italic leading-[0.8] tracking-[-0.05em]">
          <span className="mr-1 text-[0.5em] not-italic text-muted-foreground">
            #
          </span>

          {user.rank.toLocaleString("en")}
        </span>

        {user.league && cols.includes("fame") && (
          <LeagueImage league={user.league} size={44} />
        )}
      </div>

      {/* Key stats */}
      <div className="flex flex-col gap-1 px-3 pb-3 pt-2.5 text-sm text-muted-foreground">
        {user.league && cols.includes("fame") && (
          <span className="text-[15px] font-semibold uppercase leading-none text-foreground">
            {user.league}
          </span>
        )}

        {cols.includes("fans") && user.sponsor && (
          <div className="flex flex-col gap-1">
            <SponsorImage sponsor={user.sponsor} size={60} useIcon />

            <span>{(user.fans ?? 0).toLocaleString("en")} fans</span>
          </div>
        )}

        {cols.includes("fame") &&
          (user.fame !== undefined || user.rankScore !== undefined) && (
            <span>
              {(user.fame ?? user.rankScore ?? 0).toLocaleString("en")}{" "}
              {user.rankScore !== undefined ? "rank score" : "fame"}
            </span>
          )}

        {!cols.includes("fame") &&
          cols.includes("cashouts") &&
          user.cashouts !== undefined && (
            <span>
              {user.cashouts.toLocaleString("en", {
                style: "currency",
                currency: "USD",
                maximumFractionDigits: 0,
              })}
            </span>
          )}

        {!cols.includes("fame") &&
          !cols.includes("cashouts") &&
          cols.includes("points") &&
          user.points !== undefined && (
            <span>{user.points.toLocaleString("en")} pts</span>
          )}

        {cols.includes("score") && user.score !== undefined && (
          <span>{user.score.toLocaleString("en")} score</span>
        )}

        {cols.includes("distance") && user.distance !== undefined && (
          <span>{user.distance.toFixed(2)} km</span>
        )}
      </div>

      {user.updatedAt && (
        <span className="mt-auto border-t px-3 py-1.5 text-xs text-muted-foreground">
          Updated {formatRelativeTime(user.updatedAt)}
        </span>
      )}
    </Link>
  );
};
