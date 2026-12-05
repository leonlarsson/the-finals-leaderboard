import { Link } from "@tanstack/react-router";
import { UsersRoundIcon } from "lucide-react";
import { useState } from "react";
import { AppBarChart } from "@/components/AppBarChart";
import { PanelSection } from "@/components/panels/PanelParts";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { panels } from "@/types";
import { ClubApiClub, ClubApiLeaderboardEntry } from "@/utils/clubApi";
import {
  apiIdToWebId,
  defaultLeaderboardId,
  getSeasonGroup,
  LeaderboardId,
  leaderboards,
  seasonOrder,
} from "@/utils/leaderboards";
import { rankAxis, rankToBarValue } from "@/utils/rankScale";
import { currentSeason, stripSeasonPrefix } from "./clubSeason";
import { formatClubValue } from "./clubValue";

type ClubRankTabProps = {
  club: ClubApiClub;
  clubTag: string;
  /** Leaderboards the club has members on, linked to the Player ranks tab */
  memberLbIds: LeaderboardId[];
};

export const ClubRankTab = ({
  club,
  clubTag,
  memberLbIds,
}: ClubRankTabProps) => {
  const [standingsFilter, setStandingsFilter] = useState("");
  const [openStandingSeasons, setOpenStandingSeasons] = useState<string[]>([]);

  const isFiltering = standingsFilter.trim() !== "";

  const filteredStandings = club.leaderboards.filter((lb) => {
    const name =
      leaderboards[apiIdToWebId(lb.leaderboardId) as LeaderboardId]?.name ??
      lb.leaderboardId;

    return name.toLowerCase().includes(standingsFilter.trim().toLowerCase());
  });

  const standingGroups = new Map<string, ClubApiLeaderboardEntry[]>();

  for (const standing of filteredStandings) {
    const season = getSeasonGroup(apiIdToWebId(standing.leaderboardId));

    if (!standingGroups.has(season)) standingGroups.set(season, []);

    standingGroups.get(season)!.push(standing);
  }

  const currentStandings = standingGroups.get(currentSeason) ?? [];
  const previousStandingGroups = Array.from(standingGroups.entries())
    .filter(([season]) => season !== currentSeason)
    .sort(([a], [b]) => seasonOrder.indexOf(a) - seasonOrder.indexOf(b));
  const previousCount = previousStandingGroups.reduce(
    (acc, [, entries]) => acc + entries.length,
    0,
  );

  const lbName = (apiId: string) =>
    leaderboards[apiIdToWebId(apiId) as LeaderboardId]?.name ?? apiId;

  if (club.leaderboards.length === 0) {
    return (
      <p className="border bg-card p-5 text-sm text-muted-foreground">
        No leaderboards for this club.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      <PanelSection
        title={currentSeason}
        description="The club's rank among all clubs on each leaderboard, by its members' combined total."
        aside={
          <Input
            type="search"
            placeholder="Filter leaderboards..."
            className="sm:h-9 sm:w-60"
            value={standingsFilter}
            onChange={(e) => setStandingsFilter(e.target.value)}
          />
        }
        bare
      >
        {filteredStandings.length === 0 ? (
          <p className="border bg-card p-5 text-sm text-muted-foreground">
            No leaderboards match &ldquo;{standingsFilter}&rdquo;.
          </p>
        ) : currentStandings.length > 0 ? (
          <StandingTiles
            season={currentSeason}
            standings={currentStandings}
            clubTag={clubTag}
            memberLbIds={memberLbIds}
          />
        ) : (
          <p className="border bg-card p-5 text-sm text-muted-foreground">
            {isFiltering
              ? `No ${currentSeason} leaderboards match “${standingsFilter}”.`
              : `Not ranked on a ${currentSeason} leaderboard.`}
          </p>
        )}
      </PanelSection>

      {club.leaderboards.length >= 2 && (
        <PanelSection
          title="Rank across leaderboards"
          description="Taller bar, better finish."
        >
          <AppBarChart
            data={[...club.leaderboards]
              .sort((a, b) => b.clubRank - a.clubRank)
              .map((lb) => ({
                id: lb.leaderboardId,
                clubRank: lb.clubRank,
                name:
                  leaderboards[apiIdToWebId(lb.leaderboardId) as LeaderboardId]
                    ?.nameShort ?? lb.leaderboardId,
                Rank: rankToBarValue(lb.clubRank),
              }))}
            dataKey="Rank"
            yAxisFormatter={rankAxis.formatter}
            valueDomain={rankAxis.domain}
            yAxisTicks={rankAxis.ticks}
            tooltip={({ label, payload }) => {
              const clubRank = payload?.[0]?.payload?.clubRank as
                | number
                | undefined;
              const id = payload?.[0]?.payload?.id as string | undefined;

              return (
                <div className="flex flex-col gap-1 border bg-popover p-2 text-sm shadow-lg">
                  <span className="font-bold">{id ? lbName(id) : label}</span>

                  {typeof clubRank === "number" && (
                    <span>Club rank #{clubRank.toLocaleString("en")}</span>
                  )}
                </div>
              );
            }}
          />
        </PanelSection>
      )}

      {previousStandingGroups.length > 0 && (
        <PanelSection
          title="Previous seasons"
          description={`${previousCount.toLocaleString("en")} leaderboard${previousCount === 1 ? "" : "s"} from earlier seasons.`}
          bare
        >
          <Accordion
            type="multiple"
            className="border bg-card"
            // Open every season while filtering so matches aren't hidden
            value={
              isFiltering
                ? previousStandingGroups.map(([season]) => season)
                : openStandingSeasons
            }
            // Every season is forced open while filtering, so don't save that as the open seasons
            onValueChange={(seasons) => {
              if (!isFiltering) setOpenStandingSeasons(seasons);
            }}
          >
            {previousStandingGroups.map(([season, entries]) => {
              const best = Math.min(...entries.map((e) => e.clubRank));

              return (
                <AccordionItem
                  key={season}
                  value={season}
                  className="last:border-b-0"
                >
                  <AccordionTrigger className="gap-3 px-3 py-3.5 text-muted-foreground hover:text-foreground hover:no-underline sm:px-4">
                    <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4 gap-y-1.5 text-left">
                      <span className="tf-title text-base leading-none text-foreground">
                        {season}
                      </span>

                      <span className="text-xs leading-none">
                        Best{" "}
                        <span
                          className={cn(
                            "font-bold text-foreground",
                            best <= 3 && "text-brand-red",
                          )}
                        >
                          #{best.toLocaleString("en")}
                        </span>
                        {" · "}
                        {entries.length}{" "}
                        {entries.length === 1 ? "leaderboard" : "leaderboards"}
                      </span>
                    </span>
                  </AccordionTrigger>

                  <AccordionContent className="px-2 pb-2 sm:px-4 sm:pb-4">
                    <StandingTiles
                      season={season}
                      standings={entries}
                      clubTag={clubTag}
                      memberLbIds={memberLbIds}
                    />
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </PanelSection>
      )}
    </div>
  );
};

/** One tile per leaderboard, best club rank first */
const StandingTiles = ({
  season,
  standings,
  clubTag,
  memberLbIds,
}: {
  season: string;
  standings: ClubApiLeaderboardEntry[];
  clubTag: string;
  /** Leaderboards the club has members on, linked to the Player ranks tab */
  memberLbIds: LeaderboardId[];
}) => (
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
    {[...standings]
      .sort((a, b) => a.clubRank - b.clubRank)
      .map((standing) => (
        <StandingTile
          key={standing.leaderboardId}
          season={season}
          standing={standing}
          clubTag={clubTag}
          memberLbIds={memberLbIds}
        />
      ))}
  </div>
);

const StandingTile = ({
  season,
  standing,
  clubTag,
  memberLbIds,
}: {
  season: string;
  standing: ClubApiLeaderboardEntry;
  clubTag: string;
  memberLbIds: LeaderboardId[];
}) => {
  const webId = apiIdToWebId(standing.leaderboardId);
  const isKnown = webId in leaderboards;
  const name = isKnown
    ? leaderboards[webId as LeaderboardId].name
    : `Unknown leaderboard (${standing.leaderboardId})`;
  const shortName = isKnown ? stripSeasonPrefix(name, season) : name;
  const total = formatClubValue(webId, standing.totalValue);
  const nameClass =
    "line-clamp-2 text-[11px] font-bold uppercase leading-tight tracking-wide text-muted-foreground";

  return (
    <div
      className={cn(
        "group relative flex min-w-0 flex-col border bg-card transition-[border-color,box-shadow]",
        isKnown &&
          "hover:border-brand-red hover:shadow-[inset_4px_0_0_#d31f3c]",
      )}
    >
      <div className="flex flex-1 flex-col gap-2.5 p-3 sm:p-4">
        {isKnown ? (
          // Stretched over the tile so the whole tile is clickable
          <Link
            to="/"
            search={{
              lb: webId,
              panel: panels.CLUBS,
              clubTag: `exactCt:${clubTag}`,
            }}
            title={`View ${clubTag} on the ${name} leaderboard`}
            className={cn(
              nameClass,
              "transition-colors after:absolute after:inset-0 after:content-[''] group-hover:text-foreground",
            )}
          >
            {shortName}
          </Link>
        ) : (
          <span className={nameClass}>{shortName}</span>
        )}

        <span
          className={cn(
            "text-[32px] font-[850] italic leading-[0.8] tracking-[-0.05em] sm:text-[40px]",
            standing.clubRank <= 3 && "text-brand-red",
          )}
        >
          <span className="mr-0.5 text-[0.5em] not-italic text-muted-foreground">
            #
          </span>

          {standing.clubRank.toLocaleString("en")}
        </span>

        <span className="flex min-w-0 flex-col gap-1 text-xs leading-none text-muted-foreground">
          <span
            className="truncate text-sm font-semibold text-foreground"
            title={total}
          >
            {total}
          </span>

          <span>
            {standing.memberCount.toLocaleString("en")}{" "}
            {standing.memberCount === 1 ? "member" : "members"}
          </span>
        </span>
      </div>

      {memberLbIds.includes(webId as LeaderboardId) && (
        <Link
          to="/clubs/$clubTag"
          params={{ clubTag }}
          search={{
            tab: "player-ranks",
            view: "leaderboard",
            lb:
              webId === defaultLeaderboardId
                ? undefined
                : (webId as LeaderboardId),
          }}
          title="Show member rankings"
          className="relative z-10 flex items-center gap-1.5 border-t px-3 py-2.5 text-xs font-semibold uppercase leading-none text-muted-foreground transition-colors hover:text-brand-red max-sm:min-h-10 sm:px-4"
        >
          <UsersRoundIcon className="size-3.5" />

          <span className="max-[380px]:hidden">View members</span>

          <span className="min-[381px]:hidden">Members</span>
        </Link>
      )}
    </div>
  );
};
