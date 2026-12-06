import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ChevronDownIcon, ListFilterIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod/mini";
import { type ClubResult, ClubResultCard } from "@/components/ClubResultCard";
import { ErrorState } from "@/components/ErrorState";
import { LadderPicks } from "@/components/LadderPicks";
import { NoMatch } from "@/components/NoMatch";
import { PageWrapper } from "@/components/PageWrapper";
import { ResponsivePopover } from "@/components/ResponsivePopover";
import { SearchInput } from "@/components/SearchInput";
import { SearchSkeletons } from "@/components/SearchSkeletons";
import { shortLeaderboardName } from "@/components/SeasonAppearances";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useClubFavorites } from "@/hooks/useClubFavorites";
import { useCurrentStandings } from "@/hooks/useCurrentStandings";
import { type ClubApiClub, searchClubs } from "@/utils/clubApi";
import {
  defaultLeaderboardId,
  getSeasonGroup,
  Leaderboard,
  leaderboardIdsToPrefetch,
  leaderboards,
  seasonOrder,
  webIdToApiId,
} from "@/utils/leaderboards";

const searchSchema = z.object({
  q: z.optional(z.string()),
  lbs: z.optional(z.array(z.string())),
  all: z.optional(z.coerce.boolean()),
  exactMatch: z.optional(z.coerce.boolean()),
});

export const Route = createFileRoute("/clubs/")({
  validateSearch: (search) => searchSchema.parse(search),
  component: RouteComponent,
});

// Only leaderboards with club data are relevant here
const clubLeaderboards = Object.values(leaderboards).filter(
  (lb) => lb.enabled && lb.features.includes("clubsPanel"),
) as Leaderboard[];

const clubLeaderboardsByGroup = (() => {
  const map = new Map<string, Leaderboard[]>();

  for (const lb of clubLeaderboards) {
    const g = getSeasonGroup(lb.id);

    if (!map.has(g)) map.set(g, []);
    map.get(g)!.push(lb);
  }

  return seasonOrder
    .filter((g) => map.has(g))
    .map((g) => ({ label: g, items: map.get(g)! }));
})();

const defaultLbIds = leaderboardIdsToPrefetch.filter((id) =>
  clubLeaderboards.some((lb) => lb.id === id),
) as string[];

const buildResults = (clubs: ClubApiClub[], query: string): ClubResult[] => {
  const tag = query.trim().toLowerCase();
  const isExact = (club: ClubApiClub) => club.clubTag.toLowerCase() === tag;

  return clubs
    .map((club) => ({
      ...club,
      bestRank: club.leaderboards.length
        ? Math.min(...club.leaderboards.map((lb) => lb.clubRank))
        : Infinity,
    }))
    .sort(
      (a, b) =>
        Number(isExact(b)) - Number(isExact(a)) || a.bestRank - b.bestRank,
    )
    .slice(0, 50);
};

