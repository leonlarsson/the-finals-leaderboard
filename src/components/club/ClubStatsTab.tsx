import { ChevronDown, ChevronUp, PieChartIcon } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { AppBarChart } from "@/components/AppBarChart";
import { ErrorState } from "@/components/ErrorState";
import { PlayStationIcon, SteamIcon, XboxIcon } from "@/components/icons";
import { LeaderboardCombobox } from "@/components/LeaderboardCombobox";
import LeagueImage from "@/components/LeagueImage";
import { leagueColor } from "@/components/LeaguePips";
import { PanelSection } from "@/components/panels/PanelParts";
import { SponsorImage } from "@/components/SponsorImage";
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
import leagues from "@/utils/leagues";
import { splitPlayerName } from "@/utils/playerName";
import { rankAxis, rankToBarValue } from "@/utils/rankScale";
import { ClubEmptyState } from "./ClubEmptyState";
import { ClubTileBody, clubTileClass } from "./ClubSummaryCards";
import { currentSeason, stripSeasonPrefix } from "./clubSeason";
import { formatClubValue, isRankedSeasonLeaderboard } from "./clubValue";
import {
  ClubLeaderboardsResult,
  useClubLeaderboard,
  useClubLeaderboards,
} from "./useClubLeaderboard";

const chartClass = "h-[300px]";

// Capped so a long line wraps instead of widening the page on phones
const tooltipClass =
  "flex max-w-56 flex-col gap-1 border bg-popover p-2 text-sm shadow-lg";

type ClubStatsTabProps = {
  club: ClubApiClub;
  clubTag: string;
  /** Leaderboards the club has members on, in `leaderboards` order */
  memberLbIds: LeaderboardId[];
  /** The current season's leaderboards out of `memberLbIds` */
  seasonLbIds: LeaderboardId[];
};

/** The club across seasons, and breakdowns of its members this season */
export const ClubStatsTab = ({
  club,
  clubTag,
  memberLbIds,
  seasonLbIds,
}: ClubStatsTabProps) => {
  // Same queries as the Player ranks tab, so switching between them is instant
  const queries = useClubLeaderboards(seasonLbIds, clubTag);

  // Leagues and rank brackets can be picked per season, from the ranked leaderboards the club is on
  const rankedLbIds = useMemo(
    () =>
      memberLbIds.filter(
        (id) =>
          isRankedSeasonLeaderboard(id) &&
          (leagues as Record<string, string[] | undefined>)[id] !== undefined,
      ),
    [memberLbIds],
  );

  return (
    <div className="flex flex-col gap-10">
      {/* Works for clubs that aren't active this season too */}
      <ClubRankBySeason club={club} />

      {rankedLbIds.length > 0 && (
        <SeasonBreakdown clubTag={clubTag} rankedLbIds={rankedLbIds} />
      )}

      <CurrentSeasonStats seasonLbIds={seasonLbIds} queries={queries} />
    </div>
  );
};

