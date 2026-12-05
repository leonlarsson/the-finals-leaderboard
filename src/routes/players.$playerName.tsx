import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CheckIcon,
  GitCompareArrowsIcon,
  Link2Icon,
  Loader2Icon,
  SearchIcon,
  StarIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AppBarChart } from "@/components/AppBarChart";
import { ErrorState } from "@/components/ErrorState";
import { PlayStationIcon, SteamIcon, XboxIcon } from "@/components/icons";
import { NoMatch } from "@/components/NoMatch";
import { PageWrapper } from "@/components/PageWrapper";
import { PanelSection } from "@/components/panels/PanelParts";
import {
  PastSeasons,
  SeasonSection,
  SkeletonCard,
} from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/hooks/useFavorites";
import { cn } from "@/lib/utils";
import type { BaseUserWithExtras } from "@/types";
import {
  apiIdToWebId,
  defaultLeaderboardId,
  getSeasonGroup,
  Leaderboard,
  LeaderboardId,
  leaderboards,
  seasonOrder,
} from "@/utils/leaderboards";
import { byRecency, fetchPlayer } from "@/utils/playerApi";
import { rankAxis, rankToBarValue } from "@/utils/rankScale";

export const Route = createFileRoute("/players/$playerName")({
  component: RouteComponent,
});

const currentSeason = getSeasonGroup(defaultLeaderboardId);

