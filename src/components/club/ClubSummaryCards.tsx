import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BaseUserWithExtras } from "@/types";
import { ClubApiClub } from "@/utils/clubApi";
import {
  apiIdToWebId,
  defaultLeaderboardId,
  getSeasonGroup,
  LeaderboardId,
  leaderboards,
  seasonOrder,
} from "@/utils/leaderboards";
import { splitPlayerName } from "@/utils/playerName";
import { ClubSearch } from "./clubSearch";
import { currentSeason } from "./clubSeason";
import { formatClubValue, isRankedSeasonLeaderboard } from "./clubValue";
import { useClubLeaderboard } from "./useClubLeaderboard";

/** Same look as the stats panels' `StatTiles`, for tiles that need a link or a coloured value */
export const clubTileClass =
  "flex min-w-0 flex-col gap-2 border bg-card p-3 sm:p-4";

export const ClubTileBody = ({
  label,
  value,
  sub,
  subTitle,
  valueClassName,
}: {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  /** Full text of the sub line, for when it gets cut off */
  subTitle?: string;
  valueClassName?: string;
}) => (
  <>
    <span className="truncate text-[11px] font-bold uppercase leading-none tracking-wide text-muted-foreground transition-colors group-hover:text-foreground">
      {label}
    </span>

    <span
      className={cn(
        "truncate pr-1 text-[28px] font-[850] italic leading-none tracking-[-0.04em] sm:text-3xl sm:leading-9",
        valueClassName,
      )}
    >
      {value}
    </span>

    {sub && (
      <span
        className="truncate text-xs leading-none text-muted-foreground"
        title={subTitle}
      >
        {sub}
      </span>
    )}
  </>
);

/** A rank as a tile value, with a small muted # and podium finishes in red */
export const RankValue = ({ rank }: { rank: number }) => (
  <span className={cn(rank <= 3 && "text-brand-red")}>
    <span className="mr-0.5 text-[0.55em] not-italic text-muted-foreground">
      #
    </span>

    {rank.toLocaleString("en")}
  </span>
);

type ClubSummaryCardsProps = {
  club: ClubApiClub;
  clubTag: string;
  /** Leaderboards the club has members on, in `leaderboards` order */
  memberLbIds: LeaderboardId[];
};

export const ClubSummaryCards = ({
  club,
  clubTag,
  memberLbIds,
}: ClubSummaryCardsProps) => {
  // Only ranked leaderboards, a #1 on a small event leaderboard would overstate the club
  const bestStanding = club.leaderboards
    .filter((lb) => {
      const webId = apiIdToWebId(lb.leaderboardId);

      return isRankedSeasonLeaderboard(webId);
    })
    .reduce<(typeof club.leaderboards)[number] | undefined>(
      // On a tie, the newest season
      (best, lb) =>
        !best ||
        lb.clubRank < best.clubRank ||
        (lb.clubRank === best.clubRank &&
          seasonOrder.indexOf(getSeasonGroup(apiIdToWebId(lb.leaderboardId))) <
            seasonOrder.indexOf(
              getSeasonGroup(apiIdToWebId(best.leaderboardId)),
            ))
          ? lb
          : best,
      undefined,
    );

  const currentSeasonStanding = club.leaderboards.find(
    (lb) => apiIdToWebId(lb.leaderboardId) === defaultLeaderboardId,
  );

  // The club's best player on the current season's ranked leaderboard
  const rankedQuery = useClubLeaderboard(
    memberLbIds.includes(defaultLeaderboardId)
      ? defaultLeaderboardId
      : undefined,
    clubTag,
  );
  const topPlayer = rankedQuery.data?.reduce<BaseUserWithExtras | undefined>(
    (best, user) => (!best || user.rank < best.rank ? user : best),
    undefined,
  );

  const oldestSeason = club.leaderboards
    .map((lb) => getSeasonGroup(apiIdToWebId(lb.leaderboardId)))
    .filter((season) => season !== "Other")
    .sort((a, b) => seasonOrder.indexOf(b) - seasonOrder.indexOf(a))[0];

  const clubRankTitle = (leaderboardName: string) =>
    `The club's rank among all clubs on ${leaderboardName}, by its members' combined total`;

  const currentSeasonDetail = currentSeasonStanding
    ? `${currentSeasonStanding.memberCount.toLocaleString("en")} in the top 10K · ${formatClubValue(defaultLeaderboardId, currentSeasonStanding.totalValue)}`
    : "Not ranked";

  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      <SummaryCard
        clubTag={clubTag}
        search={{}}
        title={
          bestStanding
            ? clubRankTitle(
                getSeasonGroup(apiIdToWebId(bestStanding.leaderboardId)),
              )
            : undefined
        }
        label="Best club rank"
        value={bestStanding ? <RankValue rank={bestStanding.clubRank} /> : "–"}
        detail={
          bestStanding
            ? getSeasonGroup(apiIdToWebId(bestStanding.leaderboardId))
            : "Not ranked"
        }
      />

      <SummaryCard
        clubTag={clubTag}
        search={{}}
        title={clubRankTitle(leaderboards[defaultLeaderboardId].name)}
        label={`${currentSeason} club rank`}
        value={
          currentSeasonStanding ? (
            <RankValue rank={currentSeasonStanding.clubRank} />
          ) : (
            "–"
          )
        }
        detail={currentSeasonDetail}
      />

      <SummaryCard
        clubTag={clubTag}
        search={topPlayer ? { tab: "player-ranks" } : undefined}
        title={`The club's best player on ${leaderboards[defaultLeaderboardId].name}`}
        label="Top player"
        value={
          rankedQuery.isLoading ? (
            <span className="text-muted-foreground">…</span>
          ) : topPlayer ? (
            <RankValue rank={topPlayer.rank} />
          ) : (
            "–"
          )
        }
        detail={
          topPlayer
            ? splitPlayerName(topPlayer.name).name
            : rankedQuery.isLoading
              ? undefined
              : `Not ranked in ${currentSeason}`
        }
      />

      <SummaryCard
        clubTag={clubTag}
        search={{}}
        label="Leaderboards"
        value={club.leaderboards.length.toLocaleString("en")}
        detail={oldestSeason ? `Since ${oldestSeason}` : undefined}
      />
    </div>
  );
};

const SummaryCard = ({
  clubTag,
  search,
  title,
  label,
  value,
  detail,
}: {
  clubTag: string;
  /** Links to this tab on the club page. Not clickable without it */
  search?: ClubSearch;
  title?: string;
  label: string;
  value: ReactNode;
  detail?: string;
}) => {
  const content = (
    <ClubTileBody label={label} value={value} sub={detail} subTitle={detail} />
  );

  if (!search) {
    return (
      <div className={clubTileClass} title={title}>
        {content}
      </div>
    );
  }

  return (
    <Link
      to="/clubs/$clubTag"
      params={{ clubTag }}
      search={search}
      title={title}
      className={cn(
        clubTileClass,
        "group transition-colors hover:border-foreground/50",
      )}
    >
      {content}
    </Link>
  );
};
