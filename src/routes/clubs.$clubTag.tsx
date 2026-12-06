import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CheckIcon,
  GitCompareArrowsIcon,
  Link2Icon,
  SearchIcon,
  StarIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod/mini";
import { ClubPageSkeleton } from "@/components/club/ClubPageSkeleton";
import { ClubPlayerRanksTab } from "@/components/club/ClubPlayerRanksTab";
import { ClubRankTab } from "@/components/club/ClubRankTab";
import { ClubRosterTab } from "@/components/club/ClubRosterTab";
import { ClubStatsTab } from "@/components/club/ClubStatsTab";
import { ClubSummaryCards } from "@/components/club/ClubSummaryCards";
import {
  ClubTab,
  clubTabs,
  PlayerRanksView,
  playerRanksViews,
} from "@/components/club/clubSearch";
import { currentSeason } from "@/components/club/clubSeason";
import {
  useClubLeaderboard,
  useClubLeaderboards,
} from "@/components/club/useClubLeaderboard";
import { ErrorState } from "@/components/ErrorState";
import { NoMatch } from "@/components/NoMatch";
import { PageWrapper } from "@/components/PageWrapper";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useClubFavorites } from "@/hooks/useClubFavorites";
import { cn } from "@/lib/utils";
import { CompareMode } from "@/types";
import { fetchClub } from "@/utils/clubApi";
import {
  apiIdToWebId,
  defaultLeaderboardId,
  getSeasonGroup,
  LeaderboardId,
  leaderboards,
} from "@/utils/leaderboards";

// Invalid values (e.g. removed leaderboards) fall back to the defaults instead of erroring
const searchParamsSchema = z.object({
  tab: z.catch(z.optional(z.enum(clubTabs)), undefined),
  view: z.catch(z.optional(z.enum(playerRanksViews)), undefined),
  lb: z.catch(
    z.optional(
      z.enum(
        Object.values(leaderboards).map((x) => x.id) as [
          LeaderboardId,
          ...LeaderboardId[],
        ],
      ),
    ),
    undefined,
  ),
});

export const Route = createFileRoute("/clubs/$clubTag")({
  validateSearch: (search) => searchParamsSchema.parse(search),
  component: RouteComponent,
});

const tabLabels: Record<ClubTab, string> = {
  "club-rank": "Standings",
  "player-ranks": "Players",
  stats: "Stats",
  roster: "Roster",
};

const tabClass =
  "h-12 px-3 text-sm font-bold uppercase text-white/80 after:hidden max-[380px]:px-2 max-[380px]:text-[13px] sm:px-5 sm:text-[15px] hover:bg-black/10 hover:text-white data-[state=active]:bg-background data-[state=active]:text-foreground";