function RouteComponent() {
  const { playerName } = Route.useParams();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [copied, setCopied] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    document.title = `${playerName} · Enhanced Leaderboard – THE FINALS`;

    return () => {
      document.title = "Enhanced Leaderboard – THE FINALS";
    };
  }, [playerName]);

  const query = useQuery({
    queryKey: ["player", playerName],
    queryFn: ({ signal }) => fetchPlayer(playerName, { signal }),
    staleTime: Infinity,
  });

  const isAllLoading = query.isLoading;
  const isAllError = query.isError;
  const someLoading = query.isFetching;

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const [baseName, discriminator] = playerName.split("#");

  // The small #tag sits on the same line, so count it as two more characters
  const fitTitleChars = baseName.length + (discriminator ? 2 : 0);

  const nameTitle = (
    <>
      {baseName}

      {discriminator && <TitleTag tag={discriminator} />}
    </>
  );

  if (isAllLoading) {
    return (
      <PageWrapper
        title={nameTitle}
        fitTitleChars={fitTitleChars}
        meta="Loading standings..."
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </PageWrapper>
    );
  }

  if (isAllError) {
    return (
      <PageWrapper
        title={nameTitle}
        fitTitleChars={fitTitleChars}
        meta="Could not load this player."
      >
        <ErrorState
          title="Failed to load player data"
          message="Something went wrong while fetching leaderboard data. Please try again."
          onRetry={() =>
            queryClient.invalidateQueries({ queryKey: ["player"] })
          }
        />
      </PageWrapper>
    );
  }

  const playerEntries = (query.data?.leaderboards ?? [])
    .map((entry) => {
      const lb = leaderboards[
        apiIdToWebId(entry.leaderboardId) as LeaderboardId
      ] as Leaderboard | undefined;

      return lb
        ? { lb, user: entry as unknown as BaseUserWithExtras }
        : undefined;
    })
    .filter(
      (e): e is { lb: Leaderboard; user: BaseUserWithExtras } =>
        e !== undefined,
    );

  // The API lists rows in no particular order, so take club and platform names from the newest one
  const baseUser = (query.data?.leaderboards ?? []).toSorted(
    byRecency,
  )[0] as unknown as BaseUserWithExtras | undefined;

  const favorited = isFavorite(playerName);

  if (playerEntries.length === 0 && !someLoading) {
    return (
      <PageWrapper
        title={nameTitle}
        fitTitleChars={fitTitleChars}
        meta="Not found in the top 10,000 of any leaderboard."
      >
        <div className="flex flex-col gap-4">
          <NoMatch
            eyebrow={playerName}
            title="Not on the board"
            tips={[
              "Check the spelling. Names are case-insensitive.",
              !discriminator && (
                <>
                  Include the full name, e.g.{" "}
                  <span className="font-mono text-xs">Name#1234</span>
                </>
              ),
              "The player may not be in the top 10K of any leaderboard.",
            ].filter(Boolean)}
          />

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/players" search={{ q: baseName }}>
                <SearchIcon />
                Search players
              </Link>
            </Button>

            <Button variant="outline" size="sm" asChild>
              <Link to="/" search={{ name: playerName }}>
                Search on main leaderboard
              </Link>
            </Button>
          </div>
        </div>
      </PageWrapper>
    );
  }

  const grouped = new Map<string, typeof playerEntries>();

  for (const entry of playerEntries) {
    const group = getSeasonGroup(entry.lb.id);

    if (!grouped.has(group)) grouped.set(group, []);
    grouped.get(group)!.push(entry);
  }

  const sortedGroups = Array.from(grouped.entries()).sort(
    ([a], [b]) => seasonOrder.indexOf(a) - seasonOrder.indexOf(b),
  );

  const currentGroups = sortedGroups.filter(
    ([season]) => season === currentSeason,
  );
  const pastGroups = sortedGroups.filter(
    ([season]) => season !== currentSeason,
  );
  const pastCount = pastGroups.reduce((acc, [, e]) => acc + e.length, 0);

  return (
    <PageWrapper
      fitTitleChars={fitTitleChars}
      title={
        <>
          {nameTitle}

          {someLoading && (
            <Loader2Icon className="ml-3 inline size-6 animate-spin text-white/70" />
          )}
        </>
      }
      meta={
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {baseUser?.clubTag && (
            <Link
              to="/clubs/$clubTag"
              params={{ clubTag: baseUser.clubTag }}
              title={
                baseUser.officialClubName
                  ? `${baseUser.officialClubName} — view club page`
                  : "View club page"
              }
              className={cn(
                "px-1.5 py-[3px] text-sm font-bold leading-none transition-colors",
                baseUser.officialClubName
                  ? "bg-pip text-ink hover:bg-pip/85"
                  : "bg-ink text-white hover:bg-ink/80",
              )}
            >
              [{baseUser.clubTag}]
              {baseUser.officialClubName && (
                <span className="ml-1.5 font-semibold">
                  {baseUser.officialClubName}
                </span>
              )}
            </Link>
          )}

          {baseUser?.steamName && (
            <span className="flex items-center gap-1.5">
              <SteamIcon className="size-4 opacity-80" />

              {baseUser.steamName}
            </span>
          )}

          {baseUser?.xboxName && (
            <span className="flex items-center gap-1.5">
              <XboxIcon className="size-4 opacity-80" />

              {baseUser.xboxName}
            </span>
          )}

          {baseUser?.psnName && (
            <span className="flex items-center gap-1.5">
              <PlayStationIcon className="size-4 opacity-80" />

              {baseUser.psnName}
            </span>
          )}

          <span className="basis-full text-white/70">
            Data can be up to 4 hours old.
          </span>
        </div>
      }
      actions={
        <>
          <Button variant="band" size="sm" asChild>
            <Link to="/compare" search={{ players: [playerName] }}>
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
            onClick={() => toggleFavorite(playerName)}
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
    >
      <div className="flex flex-col gap-8">
        {/* Current season, always visible */}
        {currentGroups.map(([season, entries]) => (
          <SeasonSection
            key={season}
            entries={entries}
            playerName={playerName}
          />
        ))}

        {currentGroups.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Not ranked in {currentSeason}.
          </p>
        )}

        {/* Rank chart */}
        {playerEntries.length >= 2 && !someLoading && (
          <PanelSection
            title="Rank across leaderboards"
            description="Taller bar, better finish."
          >
            <AppBarChart
              data={[...playerEntries]
                .sort((a, b) => b.user.rank - a.user.rank)
                .map(({ lb, user }) => ({
                  name: lb.nameShort,
                  Rank: rankToBarValue(user.rank),
                }))}
              dataKey="Rank"
              yAxisFormatter={rankAxis.formatter}
              valueDomain={rankAxis.domain}
              yAxisTicks={rankAxis.ticks}
              tooltip={({ label }) => {
                const entry = playerEntries.find(
                  ({ lb }) => lb.nameShort === label,
                );

                return (
                  <div className="flex flex-col gap-1 border bg-popover p-2 text-sm shadow-lg">
                    <span className="font-medium">
                      {entry?.lb.name ?? label}
                    </span>

                    {entry && (
                      <span>Rank #{entry.user.rank.toLocaleString("en")}</span>
                    )}
                  </div>
                );
              }}
            />
          </PanelSection>
        )}

        {/* Older seasons */}
        {pastGroups.length > 0 && (
          <PanelSection
            title="Previous seasons"
            description={`${pastCount}${currentGroups.length > 0 ? " more" : ""} leaderboard${pastCount === 1 ? "" : "s"} from earlier seasons.`}
            bare
          >
            <PastSeasons groups={pastGroups} playerName={playerName} />
          </PanelSection>
        )}
      </div>
    </PageWrapper>
  );
}

const TitleTag = ({ tag }: { tag: string }) => (
  <span className="ml-1 text-[0.4em] font-bold tracking-[-0.02em] text-white/80">
    #{tag}
  </span>
);