/** The sections that need this season's leaderboards */
const CurrentSeasonStats = ({
  seasonLbIds,
  queries,
}: {
  seasonLbIds: LeaderboardId[];
  queries: ClubLeaderboardsResult;
}) => {
  if (seasonLbIds.length === 0) {
    return (
      <ClubEmptyState
        icon={PieChartIcon}
        title={`Not active in ${currentSeason}`}
        description={`No members are in the top 10K of a ${currentSeason} leaderboard, so there are no stats for this season.`}
      />
    );
  }

  if (queries.isError) {
    return (
      <ErrorState
        title="Failed to load leaderboard data"
        onRetry={queries.refetchFailed}
      />
    );
  }

  if (queries.isLoading) {
    return (
      <div className="flex flex-col gap-10">
        {[120, 320].map((height, i) => (
          <div key={i} className="flex flex-col gap-3">
            <div className="h-6 w-40 animate-pulse bg-muted" />

            <div className="h-4 w-64 max-w-full animate-pulse bg-muted" />

            <div className="border bg-card p-4 sm:p-5">
              <div className="animate-pulse bg-muted" style={{ height }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const rowsFor = (id: LeaderboardId | undefined) =>
    id ? (queries.data[seasonLbIds.indexOf(id)] ?? []) : [];

  const rankedRows = rowsFor(
    seasonLbIds.includes(defaultLeaderboardId)
      ? defaultLeaderboardId
      : undefined,
  );
  const sponsorRows = rowsFor(
    seasonLbIds.find((id) =>
      (leaderboards[id].tableColumns as string[]).includes("sponsor"),
    ),
  );
  const allRows = seasonLbIds.flatMap((id) => rowsFor(id));

  return (
    <>
      {rankedRows.some((user) => user.change !== undefined) && (
        <Movement rows={rankedRows} />
      )}

      <ModePopularity
        modes={seasonLbIds.map((id) => ({ id, members: rowsFor(id).length }))}
      />

      {(sponsorRows.length > 0 || allRows.length > 0) && (
        <div className="grid gap-10 md:grid-cols-2 md:gap-4">
          {sponsorRows.length > 0 && <SponsorSplit rows={sponsorRows} />}

          {allRows.length > 0 && <PlatformSplit rows={allRows} />}
        </div>
      )}
    </>
  );
};

/** Tiles in two columns on phones, so short numbers don't each take a full row */
const TileGrid = ({
  columns,
  children,
}: {
  columns: 2 | 4;
  children: ReactNode;
}) => (
  <div
    className={cn("grid grid-cols-2 gap-2", columns === 4 && "lg:grid-cols-4")}
  >
    {children}
  </div>
);

const Tile = (props: Parameters<typeof ClubTileBody>[0]) => (
  <div className={clubTileClass}>
    <ClubTileBody {...props} />
  </div>
);

const LeagueChart = ({
  rows,
  leaderboardId,
}: {
  rows: BaseUserWithExtras[];
  leaderboardId: LeaderboardId;
}) => {
  const leagueNames =
    (leagues as Record<string, string[] | undefined>)[leaderboardId] ?? [];
  const counts = leagueNames.map((league) => ({
    name: league,
    Members: rows.filter((user) => user.league === league).length,
  }));

  // Skip the empty low leagues so the populated ones get the width
  const first = counts.findIndex((count) => count.Members > 0);

  return (
    <AppBarChart
      className={chartClass}
      data={first > 0 ? counts.slice(first) : counts}
      dataKey="Members"
      barColor={(entry) => leagueColor(String(entry.name))}
      yAxisFormatter={(v) => v.toLocaleString("en")}
      allowDecimals={false}
      tooltip={({ label, payload }) => {
        const amount = payload?.[0]?.value as number | undefined;

        return (
          <div className={tooltipClass}>
            <div className="flex items-center gap-1.5">
              {/* The tooltip also renders without a hovered league */}
              {leagueNames.includes(label as string) && (
                <LeagueImage league={label as string} size={28} />
              )}

              <span className="font-bold">{label}</span>
            </div>

            {typeof amount === "number" && (
              <span>
                {amount.toLocaleString("en")}{" "}
                {amount === 1 ? "member" : "members"}
              </span>
            )}
          </div>
        );
      }}
    />
  );
};

/** A list row with an icon, a name, a share bar and a count on the right */
const SplitRow = ({
  icon,
  label,
  share,
  value,
  sub,
}: {
  icon: ReactNode;
  label: string;
  /** 0 to 1, drawn as a bar under the name */
  share: number;
  value: string;
  sub?: string;
}) => (
  <li className="flex min-h-14 items-center gap-3 border-b px-3 py-2.5 last:border-b-0 sm:px-4">
    <span className="flex w-7 shrink-0 justify-center">{icon}</span>

    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className="truncate text-sm font-bold leading-none">{label}</span>

      <span className="h-1 bg-muted">
        <span
          className="block h-full bg-brand-red"
          style={{ width: `${Math.round(share * 100)}%` }}
        />
      </span>
    </span>

    <span className="flex shrink-0 flex-col items-end gap-1 text-right leading-none">
      <span className="text-sm font-bold tabular-nums">{value}</span>

      {sub && (
        <span className="text-xs tabular-nums text-muted-foreground">
          {sub}
        </span>
      )}
    </span>
  </li>
);

const SponsorSplit = ({ rows }: { rows: BaseUserWithExtras[] }) => {
  const sponsors = Object.entries(
    rows.reduce<Record<string, { members: number; fans: number }>>(
      (acc, user) => {
        if (!user.sponsor) return acc;

        acc[user.sponsor] ??= { members: 0, fans: 0 };
        acc[user.sponsor].members += 1;
        acc[user.sponsor].fans += user.fans ?? 0;

        return acc;
      },
      {},
    ),
  ).sort(([, a], [, b]) => b.members - a.members || b.fans - a.fans);
  const signed = sponsors.reduce((sum, [, { members }]) => sum + members, 0);

  return (
    <PanelSection
      title="Sponsors"
      description="Which sponsors the club's members picked this season."
      bare
    >
      <ol className="border bg-card">
        {sponsors.map(([sponsor, { members, fans }]) => (
          <SplitRow
            key={sponsor}
            icon={<SponsorImage sponsor={sponsor} size={24} useIcon />}
            label={sponsor}
            share={signed ? members / signed : 0}
            value={`${members.toLocaleString("en")} ${members === 1 ? "member" : "members"}`}
            sub={`${fans.toLocaleString("en")} fans`}
          />
        ))}
      </ol>
    </PanelSection>
  );
};

const PlatformSplit = ({ rows }: { rows: BaseUserWithExtras[] }) => {
  // A member can show up on several leaderboards and link several platforms
  const platformsByMember = new Map<string, Set<string>>();

  for (const user of rows) {
    const key = user.name.toLowerCase();

    if (!platformsByMember.has(key)) platformsByMember.set(key, new Set());

    const memberPlatforms = platformsByMember.get(key)!;

    if (user.steamName) memberPlatforms.add("steam");
    if (user.xboxName) memberPlatforms.add("xbox");
    if (user.psnName) memberPlatforms.add("psn");
  }

  const count = (platform: string) =>
    Array.from(platformsByMember.values()).filter((set) => set.has(platform))
      .length;

  const platformCards = [
    { label: "Steam", icon: SteamIcon, members: count("steam") },
    { label: "Xbox", icon: XboxIcon, members: count("xbox") },
    { label: "PlayStation", icon: PlayStationIcon, members: count("psn") },
  ];

  return (
    <PanelSection
      title="Platforms"
      description="Linked platform accounts. Members can have more than one."
      bare
    >
      <ol className="border bg-card">
        {platformCards.map(({ label, icon: Icon, members }) => (
          <SplitRow
            key={label}
            icon={<Icon className="size-5" />}
            label={label}
            share={
              platformsByMember.size ? members / platformsByMember.size : 0
            }
            value={`${members.toLocaleString("en")} ${members === 1 ? "member" : "members"}`}
          />
        ))}
      </ol>
    </PanelSection>
  );
};

/** The club's rank among all clubs on each season's ranked leaderboard, oldest season first */
const ClubRankBySeason = ({ club }: { club: ClubApiClub }) => {
  const seasons = club.leaderboards
    .map((lb) => ({ ...lb, webId: apiIdToWebId(lb.leaderboardId) }))
    .filter(({ webId }) => isRankedSeasonLeaderboard(webId))
    .sort(
      (a, b) =>
        seasonOrder.indexOf(getSeasonGroup(b.webId)) -
        seasonOrder.indexOf(getSeasonGroup(a.webId)),
    );

  // One season isn't a trend
  if (seasons.length < 2) return null;

  return (
    <PanelSection
      title="Club rank by season"
      description="The club's rank among all clubs on each season's ranked leaderboard. Taller bar, better finish."
    >
      <AppBarChart
        className={chartClass}
        data={seasons.map((season) => ({
          name: leaderboards[season.webId as LeaderboardId].nameShort,
          Rank: rankToBarValue(season.clubRank),
        }))}
        dataKey="Rank"
        yAxisFormatter={rankAxis.formatter}
        valueDomain={rankAxis.domain}
        yAxisTicks={rankAxis.ticks}
        tooltip={({ label }) => {
          const season = seasons.find(
            (s) => leaderboards[s.webId as LeaderboardId].nameShort === label,
          );

          return (
            <div className={tooltipClass}>
              <span className="font-bold">
                {season ? getSeasonGroup(season.webId) : label}
              </span>

              {season && (
                <span>Club rank #{season.clubRank.toLocaleString("en")}</span>
              )}

              {season && (
                <span className="text-muted-foreground">
                  {season.memberCount.toLocaleString("en")}{" "}
                  {season.memberCount === 1 ? "member" : "members"} ·{" "}
                  {formatClubValue(season.webId, season.totalValue)}
                </span>
              )}
            </div>
          );
        }}
      />
    </PanelSection>
  );
};

/** How many ranked members are in the top 100, 500, 1K and 5K */
const RankBrackets = ({ rows }: { rows: BaseUserWithExtras[] }) => {
  // No top 10K bracket, it's always every member since only the top 10K has data
  const brackets = [100, 500, 1_000, 5_000];
  const scores = rows
    .map((user) => user.rankScore ?? user.fame)
    .filter((score): score is number => score !== undefined && score !== null);
  const bestScore = scores.length ? Math.max(...scores) : undefined;
  const averageScore = scores.length
    ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
    : undefined;

  return (
    <div className="flex flex-col gap-2">
      <TileGrid columns={4}>
        {brackets.map((bracket) => (
          <Tile
            key={bracket}
            label={`Top ${bracket >= 1_000 ? `${bracket / 1_000}K` : bracket}`}
            value={rows
              .filter((user) => user.rank <= bracket)
              .length.toLocaleString("en")}
            sub="Members"
          />
        ))}
      </TileGrid>

      {bestScore !== undefined && averageScore !== undefined && (
        <TileGrid columns={2}>
          <Tile
            label="Best rank score"
            value={bestScore.toLocaleString("en")}
          />

          <Tile
            label="Average rank score"
            value={averageScore.toLocaleString("en")}
          />
        </TileGrid>
      )}
    </div>
  );
};

/** How the ranked members moved in the last 24 hours */
const Movement = ({ rows }: { rows: BaseUserWithExtras[] }) => {
  // The change is the rank change on the game's full leaderboard, so it also covers players
  // that were outside the top 10K yesterday
  const climbed = rows.filter((user) => user.change > 0);
  const dropped = rows.filter((user) => user.change < 0);
  const biggestClimb = climbed.reduce<BaseUserWithExtras | undefined>(
    (best, user) => (!best || user.change > best.change ? user : best),
    undefined,
  );
  const biggestDrop = dropped.reduce<BaseUserWithExtras | undefined>(
    (worst, user) => (!worst || user.change < worst.change ? user : worst),
    undefined,
  );

  return (
    <PanelSection
      title="Last 24 hours"
      description={`How the club's members moved on ${leaderboards[defaultLeaderboardId].name}.`}
      bare
    >
      {/* No "unchanged" count: ranks shift whenever others play, so it's practically always 0.
          No summed change either: one jump from outside the top 10K outweighs everyone else */}
      <TileGrid columns={4}>
        <Tile
          label="Climbed"
          value={climbed.length.toLocaleString("en")}
          valueClassName={climbed.length > 0 ? "text-up" : undefined}
          sub="Members"
        />

        <Tile
          label="Dropped"
          value={dropped.length.toLocaleString("en")}
          valueClassName={dropped.length > 0 ? "text-brand-red" : undefined}
          sub="Members"
        />

        {biggestClimb && (
          <Tile
            label="Biggest climb"
            value={
              <span className="inline-flex items-center text-up">
                <ChevronUp className="size-6 shrink-0" strokeWidth={3} />

                {biggestClimb.change.toLocaleString("en")}
              </span>
            }
            sub={splitPlayerName(biggestClimb.name).name}
            subTitle={biggestClimb.name}
          />
        )}

        {biggestDrop && (
          <Tile
            label="Biggest drop"
            value={
              <span className="inline-flex items-center text-brand-red">
                <ChevronDown className="size-6 shrink-0" strokeWidth={3} />

                {Math.abs(biggestDrop.change).toLocaleString("en")}
              </span>
            }
            sub={splitPlayerName(biggestDrop.name).name}
            subTitle={biggestDrop.name}
          />
        )}
      </TileGrid>
    </PanelSection>
  );
};

/** How many members are in the top 10K of each current season leaderboard */
const ModePopularity = ({
  modes,
}: {
  modes: { id: LeaderboardId; members: number }[];
}) => {
  if (modes.length < 2) return null;

  const sorted = [...modes].sort((a, b) => b.members - a.members);

  return (
    <PanelSection
      title="Leaderboards"
      description={`Members in the top 10K of each ${currentSeason} leaderboard.`}
    >
      <AppBarChart
        orientation="bars"
        className={cn(chartClass, "h-[320px]")}
        data={sorted.map(({ id, members }) => ({
          name: stripSeasonPrefix(leaderboards[id].name, currentSeason),
          Members: members,
        }))}
        dataKey="Members"
        xAxisFormatter={(v) => v.toLocaleString("en")}
        allowDecimals={false}
        yAxisWidth={120}
        tooltip={({ label, payload }) => {
          const amount = payload?.[0]?.value as number | undefined;

          return (
            <div className={tooltipClass}>
              <span className="font-bold">{label}</span>

              {typeof amount === "number" && (
                <span>
                  {amount.toLocaleString("en")}{" "}
                  {amount === 1 ? "member" : "members"}
                </span>
              )}
            </div>
          );
        }}
      />
    </PanelSection>
  );
};

/** Leagues and rank brackets for one season, picked next to the section title */
const SeasonBreakdown = ({
  clubTag,
  rankedLbIds,
}: {
  clubTag: string;
  /** Ranked season leaderboards the club has data on, newest first */
  rankedLbIds: LeaderboardId[];
}) => {
  const [selectedLbId, setSelectedLbId] = useState<LeaderboardId>(
    rankedLbIds.includes(defaultLeaderboardId)
      ? defaultLeaderboardId
      : rankedLbIds[0],
  );
  const rankedLbIdSet = useMemo(() => new Set(rankedLbIds), [rankedLbIds]);
  // The current season is the same request as the other tabs, older ones load when picked
  const query = useClubLeaderboard(selectedLbId, clubTag);
  const rows = query.data ?? [];
  const seasonName = leaderboards[selectedLbId].name;

  return (
    <PanelSection
      title="Leagues and ranks"
      description={
        query.data
          ? `${rows.length.toLocaleString("en")} ${rows.length === 1 ? "member" : "members"} in the top 10K of ${seasonName}.`
          : `Members in the top 10K of ${seasonName}.`
      }
      aside={
        <LeaderboardCombobox
          currentLeaderboard={leaderboards[selectedLbId]}
          onSelect={setSelectedLbId}
          availableIds={rankedLbIdSet}
        />
      }
      bare
    >
      {query.isError ? (
        <ErrorState
          title="Failed to load leaderboard data"
          onRetry={() => query.refetch()}
        />
      ) : query.isLoading ? (
        <div className="flex flex-col gap-2">
          <div className="border bg-card p-4 sm:p-5">
            <div className="h-[300px] animate-pulse bg-muted" />
          </div>

          <div className="h-[180px] animate-pulse border bg-card" />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="border bg-card p-4 sm:p-5">
            <LeagueChart rows={rows} leaderboardId={selectedLbId} />
          </div>

          <RankBrackets rows={rows} />
        </div>
      )}
    </PanelSection>
  );
};