function RouteComponent() {
  const { q, lbs: lbsParam, all, exactMatch } = Route.useSearch();
  const navigate = useNavigate();
  const { isClubFavorite, toggleClubFavorite } = useClubFavorites();
  const { officialClubNames } = useCurrentStandings();

  const isAllSelected = Boolean(all);
  const isDefault = !lbsParam && !all;
  const selectedIds = isAllSelected
    ? new Set(clubLeaderboards.map((lb) => lb.id))
    : new Set(lbsParam ?? defaultLbIds);

  useEffect(() => {
    document.title = "Club Search · Enhanced Leaderboard – THE FINALS";

    return () => {
      document.title = "Enhanced Leaderboard – THE FINALS";
    };
  }, []);

  const hasQuery = Boolean(q?.trim()) && q!.trim().length >= 2;
  const leaderboardIdsToSearch = [...selectedIds].map(webIdToApiId).sort();
  const isExactMatch = Boolean(exactMatch);

  // Debounce filter changes so rapid checkbox toggles don't each fire their own request
  const filterKey = JSON.stringify({ leaderboardIdsToSearch, isExactMatch });
  const [debouncedFilterKey, setDebouncedFilterKey] = useState(filterKey);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedFilterKey(filterKey), 400);

    return () => clearTimeout(timer);
  }, [filterKey]);

  const debouncedFilters = useMemo(
    () =>
      JSON.parse(debouncedFilterKey) as {
        leaderboardIdsToSearch: string[];
        isExactMatch: boolean;
      },
    [debouncedFilterKey],
  );

  const query = useQuery({
    queryKey: [
      "clubsSearch",
      q,
      debouncedFilters.leaderboardIdsToSearch,
      debouncedFilters.isExactMatch,
    ],
    queryFn: ({ signal }) =>
      searchClubs(q!.trim(), {
        leaderboardIds: debouncedFilters.leaderboardIdsToSearch,
        exactMatch: debouncedFilters.isExactMatch,
        withMembers: true,
        signal,
      }),
    staleTime: Infinity,
    enabled: hasQuery,
  });

  const handleSubmit = (value: string) => {
    navigate({
      to: "/clubs",
      search: {
        q: value || undefined,
        lbs: lbsParam,
        all: all || undefined,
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
      to: "/clubs",
      search: {
        q: q || undefined,
        lbs: equalsDefault ? undefined : nextArr,
        exactMatch: exactMatch || undefined,
      },
    });
  };

  const handleSelectAll = () => {
    navigate({
      to: "/clubs",
      search: {
        q: q || undefined,
        all: true,
        exactMatch: exactMatch || undefined,
      },
    });
  };

  const handleClearAll = () => {
    navigate({
      to: "/clubs",
      search: { q: q || undefined, exactMatch: exactMatch || undefined },
    });
  };

  const handleToggleExactMatch = (checked: boolean) => {
    navigate({
      to: "/clubs",
      search: {
        q: q || undefined,
        lbs: lbsParam,
        all: all || undefined,
        exactMatch: checked || undefined,
      },
    });
  };

  const isLoading = hasQuery && query.isLoading;
  const results = useMemo(
    () =>
      hasQuery && !isLoading && query.data ? buildResults(query.data, q!) : [],
    [hasQuery, isLoading, query.data, q],
  );

  const isCapped = results.length === 50;

  const lbFilterLabel = isAllSelected
    ? "All leaderboards"
    : isDefault
      ? getSeasonGroup(defaultLeaderboardId)
      : `${selectedIds.size} leaderboard${selectedIds.size === 1 ? "" : "s"}`;

  return (
    <PageWrapper
      title="Find a club"
      meta="Look up any club across every leaderboard. Data can be up to 4 hours old."
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <SearchInput
            initialValue={q ?? ""}
            placeholder="Search club tags..."
            onSubmit={handleSubmit}
            maxLength={100}
          />

          <div className="flex flex-wrap gap-2">
            <ResponsivePopover
              title="Leaderboards"
              className="w-64 p-1.5"
              trigger={
                <Button
                  variant="outline"
                  size="sm"
                  className="w-fit gap-1.5 text-sm max-sm:flex-1"
                >
                  <ListFilterIcon className="size-3.5" />

                  {lbFilterLabel}

                  <ChevronDownIcon className="size-3 text-neutral-400" />
                </Button>
              }
            >
              <div className="flex flex-col gap-0.5">
                <div className="flex gap-0.5">
                  <button
                    onClick={handleSelectAll}
                    className="flex flex-1 items-center rounded px-2 py-1.5 text-left text-sm max-sm:min-h-11 max-sm:px-4 max-sm:text-base font-medium transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    All
                  </button>

                  <button
                    onClick={handleClearAll}
                    className="flex flex-1 items-center rounded px-2 py-1.5 text-left text-sm max-sm:min-h-11 max-sm:px-4 max-sm:text-base text-neutral-500 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    Reset
                  </button>
                </div>

                <div className="my-1 border-t" />

                <div className="max-h-72 overflow-y-auto max-sm:max-h-none">
                  {clubLeaderboardsByGroup.map((group) => (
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

            <label className="flex h-9 w-fit cursor-pointer items-center gap-2 whitespace-nowrap border border-foreground/25 px-3 font-saira text-sm font-semibold uppercase transition-colors hover:border-foreground hover:bg-foreground/5 max-sm:flex-1 max-sm:justify-center">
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
          title="Failed to load club data"
          onRetry={() => query.refetch()}
        />
      )}

      {!query.isError && !hasQuery && (
        <EmptyState tooShort={Boolean(q?.trim())} />
      )}

      {!query.isError && hasQuery && isLoading && <SearchSkeletons />}

      {!query.isError && hasQuery && !isLoading && results.length === 0 && (
        <NoResultsState query={q!} />
      )}

      {!query.isError && hasQuery && !isLoading && results.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="text-sm text-muted-foreground">
            {isCapped
              ? "Top 50 shown. Refine your search to narrow it down."
              : `${results.length} club${results.length === 1 ? "" : "s"} found`}
          </div>

          {results.map((club) => (
            <ClubResultCard
              key={club.clubTag.toLowerCase()}
              club={club}
              officialClubName={officialClubNames.get(
                club.clubTag.toLowerCase(),
              )}
              isFavorited={isClubFavorite(club.clubTag)}
              onToggleFavorite={() => toggleClubFavorite(club.clubTag)}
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

    <LadderPicks mode="clubs" />
  </div>
);

const NoResultsState = ({ query }: { query: string }) => (
  <NoMatch
    eyebrow={<>Search: &ldquo;{query}&rdquo;</>}
    title="No club by that tag"
    tips={[
      "Try a shorter search term.",
      "Check your spelling.",
      "Widen the leaderboard filter to search more data.",
      "The club may have no members in the top 10K of any searched leaderboard.",
    ]}
  />
);