function RouteComponent() {
  const { clubTag } = Route.useParams();
  const {
    tab,
    view: viewParam,
    lb: selectedMemberLb,
  } = Route.useSearch({
    select: ({ tab, view, lb }) => ({
      tab: tab ?? "club-rank",
      view,
      lb,
    }),
  });
  const navigate = Route.useNavigate();
  const { isClubFavorite, toggleClubFavorite } = useClubFavorites();
  const [copied, setCopied] = useState(false);

  const query = useQuery({
    queryKey: ["club", clubTag],
    queryFn: ({ signal }) => fetchClub(clubTag, { withMembers: true, signal }),
    staleTime: Infinity,
  });

  // Only leaderboards where the club has members in the top 10K, newest first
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

  const setSelectedMemberLb = (id: LeaderboardId) =>
    navigate({
      search: (prev) => ({
        ...prev,
        view: "leaderboard",
        lb: id === defaultLeaderboardId ? undefined : id,
      }),
    });

  // Current season leaderboards the club has members on, shared by the header and the tabs
  const seasonLbIds = useMemo(
    () => memberLbIds.filter((id) => getSeasonGroup(id) === currentSeason),
    [memberLbIds],
  );

  // A selected leaderboard, or a club with nothing this season, opens the "By leaderboard" view
  const defaultView = (lb: LeaderboardId | undefined): PlayerRanksView =>
    lb || seasonLbIds.length === 0 ? "leaderboard" : "season";
  const view = viewParam ?? defaultView(selectedMemberLb);

  const setPlayerRanksView = (newView: PlayerRanksView) =>
    navigate({
      search: (prev) => ({
        ...prev,
        view: newView === defaultView(prev.lb) ? undefined : newView,
      }),
    });

  // Same requests as the Players and Stats tabs, so they're shared
  const seasonQueries = useClubLeaderboards(seasonLbIds, clubTag);

  // Only shown when every request worked, a partial count would be wrong
  const activeMemberCount = seasonQueries.isSuccess
    ? new Set(
        seasonQueries.data.flatMap((rows) =>
          (rows ?? []).map((user) => user.name.toLowerCase()),
        ),
      ).size
    : undefined;

  // Official esports orgs have their name on the leaderboard rows, not in the club data.
  // Clubs without this season's data use their first leaderboard, the same request as the By leaderboard view
  const fallbackLbQuery = useClubLeaderboard(
    seasonLbIds.length === 0 ? memberLbIds[0] : undefined,
    clubTag,
  );

  const foundClubName = [...seasonQueries.data, fallbackLbQuery.data]
    .flatMap((rows) => rows ?? [])
    .find((user) => user.officialClubName)?.officialClubName;

  // Some names are just the tag (e.g. TSM), which would show it twice
  const officialClubName =
    foundClubName?.toLowerCase() === clubTag.toLowerCase()
      ? undefined
      : foundClubName;

  useEffect(() => {
    const name = officialClubName
      ? `${officialClubName} [${clubTag}]`
      : `[${clubTag}]`;

    document.title = `${name} · Enhanced Leaderboard – THE FINALS`;

    return () => {
      document.title = "Enhanced Leaderboard – THE FINALS";
    };
  }, [clubTag, officialClubName]);

  const memberLbId =
    selectedMemberLb && memberLbIds.includes(selectedMemberLb)
      ? selectedMemberLb
      : memberLbIds.includes(defaultLeaderboardId)
        ? defaultLeaderboardId
        : memberLbIds[0];

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (query.isLoading) {
    return (
      <PageWrapper title={clubTag} meta="Loading club data...">
        <ClubPageSkeleton />
      </PageWrapper>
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

  return (
    <PageWrapper
      title={
        officialClubName ? (
          <>
            {officialClubName}

            <span className="ml-3 align-baseline text-[0.45em] text-white/70">
              {club.clubTag}
            </span>
          </>
        ) : (
          club.clubTag
        )
      }
      meta={
        <>
          {club.members.length.toLocaleString("en")}{" "}
          {club.members.length === 1 ? "member" : "members"} all-time
          {activeMemberCount !== undefined &&
            (activeMemberCount > 0
              ? ` · ${activeMemberCount.toLocaleString("en")} active in ${currentSeason}`
              : ` · not active in ${currentSeason}`)}
          . Data can be up to 4 hours old.
        </>
      }
      actions={
        <>
          <Button variant="band" size="sm" asChild>
            <Link
              to="/compare"
              search={{ clubs: [club.clubTag], mode: CompareMode.Clubs }}
            >
              <GitCompareArrowsIcon />

              <span className="hidden sm:inline">Compare</span>
            </Link>
          </Button>

          <Button variant="band" size="sm" onClick={handleShare}>
            {copied ? (
              <>
                <CheckIcon />

                <span className="hidden sm:inline">Copied</span>
              </>
            ) : (
              <>
                <Link2Icon />

                <span className="hidden sm:inline">Share</span>
              </>
            )}
          </Button>

          <Button
            variant="band"
            size="sm"
            onClick={() => toggleClubFavorite(club.clubTag)}
            className={cn(favorited && "border-white bg-white text-brand-red")}
            title={favorited ? "Remove from favorites" : "Add to favorites"}
          >
            <StarIcon className={cn(favorited && "fill-current")} />

            <span className="hidden sm:inline">
              {favorited ? "Saved" : "Favorite"}
            </span>
          </Button>
        </>
      }
      bottom={
        <Tabs
          className="mt-8 select-none"
          value={tab}
          onValueChange={(value) =>
            navigate({
              search: (prev) => ({
                ...prev,
                tab: value === "club-rank" ? undefined : (value as ClubTab),
              }),
            })
          }
        >
          <TabsList className="h-12">
            {clubTabs.map((id) => (
              <TabsTrigger key={id} value={id} className={tabClass}>
                {tabLabels[id]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      }
    >
      <div className="flex flex-col gap-10">
        <ClubSummaryCards
          club={club}
          clubTag={clubTag}
          memberLbIds={memberLbIds}
        />

        {/* Keyed by club so filters and sorting reset when switching clubs */}
        {tab === "club-rank" && (
          <ClubRankTab
            key={clubTag}
            club={club}
            clubTag={clubTag}
            memberLbIds={memberLbIds}
          />
        )}

        {tab === "player-ranks" && (
          <ClubPlayerRanksTab
            key={clubTag}
            club={club}
            clubTag={clubTag}
            memberLbIds={memberLbIds}
            seasonLbIds={seasonLbIds}
            memberLbId={memberLbId}
            view={view}
            onSelectView={setPlayerRanksView}
            onSelectLeaderboard={setSelectedMemberLb}
          />
        )}

        {tab === "stats" && (
          <ClubStatsTab
            key={clubTag}
            club={club}
            clubTag={clubTag}
            memberLbIds={memberLbIds}
            seasonLbIds={seasonLbIds}
          />
        )}

        {tab === "roster" && <ClubRosterTab key={clubTag} club={club} />}
      </div>
    </PageWrapper>
  );
}
