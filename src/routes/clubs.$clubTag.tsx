import { skipToken, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ChevronDownIcon,
  ExternalLinkIcon,
  SearchIcon,
  StarIcon,
} from "lucide-react";
import { ReactNode, useEffect, useMemo, useState } from "react";
import { AppBarChart } from "@/components/AppBarChart";
import { ErrorState } from "@/components/ErrorState";
import { LeaderboardCombobox } from "@/components/LeaderboardCombobox";
import { NoMatch } from "@/components/NoMatch";
import { PageWrapper } from "@/components/PageWrapper";
import { PanelSection } from "@/components/panels/PanelParts";
import { LeaderboardDataTable } from "@/components/tables/LeaderboardDataTable";
import { getLeaderboardTableColumns } from "@/components/tables/LeaderboardDataTableColumns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useClubFavorites } from "@/hooks/useClubFavorites";
import { cn } from "@/lib/utils";
import { BaseUserWithExtras, panels, platforms } from "@/types";
import { fetchClub } from "@/utils/clubApi";
import { fetchData } from "@/utils/fetchData";
import {
  apiIdToWebId,
  defaultLeaderboardId,
  LeaderboardId,
  leaderboards,
} from "@/utils/leaderboards";
import { rankAxis, rankToBarValue } from "@/utils/rankScale";

const STANDINGS_PREVIEW = 8;
const ROSTER_PREVIEW = 24;

// Newest leaderboard first, unknown ids last
const leaderboardOrder = Object.keys(leaderboards);
const leaderboardSortIndex = (apiId: string) => {
  const i = leaderboardOrder.indexOf(apiIdToWebId(apiId));

  return i === -1 ? leaderboardOrder.length : i;
};

export const Route = createFileRoute("/clubs/$clubTag")({
  component: RouteComponent,
});

