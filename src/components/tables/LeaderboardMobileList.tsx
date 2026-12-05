import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronUp } from "lucide-react";
import { ReactNode } from "react";
import { PlayStationIcon, SteamIcon, XboxIcon } from "@/components/icons";
import LeagueImage from "@/components/LeagueImage";
import { SponsorImage } from "@/components/SponsorImage";
import { cn } from "@/lib/utils";
import type { BaseUserWithExtras } from "@/types";
import { clubBadgeClass } from "@/utils/clubBadge";
import { LeaderboardId, leaderboards } from "@/utils/leaderboards";

const formatCash = (value: number) =>
  value.toLocaleString("en", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });

/** The stat shown on the right of a row, plus any extra stats shown under the name. */
const rowStats = (cols: string[], user: BaseUserWithExtras) => {
  const extras: string[] = [];

  if (cols.includes("level") && user.level !== undefined) {
    extras.push(`Lvl ${user.level.toLocaleString("en")}`);
  }

  if (cols.includes("xp") && user.xp !== undefined) {
    extras.push(`${user.xp.toLocaleString("en")} XP`);
  }

  if (cols.includes("fame") && cols.includes("cashouts")) {
    extras.push(`${formatCash(user.cashouts ?? 0)} cashouts`);
  }

  return extras;
};

// Players entering the top 10K can jump hundreds of thousands of places, too wide for the rank column
const formatChange = (change: number) =>
  Math.abs(change).toLocaleString("en", {
    notation: Math.abs(change) >= 10_000 ? "compact" : "standard",
  });

const RankChange = ({ change }: { change: number }) => {
  if (change > 0) {
    return (
      <span className="inline-flex items-center text-xs font-semibold leading-none text-up">
        <ChevronUp className="size-3" strokeWidth={3} />

        {formatChange(change)}
      </span>
    );
  }

  if (change < 0) {
    return (
      <span className="inline-flex items-center text-xs font-semibold leading-none text-brand-red">
        <ChevronDown className="size-3" strokeWidth={3} />

        {formatChange(change)}
      </span>
    );
  }

  return null;
};

const MainStat = ({
  cols,
  user,
}: {
  cols: string[];
  user: BaseUserWithExtras;
}) => {
  if (cols.includes("fame")) {
    const score = user.rankScore ?? user.fame;

    return (
      <div className="flex shrink-0 items-center gap-2 max-[360px]:gap-1.5">
        <div className="flex flex-col items-end gap-1 text-right">
          <span className="tf-title text-[13px] leading-none">
            {user.league}
          </span>

          {score !== undefined && (
            <span className="text-xs leading-none text-muted-foreground">
              {score.toLocaleString("en")}
              <span className="max-[360px]:hidden">
                {user.rankScore !== undefined ? " RS" : " fame"}
              </span>
            </span>
          )}
        </div>

        <div className="size-9 shrink-0 max-[360px]:size-7 [&>img]:size-full">
          {user.league && <LeagueImage league={user.league} size={36} />}
        </div>
      </div>
    );
  }

  if (cols.includes("fans")) {
    return (
      <div className="flex shrink-0 items-center gap-2">
        <div className="flex flex-col items-end gap-1 text-right">
          <span className="text-[15px] font-bold leading-none tabular-nums">
            {(user.fans ?? 0).toLocaleString("en")}
          </span>

          <span className="text-[10px] font-semibold uppercase leading-none text-muted-foreground">
            Fans
          </span>
        </div>

        {user.sponsor && (
          <SponsorImage sponsor={user.sponsor} size={24} useIcon />
        )}
      </div>
    );
  }

  const [value, unit] = cols.includes("cashouts")
    ? [formatCash(user.cashouts ?? 0), "Cashouts"]
    : cols.includes("points")
      ? [(user.points ?? 0).toLocaleString("en"), "Points"]
      : cols.includes("score")
        ? [(user.score ?? 0).toLocaleString("en"), "Score"]
        : cols.includes("tournamentWins")
          ? [(user.tournamentWins ?? 0).toLocaleString("en"), "Wins"]
          : [null, null];

  if (value === null) return null;

  return (
    <div className="flex shrink-0 flex-col items-end gap-1 text-right">
      <span className="text-[15px] font-bold leading-none tabular-nums">
        {value}
      </span>

      <span className="text-[10px] font-semibold uppercase leading-none text-muted-foreground">
        {unit}
      </span>
    </div>
  );
};

