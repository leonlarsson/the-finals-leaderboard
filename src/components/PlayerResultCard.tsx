import { Link } from "@tanstack/react-router";
import { FavoriteStarButton } from "@/components/FavoriteStarButton";
import {
  AppearanceChipBody,
  appearanceChipClass,
  ResultCardShell,
  SeasonAppearances,
} from "@/components/SeasonAppearances";
import { cn } from "@/lib/utils";
import type { BaseUserWithExtras } from "@/types";
import { panels } from "@/types";
import {
  clubBadgeClass,
  clubLinkTitle,
  officialNameToShow,
} from "@/utils/clubBadge";
import { Leaderboard, LeaderboardId } from "@/utils/leaderboards";

export type PlayerAppearance = {
  lb: Leaderboard;
  user: BaseUserWithExtras;
};

export type PlayerResult = {
  name: string;
  clubTag: string | undefined;
  officialClubName?: string;
  steamName: string;
  psnName: string;
  xboxName: string;
  appearances: PlayerAppearance[];
  bestRank: number;
};

export const PlayerResultCard = ({
  player,
  isFavorited,
  onToggleFavorite,
}: {
  player: PlayerResult;
  isFavorited?: boolean;
  onToggleFavorite?: () => void;
}) => {
  const hashIndex = player.name.lastIndexOf("#");
  const base = hashIndex !== -1 ? player.name.slice(0, hashIndex) : player.name;
  const tag = hashIndex !== -1 ? player.name.slice(hashIndex + 1) : null;

  const platforms = [
    player.steamName && `Steam ${player.steamName}`,
    player.xboxName && `Xbox ${player.xboxName}`,
    player.psnName && `PSN ${player.psnName}`,
  ].filter(Boolean);

  const officialName =
    player.clubTag &&
    officialNameToShow(player.clubTag, player.officialClubName);

  return (
    <ResultCardShell
      bestRank={player.bestRank}
      header={
        <>
          <Link
            to="/players/$playerName"
            params={{ playerName: player.name }}
            title={player.name}
            className="flex min-w-0 flex-wrap items-baseline gap-x-1 transition-colors hover:text-brand-red"
          >
            <span
              className={cn(
                "tf-title min-w-0 normal-case wrap-anywhere sm:text-xl",
                base.length > 12 ? "text-base" : "text-lg",
              )}
            >
              {base}
            </span>

            {tag && (
              <span className="shrink-0 text-sm font-medium text-muted-foreground">
                #{tag}
              </span>
            )}
          </Link>

          {(player.clubTag || platforms.length > 0) && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {player.clubTag && (
                <span className="flex items-center gap-1.5">
                  <Link
                    to="/clubs/$clubTag"
                    params={{ clubTag: player.clubTag }}
                    title={clubLinkTitle(player.officialClubName)}
                    className={cn(
                      clubBadgeClass(!!player.officialClubName),
                      "px-1.5 py-[3px] text-xs font-bold leading-none",
                    )}
                  >
                    {player.clubTag}
                  </Link>

                  {officialName && (
                    <span className="font-medium text-foreground/80">
                      {officialName}
                    </span>
                  )}
                </span>
              )}

              {platforms.map((p) => (
                <span key={p as string} className="min-w-0 break-all">
                  {p}
                </span>
              ))}
            </div>
          )}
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
      {player.appearances.length > 0 ? (
        <SeasonAppearances
          items={player.appearances}
          getLeaderboard={(a) => a.lb}
          getRank={(a) => a.user.rank}
          renderChip={({ lb, user }) => (
            <Link
              key={lb.id}
              to="/"
              search={{
                lb: lb.id as LeaderboardId,
                name: user.name,
                panel: panels.LEADERBOARD,
              }}
              title={lb.name}
              className={appearanceChipClass}
            >
              <AppearanceChipBody lb={lb} rank={user.rank} />
            </Link>
          )}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Not in the top 10K of any leaderboard.
        </p>
      )}
    </ResultCardShell>
  );
};
