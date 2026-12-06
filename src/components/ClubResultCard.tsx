import { Link } from "@tanstack/react-router";
import { FavoriteStarButton } from "@/components/FavoriteStarButton";
import {
  AppearanceChipBody,
  appearanceChipClass,
  ResultCardShell,
  SeasonAppearances,
} from "@/components/SeasonAppearances";
import { cn } from "@/lib/utils";
import { panels } from "@/types";
import type { ClubApiClub } from "@/utils/clubApi";
import { clubBadgeClass, officialNameToShow } from "@/utils/clubBadge";
import {
  apiIdToWebId,
  Leaderboard,
  LeaderboardId,
  leaderboards,
} from "@/utils/leaderboards";

export type ClubResult = ClubApiClub & { bestRank: number };

export const ClubResultCard = ({
  club,
  isFavorited,
  onToggleFavorite,
}: {
  club: ClubResult;
  isFavorited?: boolean;
  onToggleFavorite?: () => void;
}) => {
  const appearances = club.leaderboards.flatMap((entry) => {
    const lb = leaderboards[
      apiIdToWebId(entry.leaderboardId) as LeaderboardId
    ] as Leaderboard | undefined;

    return lb ? [{ lb, rank: entry.clubRank }] : [];
  });

  const officialName = officialNameToShow(club.clubTag, club.officialClubName);

  return (
    <ResultCardShell
      bestRank={club.bestRank}
      header={
        <>
          <Link
            to="/clubs/$clubTag"
            params={{ clubTag: club.clubTag }}
            title={club.officialClubName ?? undefined}
            className="w-fit max-w-full"
          >
            <span
              className={cn(
                clubBadgeClass(!!club.officialClubName),
                "block truncate px-2 py-1 text-lg font-[850] leading-none",
              )}
            >
              {club.clubTag}
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {officialName && (
              <span className="font-medium text-foreground/80">
                {officialName}
              </span>
            )}

            <span>
              {club.members.length.toLocaleString("en")}{" "}
              {club.members.length === 1 ? "member" : "members"} in the top 10K
            </span>
          </div>
        </>
      }
      actions={
        onToggleFavorite && (
          <FavoriteStarButton
            favorited={!!isFavorited}
            onToggle={onToggleFavorite}
            size="size-5"
          />
        )
      }
    >
      {appearances.length > 0 ? (
        <SeasonAppearances
          items={appearances}
          getLeaderboard={(a) => a.lb}
          getRank={(a) => a.rank}
          renderChip={({ lb, rank }) => (
            <Link
              key={lb.id}
              to="/"
              search={{
                lb: lb.id as LeaderboardId,
                panel: panels.CLUBS,
                clubTag: `exactCt:${club.clubTag}`,
              }}
              title={lb.name}
              className={appearanceChipClass}
            >
              <AppearanceChipBody lb={lb} rank={rank} />
            </Link>
          )}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Not on any club leaderboard.
        </p>
      )}
    </ResultCardShell>
  );
};