/** Compact standings for phones: rank, player, and the leaderboard's headline stat in one row. */
export const LeaderboardMobileList = ({
  leaderboardId,
  users,
  isLoading,
  skeletonRows,
  emptyState,
}: {
  leaderboardId: LeaderboardId;
  users: BaseUserWithExtras[];
  isLoading: boolean;
  skeletonRows: number;
  emptyState: ReactNode;
}) => {
  const cols = leaderboards[leaderboardId].tableColumns as string[];

  if (isLoading) {
    return (
      <ol className="border-t">
        {Array.from({ length: skeletonRows }).map((_, i) => (
          <li
            key={i}
            className="flex h-[68px] animate-pulse items-center gap-3 border-b px-1"
          >
            <div className="w-12 shrink-0">
              <div className="h-6 w-8 bg-muted" />
            </div>

            <div className="flex flex-1 flex-col gap-2">
              <div className="h-4 w-32 bg-muted" />

              <div className="h-3 w-20 bg-muted" />
            </div>

            <div className="size-9 bg-muted" />
          </li>
        ))}
      </ol>
    );
  }

  if (users.length === 0) {
    return (
      <div className="border-y py-8 text-center text-sm">{emptyState}</div>
    );
  }

  return (
    <ol className="border-t">
      {users.map((user) => {
        const [base] = user.name.split("#");
        const platformNames = (
          [
            [SteamIcon, user.steamName],
            [XboxIcon, user.xboxName],
            [PlayStationIcon, user.psnName],
          ] as const
        ).filter(([, name]) => name);
        const [FirstIcon, firstName] = platformNames[0] ?? [];
        const extras = rowStats(cols, user);

        return (
          <li
            key={user.name}
            className="relative flex min-h-[68px] items-center gap-3 border-b px-1 py-2.5 transition-colors hover:bg-foreground/[0.035] has-[a:active]:bg-foreground/[0.05] max-[360px]:gap-2"
          >
            <div className="flex w-12 shrink-0 flex-col items-start gap-1">
              <span
                className={cn(
                  "text-[22px] font-[850] italic leading-none tracking-[-0.04em]",
                  user.rank <= 3 && "text-brand-red",
                  user.rank >= 1000 && "text-lg",
                  user.rank >= 10_000 && "text-sm",
                )}
              >
                {user.rank.toLocaleString("en")}
              </span>

              {cols.includes("change") && <RankChange change={user.change} />}
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex min-w-0 items-center gap-1.5">
                {user.clubTag && (
                  <Link
                    to="/clubs/$clubTag"
                    params={{ clubTag: user.clubTag }}
                    className={cn(
                      clubBadgeClass(!!user.officialClubName),
                      "relative z-10 shrink-0 px-1 py-0.5 text-[11px] leading-none",
                    )}
                  >
                    {user.clubTag}
                  </Link>
                )}

                {/* Stretched over the row so the whole row is tappable */}
                <Link
                  to="/players/$playerName"
                  params={{ playerName: user.name }}
                  className="min-w-0 truncate text-[15px] font-semibold leading-tight after:absolute after:inset-0 after:content-['']"
                >
                  {base}
                </Link>
              </div>

              {FirstIcon && (
                <div className="flex min-w-0 items-center gap-1 text-xs leading-tight text-muted-foreground">
                  <FirstIcon className="size-3 shrink-0 opacity-70" />

                  <span className="truncate">{firstName}</span>

                  {platformNames.length > 1 && (
                    <span className="shrink-0 text-muted-foreground/70">
                      +{platformNames.length - 1}
                    </span>
                  )}
                </div>
              )}

              {extras.length > 0 && (
                <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs leading-tight text-muted-foreground">
                  {extras.map((extra) => (
                    <span key={extra} className="whitespace-nowrap">
                      {extra}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <MainStat cols={cols} user={user} />
          </li>
        );
      })}
    </ol>
  );
};
