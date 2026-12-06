import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ChevronDownIcon, ListFilterIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod/mini";
import { ErrorState } from "@/components/ErrorState";
import { LadderPicks } from "@/components/LadderPicks";
import { NoMatch } from "@/components/NoMatch";
import { PageWrapper } from "@/components/PageWrapper";
import {
  type PlayerResult,
  PlayerResultCard,
} from "@/components/PlayerResultCard";
import { ResponsivePopover } from "@/components/ResponsivePopover";
import { SearchInput } from "@/components/SearchInput";
import { SearchSkeletons } from "@/components/SearchSkeletons";
import { shortLeaderboardName } from "@/components/SeasonAppearances";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useFavorites } from "@/hooks/useFavorites";
import { cn } from "@/lib/utils";
import type { BaseUserWithExtras } from "@/types";
import {
  apiIdToWebId,
  defaultLeaderboardId,
  getSeasonGroup,
  Leaderboard,
  LeaderboardId,
  leaderboardIdsToPrefetch,
  leaderboards,
  seasonOrder,
  webIdToApiId,
} from "@/utils/leaderboards";
import {
  byRecency,
  type PlayerApiEntry,
  searchPlayers,
} from "@/utils/playerApi";

const searchSchema = z.object({
  q: z.optional(z.string()),
  lbs: z.optional(z.array(z.string())),
  all: z.optional(z.coerce.boolean()),
  platforms: z.optional(z.array(z.string())),
  exactMatch: z.optional(z.coerce.boolean()),
});

export const Route = createFileRoute("/players/")({
  validateSearch: (search) => searchSchema.parse(search),
  component: RouteComponent,
});

// Community events aren't indexed by the player search API, so they're excluded here
const allLeaderboards = Object.values(leaderboards).filter(
  (lb) => lb.enabled && !lb.id.startsWith("ce"),
) as Leaderboard[];

const leaderboardsByGroup = (() => {
  const map = new Map<string, Leaderboard[]>();

  for (const lb of allLeaderboards) {
    const g = getSeasonGroup(lb.id);

    if (!map.has(g)) map.set(g, []);
    map.get(g)!.push(lb);
  }

  return seasonOrder
    .filter((g) => map.has(g))
    .map((g) => ({ label: g, items: map.get(g)! }));
})();

const defaultLbIds = leaderboardIdsToPrefetch as string[];

const namePlatformOptions = [
  { id: "name", label: "Embark" },
  { id: "steam", label: "Steam" },
  { id: "psn", label: "PlayStation" },
  { id: "xbox", label: "Xbox" },
] as const;

const allPlatformIds = namePlatformOptions.map((f) => f.id as string);

const filterActionClass =
  "flex items-center px-2 py-1.5 text-sm font-medium transition-colors max-sm:min-h-11 max-sm:px-4 max-sm:text-base hover:bg-neutral-100 dark:hover:bg-neutral-800";

// Leaderboard and platform scoping now both happen server-side via the API's
// `leaderboards`/`platforms` params, so this only needs to group and rank results.
const buildResults = (entries: PlayerApiEntry[]): PlayerResult[] => {
  const playerMap = new Map<string, PlayerResult>();

  // Newest rows first, so club and platform names come from the latest season
  for (const apiEntry of entries.toSorted(byRecency)) {
    const webId = apiIdToWebId(apiEntry.leaderboardId);
    const lb = leaderboards[webId as LeaderboardId] as Leaderboard | undefined;

    if (!lb) continue;

    const user = apiEntry as unknown as BaseUserWithExtras;

    const key = user.name.toLowerCase();
    let entry = playerMap.get(key);

    if (!entry) {
      entry = {
        name: user.name,
        clubTag: user.clubTag,
        officialClubName: user.officialClubName,
        steamName: user.steamName,
        psnName: user.psnName,
        xboxName: user.xboxName,
        appearances: [],
        bestRank: user.rank,
      };
      playerMap.set(key, entry);
    }

    entry.appearances.push({ lb, user });

    if (user.rank < entry.bestRank) entry.bestRank = user.rank;
    if (!entry.clubTag && user.clubTag) entry.clubTag = user.clubTag;

    if (!entry.officialClubName && user.officialClubName) {
      entry.officialClubName = user.officialClubName;
    }

    if (!entry.steamName && user.steamName) entry.steamName = user.steamName;
    if (!entry.psnName && user.psnName) entry.psnName = user.psnName;
    if (!entry.xboxName && user.xboxName) entry.xboxName = user.xboxName;
  }

  return Array.from(playerMap.values())
    .sort((a, b) => a.bestRank - b.bestRank)
    .slice(0, 50);
};