function RouteComponent() {
  const { clubTag } = Route.useParams();
  const { isClubFavorite, toggleClubFavorite } = useClubFavorites();
  const [standingsFilter, setStandingsFilter] = useState("");
  const [playersFilter, setPlayersFilter] = useState("");
  const [showAllStandings, setShowAllStandings] = useState(false);
  const [showAllMembers, setShowAllMembers] = useState(false);

  const query = useQuery({
    queryKey: ["club", clubTag],
    queryFn: ({ signal }) => fetchClub(clubTag, { withMembers: true, signal }),
    staleTime: Infinity,
  });

  // The URL tag can be any casing, the API returns the club's real one
  const displayTag = query.data?.clubTag ?? clubTag;

  useEffect(() => {
    document.title = `[${displayTag}] · Enhanced Leaderboard – THE FINALS`;

    return () => {
      document.title = "Enhanced Leaderboard – THE FINALS";
    };
  }, [displayTag]);

  // Member leaderboards: only leaderboards where the club has members in the top 10K
  // Kept in the same order as `leaderboards` (newest first)
  const memberLbIds = useMemo(() => {
    const clubLbIds = new Set(
      (query.data?.leaderboards ?? []).map((lb) =>
        apiIdToWebId(lb.leaderboardId),
      ),
    );

    return Object.values(leaderboards)
      .filter((lb) => lb.enabled && clubLbIds.has(lb.id))
      .map((lb) => lb.id as LeaderboardId);
  }, [query.data?.leaderboards]);

  const [selectedMemberLb, setSelectedMemberLb] = useState<LeaderboardId>();
  const memberLbId =
    selectedMemberLb && memberLbIds.includes(selectedMemberLb)
      ? selectedMemberLb
      : memberLbIds.includes(defaultLeaderboardId)
        ? defaultLeaderboardId
        : memberLbIds[0];

  const memberLbIdSet = useMemo(() => new Set(memberLbIds), [memberLbIds]);

  // Members of this club in the top 10K of the selected leaderboard, known before its data loads
  const memberLbMemberCount = query.data?.leaderboards.find(
    (lb) => apiIdToWebId(lb.leaderboardId) === memberLbId,
  )?.memberCount;

  const memberLbQuery = useQuery({
    queryKey: ["leaderboard", memberLbId, platforms.CROSSPLAY],
    queryFn: memberLbId
      ? () => fetchData(memberLbId, platforms.CROSSPLAY)
      : skipToken,
    staleTime: Infinity,
  });

  // TanStack Table expects a stable columns reference
  const memberColumns = useMemo(
    () =>
      memberLbId
        ? getLeaderboardTableColumns(memberLbId, platforms.CROSSPLAY)
        : [],
    [memberLbId],
  );

  const memberLbUsers = useMemo(
    () =>
      ((memberLbQuery.data ?? []) as BaseUserWithExtras[]).filter(
        (user) => user.clubTag?.toLowerCase() === clubTag.toLowerCase(),
      ),
    [memberLbQuery.data, clubTag],
  );

  if (query.isLoading) {
    return (
      <PageWrapper title={clubTag} meta="Loading club data..."></PageWrapper>
    );
  }

  if (query.isError) {
    return (
      <PageWrapper title={clubTag} meta="Could not load this club.">
        <ErrorState
          title="Failed to load club data"
          onRetry={() => query.refetch()}
        />
      </PageWrapper>
    );
  }

  const club = query.data;

  if (!club) {
    return (
      <PageWrapper
        title={clubTag}
        meta="No players from this club are in the top 10K right now."
      >
        <NoMatch
          eyebrow={`Club ${clubTag}`}
          title="Not on the board"
          tips={[
            "Check the spelling of the club tag.",
            "The club needs at least one member in the top 10K of a leaderboard to show up.",
            "Rosters change. Try again later.",
          ]}
        />

        <Button variant="outline" size="sm" className="self-start" asChild>
          <Link to="/clubs" search={{ q: clubTag }}>
            <SearchIcon />
            Search clubs
          </Link>
        </Button>
      </PageWrapper>
    );
  }

  const favorited = isClubFavorite(club.clubTag);

  const filteredStandings = club.leaderboards
    .filter((lb) => {
      const name =
        leaderboards[apiIdToWebId(lb.leaderboardId) as LeaderboardId]?.name ??
        lb.leaderboardId;

      return name.toLowerCase().includes(standingsFilter.trim().toLowerCase());
    })
    .sort(
      (a, b) =>
        leaderboardSortIndex(a.leaderboardId) -
        leaderboardSortIndex(b.leaderboardId),
    );
  const visibleStandings =
    showAllStandings || standingsFilter.trim()
      ? filteredStandings
      : filteredStandings.slice(0, STANDINGS_PREVIEW);

  const filteredMembers = club.members
    .filter((member) =>
      member.name.toLowerCase().includes(playersFilter.trim().toLowerCase()),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  const visibleMembers =
    showAllMembers || playersFilter.trim()
      ? filteredMembers
      : filteredMembers.slice(0, ROSTER_PREVIEW);

  return (
    <PageWrapper
      title={club.clubTag}
      meta={
        <>
          {club.members.length.toLocaleString("en")}{" "}
          {club.members.length === 1 ? "member" : "members"} in the top 10K of
          any leaderboard. Data can be up to 4 hours old.
        </>
      }
      actions={
        <Button
          variant="band"
          size="sm"
          onClick={() => toggleClubFavorite(club.clubTag)}
          className={cn(
            "max-sm:size-11",
            favorited && "border-white bg-white text-brand-red",
          )}
          title={favorited ? "Remove from favorites" : "Add to favorites"}
        >
          <StarIcon className={cn(favorited && "fill-current")} />

          <span className="hidden sm:inline">
            {favorited ? "Saved" : "Favorite"}
          </span>
        </Button>
      }
    >
      <div className="flex flex-col gap-10">
        <Section
          title="Standings"
          aside={
            club.leaderboards.length > STANDINGS_PREVIEW && (
              <Input
                type="search"
                placeholder="Filter leaderboards..."
                className="h-9 sm:w-60"
                value={standingsFilter}
                onChange={(e) => setStandingsFilter(e.target.value)}
              />
            )
          }
        >
          {filteredStandings.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No leaderboards match &ldquo;{standingsFilter}&rdquo;.
            </p>
          ) : (
            <div className="grid gap-1.5 sm:grid-cols-2 sm:gap-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleStandings.map((standing) => (
                <Link
                  key={standing.leaderboardId}
                  to="/"
                  search={{
                    lb: apiIdToWebId(standing.leaderboardId),
                    panel: panels.CLUBS,
                    clubTag: `exactCt:${club.clubTag}`,
                  }}
                  className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 border bg-card px-3 py-2.5 transition-[border-color,box-shadow] hover:border-brand-red hover:shadow-[inset_4px_0_0_#d31f3c] sm:items-end sm:gap-y-3 sm:p-4"
                >
                  <span className="col-start-1 row-start-1 line-clamp-2 text-xs font-semibold uppercase text-muted-foreground sm:col-span-2">
                    {leaderboards[
                      apiIdToWebId(standing.leaderboardId) as LeaderboardId
                    ]?.name ?? `Unknown (${standing.leaderboardId})`}
                  </span>

                  <span
                    className={cn(
                      "col-start-2 row-span-2 row-start-1 text-[30px] font-[850] italic leading-[0.8] tracking-[-0.05em] sm:col-start-1 sm:row-span-1 sm:row-start-2 sm:text-[40px]",
                      standing.clubRank <= 3 && "text-brand-red",
                    )}
                  >
                    <span className="mr-0.5 text-[0.5em] text-muted-foreground">
                      #
                    </span>

                    {standing.clubRank.toLocaleString("en")}
                  </span>

                  <span className="col-start-1 row-start-2 flex items-baseline gap-1.5 text-xs leading-none text-muted-foreground sm:col-start-2 sm:flex-col sm:items-end sm:gap-1 sm:text-right">
                    Combined
                    <span className="text-sm font-semibold text-foreground">
                      {standing.totalValue.toLocaleString("en")}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}

          {!standingsFilter.trim() &&
            filteredStandings.length > STANDINGS_PREVIEW && (
              <ShowAllToggle
                expanded={showAllStandings}
                onToggle={() => setShowAllStandings((v) => !v)}
                label={`Show all ${filteredStandings.length} leaderboards`}
              />
            )}
        </Section>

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
                    leaderboards[
                      apiIdToWebId(lb.leaderboardId) as LeaderboardId
                    ]?.nameShort ?? lb.leaderboardId,
                  Rank: rankToBarValue(lb.clubRank),
                }))}
              dataKey="Rank"
              yAxisFormatter={rankAxis.formatter}
              yAxisDomain={rankAxis.domain}
              yAxisTicks={rankAxis.ticks}
              tooltip={({ label, payload }) => {
                const clubRank = payload?.[0]?.payload?.clubRank as
                  | number
                  | undefined;
                const lbId = payload?.[0]?.payload?.id as string | undefined;
                const lbName =
                  leaderboards[apiIdToWebId(lbId ?? "") as LeaderboardId]
                    ?.name ?? label;

                return (
                  <div className="flex flex-col gap-1 border bg-popover p-2 text-sm shadow-lg">
                    <span className="font-medium">{lbName}</span>

                    {typeof clubRank === "number" && (
                      <span>Rank #{clubRank.toLocaleString("en")}</span>
                    )}
                  </div>
                );
              }}
            />
          </PanelSection>
        )}

        {memberLbId && (
          <div className="flex flex-col gap-3">
            <h2 className="tf-title text-xl">Member leaderboards</h2>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {(["select1", "select2"] as const)
                .filter((group) =>
                  memberLbIds.some((id) => leaderboards[id].group === group),
                )
                .map((group) => (
                  <LeaderboardCombobox
                    key={group}
                    group={group}
                    currentLeaderboard={leaderboards[memberLbId]}
                    onSelect={setSelectedMemberLb}
                    availableIds={memberLbIdSet}
                  />
                ))}
            </div>

            {memberLbQuery.isError ? (
              <ErrorState
                title="Failed to load leaderboard data"
                onRetry={() => memberLbQuery.refetch()}
              />
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span>
                    <span className="font-medium">
                      {(memberLbMemberCount ?? 0).toLocaleString("en")}
                    </span>{" "}
                    {memberLbMemberCount === 1 ? "member is" : "members are"} in
                    the top 10K of {leaderboards[memberLbId].name}.
                  </span>

                  <Link
                    to="/"
                    search={{
                      lb: memberLbId,
                      name: `clubTag:${club.clubTag}`,
                    }}
                    className="flex items-center gap-1 font-medium transition-colors hover:text-brand-red"
                  >
                    <ExternalLinkIcon className="size-3.5" />
                    View on main leaderboard
                  </Link>
                </div>

                <LeaderboardDataTable
                  key={memberLbId}
                  leaderboardId={memberLbId}
                  showToolbar={false}
                  queryState={{
                    isLoading: memberLbQuery.isLoading,
                    isRefetching: memberLbQuery.isRefetching,
                  }}
                  columns={memberColumns}
                  data={memberLbUsers}
                />
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col gap-3">
          <h2 className="tf-title text-xl">Roster</h2>

          {club.members.length > 0 && (
            <Input
              type="search"
              placeholder="Filter players..."
              className="h-9 sm:max-w-xs"
              value={playersFilter}
              onChange={(e) => setPlayersFilter(e.target.value)}
            />
          )}

          <div className="flex flex-wrap gap-1.5">
            {filteredMembers.length === 0 ? (
              <p className="text-sm text-neutral-500">
                No players match &ldquo;{playersFilter}&rdquo;.
              </p>
            ) : (
              visibleMembers.map((member) => {
                const [name, tag] = member.name.split("#");

                return (
                  <Link
                    key={member.name}
                    to="/players/$playerName"
                    params={{ playerName: member.name }}
                    className="flex items-center border bg-card px-2.5 py-1.5 text-sm font-medium transition-colors hover:border-brand-red hover:text-brand-red max-sm:min-h-10"
                  >
                    <span>
                      {name}

                      {tag && (
                        <span className="text-xs font-normal text-muted-foreground">
                          #{tag}
                        </span>
                      )}
                    </span>
                  </Link>
                );
              })
            )}
          </div>

          {!playersFilter.trim() && filteredMembers.length > ROSTER_PREVIEW && (
            <ShowAllToggle
              expanded={showAllMembers}
              onToggle={() => setShowAllMembers((v) => !v)}
              label={`Show all ${filteredMembers.length} players`}
            />
          )}
        </div>
      </div>
    </PageWrapper>
  );
}

const Section = ({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-3">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h2 className="tf-title text-xl">{title}</h2>

      {aside}
    </div>

    {children}
  </section>
);

const ShowAllToggle = ({
  expanded,
  onToggle,
  label,
}: {
  expanded: boolean;
  onToggle: () => void;
  label: string;
}) => (
  <Button
    variant="outline"
    size="sm"
    onClick={onToggle}
    aria-expanded={expanded}
    className="self-start"
  >
    {expanded ? "Show fewer" : label}

    <ChevronDownIcon className={cn(expanded && "rotate-180")} />
  </Button>
);