function RouteComponent() {
  const {
    q,
    lbs: lbsParam,
    all,
    platforms: platformsParam,
    exactMatch,
  } = Route.useSearch();

  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();

  const isAllSelected = Boolean(all);
  const isDefault = !lbsParam && !all;
  const selectedIds = isAllSelected
    ? new Set(allLeaderboards.map((lb) => lb.id))
    : new Set(lbsParam ?? defaultLbIds);

  const selectedPlatforms = new Set(platformsParam ?? allPlatformIds);

  useEffect(() => {
    document.title = "Player Search · Enhanced Leaderboard – THE FINALS";

    return () => {
      document.title = "Enhanced Leaderboard – THE FINALS";
    };
  }, []);

  const hasQuery = Boolean(q?.trim()) && q!.trim().length >= 2;
  const platformsToSearch = platformsParam ?? allPlatformIds;
  const leaderboardIdsToSearch = [...selectedIds].map(webIdToApiId).sort();
  const isExactMatch = Boolean(exactMatch);

  // Debounce filter changes so rapid checkbox toggles don't each fire their own request
  const filterKey = JSON.stringify({
    leaderboardIdsToSearch,
    platformsToSearch,
    isExactMatch,
  });

  const [debouncedFilterKey, setDebouncedFilterKey] = useState(filterKey);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedFilterKey(filterKey), 400);

    return () => clearTimeout(timer);
  }, [filterKey]);

  const debouncedFilters = useMemo(
    () =>
      JSON.parse(debouncedFilterKey) as {
        leaderboardIdsToSearch: string[];
        platformsToSearch: string[];
        isExactMatch: boolean;
      },
    [debouncedFilterKey],
  );

  const query = useQuery({
    queryKey: [
      "playersSearch",
      q,
      debouncedFilters.leaderboardIdsToSearch,
      debouncedFilters.platformsToSearch,
      debouncedFilters.isExactMatch,
    ],
    queryFn: ({ signal }) =>
      searchPlayers(q!.trim(), {
        leaderboardIds: debouncedFilters.leaderboardIdsToSearch,
        platforms: debouncedFilters.platformsToSearch,
        exactMatch: debouncedFilters.isExactMatch,
        signal,
      }),
    staleTime: Infinity,
    enabled: hasQuery,
  });

  const handleSubmit = (value: string) => {
    navigate({
      to: "/players",
      search: {
        q: value || undefined,
        lbs: lbsParam,
        all: all || undefined,
        platforms: platformsParam,
        exactMatch: exactMatch || undefined,
      },
    });
  };

  const handleToggleLb = (id: string, checked: boolean) => {
    if (!checked && selectedIds.size === 1) return;

    const next = new Set(selectedIds);

    if (checked) {
      next.add(id);
    } else {
      next.delete(id);
    }

    const nextArr = [...next];
    const equalsDefault =
      nextArr.length === defaultLbIds.length &&
      nextArr.every((id) => defaultLbIds.includes(id));

    navigate({
      to: "/players",
      search: {
        q: q || undefined,
        lbs: equalsDefault ? undefined : nextArr,
        platforms: platformsParam,
        exactMatch: exactMatch || undefined,
      },
    });
  };

  const handleSelectAll = () => {
    navigate({
      to: "/players",
      search: {
        q: q || undefined,
        all: true,
        platforms: platformsParam,
        exactMatch: exactMatch || undefined,
      },
    });
  };

  const handleClearAll = () => {
    navigate({
      to: "/players",
      search: {
        q: q || undefined,
        platforms: platformsParam,
        exactMatch: exactMatch || undefined,
      },
    });
  };

  const handleSelectAllPlatforms = () => {
    navigate({
      to: "/players",
      search: {
        q: q || undefined,
        lbs: lbsParam,
        all: all || undefined,
        exactMatch: exactMatch || undefined,
      },
    });
  };

  const handleTogglePlatform = (id: string, checked: boolean) => {
    if (!checked && selectedPlatforms.size === 1) return;

    const next = new Set(selectedPlatforms);

    if (checked) {
      next.add(id);
    } else {
      next.delete(id);
    }

    const nextArr = [...next];
    const equalsAll = nextArr.length === allPlatformIds.length;

    navigate({
      to: "/players",
      search: {
        q: q || undefined,
        lbs: lbsParam,
        all: all || undefined,
        platforms: equalsAll ? undefined : nextArr,
        exactMatch: exactMatch || undefined,
      },
    });
  };

  const handleToggleExactMatch = (checked: boolean) => {
    navigate({
      to: "/players",
      search: {
        q: q || undefined,
        lbs: lbsParam,
        all: all || undefined,
        platforms: platformsParam,
        exactMatch: checked || undefined,
      },
    });
  };

  const isLoading = hasQuery && query.isLoading;
  const results = useMemo(
    () =>
      hasQuery && !isLoading && query.data ? buildResults(query.data) : [],
    [hasQuery, isLoading, query.data],
  );

  const isCapped = results.length === 50;

  const lbFilterLabel = isAllSelected
    ? "All leaderboards"
    : isDefault
      ? getSeasonGroup(defaultLeaderboardId)
      : `${selectedIds.size} leaderboard${selectedIds.size === 1 ? "" : "s"}`;

  const platformFilterLabel = !platformsParam
    ? "All platforms"
    : selectedPlatforms.size === 1
      ? (namePlatformOptions.find((f) => selectedPlatforms.has(f.id))?.label ??
        "1 platform")
      : `${selectedPlatforms.size} platforms`;

  return (
    <PageWrapper
      title="Find a contestant"
      meta="Look up any player across every leaderboard. Data can be up to 4 hours old."
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <SearchInput
            initialValue={q ?? ""}
            placeholder={
              isExactMatch
                ? "Search players... (exact match)"
                : "Search players... (partial match)"
            }
            onSubmit={handleSubmit}
            maxLength={100}
          />

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <div className="flex gap-2 sm:contents">
              <ResponsivePopover
                title="Leaderboards"
                className="w-72 p-1.5"
                trigger={
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-w-0 flex-auto gap-1.5 text-sm sm:w-fit sm:flex-none"
                  >
                    <ListFilterIcon className="size-3.5 max-sm:hidden" />

                    <span className="truncate">{lbFilterLabel}</span>

                    <ChevronDownIcon className="size-3 text-neutral-400" />
                  </Button>
                }
              >
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center justify-between">
                    <button
                      onClick={handleSelectAll}
                      className={filterActionClass}
                    >
                      All
                    </button>

                    <button
                      onClick={handleClearAll}
                      className={cn(filterActionClass, "text-neutral-500")}
                    >
                      Reset
                    </button>
                  </div>

                  <div className="my-1 border-t" />

                  <div className="max-h-72 overflow-y-auto max-sm:max-h-none">
                    {leaderboardsByGroup.map((group) => (
                      <div key={group.label}>
                        <div className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-neutral-400 max-sm:px-4 max-sm:pt-3">
                          {group.label}
                        </div>

                        {group.items.map((lb) => (
                          <label
                            key={lb.id}
                            className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm transition-colors max-sm:min-h-11 max-sm:gap-3 max-sm:px-4 max-sm:text-base hover:bg-neutral-100 dark:hover:bg-neutral-800"
                          >
                            <Checkbox
                              checked={selectedIds.has(lb.id)}
                              onCheckedChange={(v) =>
                                handleToggleLb(lb.id, Boolean(v))
                              }
                            />

                            {shortLeaderboardName(lb)}
                          </label>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </ResponsivePopover>

              <ResponsivePopover
                title="Platforms"
                className="w-40 p-1.5"
                trigger={
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-w-0 flex-auto gap-1.5 text-sm sm:w-fit sm:flex-none"
                  >
                    <ListFilterIcon className="size-3.5 max-sm:hidden" />

                    <span className="truncate">{platformFilterLabel}</span>

                    <ChevronDownIcon className="size-3 text-neutral-400" />
                  </Button>
                }
              >
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center justify-between">
                    <button
                      onClick={handleSelectAllPlatforms}
                      className={filterActionClass}
                    >
                      All
                    </button>
                  </div>

                  <div className="my-1 border-t" />

                  {namePlatformOptions.map((platform) => (
                    <label
                      key={platform.id}
                      className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm transition-colors max-sm:min-h-11 max-sm:gap-3 max-sm:px-4 max-sm:text-base hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                      <Checkbox
                        checked={selectedPlatforms.has(platform.id)}
                        onCheckedChange={(v) =>
                          handleTogglePlatform(platform.id, Boolean(v))
                        }
                      />

                      {platform.label}
                    </label>
                  ))}
                </div>
              </ResponsivePopover>
            </div>

            <label className="flex h-9 cursor-pointer items-center gap-2 border border-foreground/25 px-3 font-saira text-sm font-semibold uppercase transition-colors hover:border-foreground hover:bg-foreground/5 sm:w-fit">
              <Checkbox
                checked={isExactMatch}
                onCheckedChange={(v) => handleToggleExactMatch(Boolean(v))}
              />
              Exact match
            </label>
          </div>
        </div>
      </div>

      {query.isError && (
        <ErrorState
          title="Failed to load player data"
          onRetry={() => query.refetch()}
        />
      )}

      {!query.isError && !hasQuery && (
        <EmptyState tooShort={Boolean(q?.trim())} />
      )}

      {!query.isError && hasQuery && isLoading && <SearchSkeletons />}

      {!query.isError && hasQuery && !isLoading && results.length === 0 && (
        <NoResultsState query={q!} allLeaderboards={isAllSelected} />
      )}

      {!query.isError && hasQuery && !isLoading && results.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="text-sm text-muted-foreground">
            {isCapped
              ? "Top 50 shown. Refine your search to narrow it down."
              : `${results.length} player${results.length === 1 ? "" : "s"} found`}
          </div>

          {results.map((player) => (
            <PlayerResultCard
              key={player.name.toLowerCase()}
              player={player}
              isFavorited={isFavorite(player.name)}
              onToggleFavorite={() => toggleFavorite(player.name)}
            />
          ))}
        </div>
      )}
    </PageWrapper>
  );
}

const EmptyState = ({ tooShort }: { tooShort?: boolean }) => (
  <div className="flex flex-col gap-8">
    {tooShort && (
      <p className="text-sm text-muted-foreground">
        Keep typing. Searches need at least 2 characters.
      </p>
    )}

    <LadderPicks mode="players" />
  </div>
);

const NoResultsState = ({
  query,
  allLeaderboards,
}: {
  query: string;
  allLeaderboards: boolean;
}) => (
  <NoMatch
    eyebrow={<>Search: &ldquo;{query}&rdquo;</>}
    title="Nobody by that name"
    tips={[
      "Try a shorter search term.",
      "Check your spelling. Names are case-insensitive.",
      !allLeaderboards && "Widen the leaderboard filter to search more data.",
      "The player may not be in the top 10K of any searched leaderboard.",
    ].filter(Boolean)}
  />
);
