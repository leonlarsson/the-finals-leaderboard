import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRightIcon,
  Loader2Icon,
  RefreshCwIcon,
  StarIcon,
  UserRoundIcon,
  UsersRoundIcon,
} from "lucide-react";
import { Suspense, useEffect, useMemo } from "react";
import { z } from "zod/mini";
import { preloadAppBarChart } from "@/components/AppBarChart";
import { FavoriteStarButton } from "@/components/FavoriteStarButton";
import {
  CrossplayIcon,
  PlayStationIcon,
  SteamIcon,
  XboxIcon,
} from "@/components/icons";
import { LeaderboardCombobox } from "@/components/LeaderboardCombobox";
import BasicLink from "@/components/Link";
import { ShowBand } from "@/components/PageWrapper";
import { Podium } from "@/components/Podium";
import { ResponsivePopover } from "@/components/ResponsivePopover";
import { LeaderboardDataTable } from "@/components/tables/LeaderboardDataTable";
import { getLeaderboardTableColumns } from "@/components/tables/LeaderboardDataTableColumns";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useClubFavorites } from "@/hooks/useClubFavorites";
import { useFavorites } from "@/hooks/useFavorites";
import { cn } from "@/lib/utils";
import { queryClient } from "@/queryClient";
import { LeaderboardFeature, panels, platforms } from "@/types";
import { fetchData } from "@/utils/fetchData";
import { lazyWithPreload } from "@/utils/lazyWithPreload";
import {
  defaultLeaderboardId,
  Leaderboard,
  LeaderboardId,
  leaderboardIdsToPrefetch,
  leaderboards,
  splitLeaderboardName,
} from "@/utils/leaderboards";
import { HOUR, MINUTE } from "@/utils/time";

// The stats panels bring in recharts, so they load separately from the table
const { Component: LeaderboardStatsPanel, preload: preloadStatsPanel } =
  lazyWithPreload(() =>
    import("@/components/panels/LeaderboardStatsPanel").then(
      (module) => module.LeaderboardStatsPanel,
    ),
  );
const { Component: ClubsStatsPanel, preload: preloadClubsPanel } =
  lazyWithPreload(() =>
    import("@/components/panels/ClubsStatsPanel").then(
      (module) => module.ClubsStatsPanel,
    ),
  );

const searchParamsSchema = z.object({
  lb: z.optional(
    z.enum(
      Object.values(leaderboards).map((x) => x.id) as [string, ...string[]],
    ),
  ),
  panel: z.optional(z.enum(Object.values(panels) as [string, ...string[]])),
  platform: z.optional(
    z.enum(Object.values(platforms) as [string, ...string[]]),
  ),
  name: z.optional(z.string()),
  clubTag: z.optional(z.string()),
  leagues: z.optional(z.array(z.string())),
});

const resolveLeaderboard = (lb?: string, platform?: string) => ({
  lb: (lb && lb in leaderboards ? lb : defaultLeaderboardId) as LeaderboardId,
  platform: platform ?? platforms.CROSSPLAY,
});

const leaderboardQuery = (lb: LeaderboardId, platform: string) => ({
  queryKey: ["leaderboard", lb, platform],
  queryFn: () => fetchData(lb, platform),
  staleTime: Infinity,
});

export const Route = createFileRoute("/")({
  validateSearch: (search) => searchParamsSchema.parse(search),
  loaderDeps: ({ search }) => resolveLeaderboard(search.lb, search.platform),
  // Not awaited: starts the request while the page's code is still loading
  loader: ({ deps }) => {
    queryClient.prefetchQuery(leaderboardQuery(deps.lb, deps.platform));
  },
  component: RouteComponent,
});

function RouteComponent() {
  const {
    lb: lbParam,
    panel: panelParam,
    platform: platformParam,
    name: nameParam,
    leagues: leaguesParam,
  } = Route.useSearch({
    select: ({ lb, panel, platform, name, leagues }) => ({
      ...resolveLeaderboard(lb, platform),
      panel: panel ?? panels.LEADERBOARD,
      name,
      leagues,
    }),
  });

  const navigate = Route.useNavigate();
  const { favorites, toggleFavorite } = useFavorites();
  const { clubFavorites, toggleClubFavorite } = useClubFavorites();

  // This is safe because lbParam is validated above
  const leaderboard = Object.values(leaderboards).find(
    (x) => x.id === lbParam,
  )!;

  useEffect(() => {
    document.title = `${leaderboard.name} · Enhanced Leaderboard – THE FINALS`;

    return () => {
      document.title = "Enhanced Leaderboard – THE FINALS";
    };
  }, [leaderboard.name]);

  // Use TanStack Query to fetch data
  // This will cache all combinations of leaderboard version and platform infinitely
  // Or until the page is refreshed or the cache is invalidated (refresh button is pressed)
  const { isLoading, data, isError, error, dataUpdatedAt, isRefetching } =
    useQuery(leaderboardQuery(lbParam, platformParam));

  // Prefetch data for the other leaderboard version and platform
  // User when hovering over the tabs
  // Defaults to the current selected values in state, but can be overridden
  const prefetchData = ({
    leaderboardId,
    platform,
  }: {
    leaderboardId?: LeaderboardId;
    platform?: string;
  }) => {
    queryClient.prefetchQuery(
      leaderboardQuery(leaderboardId ?? lbParam, platform ?? platformParam),
    );
  };

  // On initial render, prefetch data for select leaderboards
  useEffect(() => {
    leaderboardIdsToPrefetch.forEach((leaderboardId) =>
      prefetchData({ leaderboardId }),
    );
  }, []);

  // Fetch the panel code once the table is up, so switching panels doesn't wait on it
  const hasData = data !== undefined;

  useEffect(() => {
    if (!hasData) return;

    preloadStatsPanel();
    preloadClubsPanel();
    preloadAppBarChart();
  }, [hasData]);

  // Performs cleanup of search params based on the new leaderboard
  const setLeaderboard = (newLeaderboardId: LeaderboardId) => {
    const newLeaderboard = leaderboards[newLeaderboardId];

    // If new leaderboard doesn't support the current panel, set panel to leaderboard
    navigate({
      search: (prev) => ({
        lb:
          newLeaderboardId === defaultLeaderboardId
            ? undefined
            : newLeaderboardId,
        panel: isValidPanel(panelParam, newLeaderboardId)
          ? panelParam
          : undefined,
        name: prev.name,
        clubTag: newLeaderboard.features.includes("clubsPanel")
          ? prev.clubTag
          : undefined,
        platform: newLeaderboard.features.includes("platformSelection")
          ? prev.platform
          : undefined,
      }),
    });
  };

  const renderTabsListByGroup = (group: Leaderboard["group"]) => {
    const leaderboardsByGroup = Object.values(leaderboards).filter(
      (x) => x.group === group && x.enabled,
    );

    if (!leaderboardsByGroup.length) return null;

    return (
      <TabsList>
        {leaderboardsByGroup.map((leaderboardToRender: Leaderboard) => (
          <TabsTrigger
            key={leaderboardToRender.id}
            value={leaderboardToRender.id}
            onPointerEnter={() =>
              prefetchData({
                leaderboardId: leaderboardToRender.id as LeaderboardId,
              })
            }
          >
            <span className="hidden items-center gap-1 min-[400px]:flex">
              {leaderboardToRender.tabIcon} {leaderboardToRender.name}
            </span>

            <span className="flex items-center gap-1 min-[400px]:hidden">
              {leaderboardToRender.tabIcon} {leaderboardToRender.nameShort}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>
    );
  };

  // TanStack Table expects a stable columns reference
  const columns = useMemo(
    () => getLeaderboardTableColumns(lbParam, platformParam),
    [lbParam, platformParam],
  );

  const loadingOrRefetching = isLoading || isRefetching;

  const updatedLabel =
    dataUpdatedAt === 0
      ? "never"
      : Date.now() - dataUpdatedAt < MINUTE
        ? "just now"
        : Date.now() - dataUpdatedAt < HOUR
          ? `${Math.floor((Date.now() - dataUpdatedAt) / MINUTE)}m ago`
          : `${Math.floor((Date.now() - dataUpdatedAt) / HOUR)}h ago`;

  const refreshAll = () =>
    queryClient.invalidateQueries({
      predicate: (query) => query.queryKey[0] !== "notice",
    });

  // The open panel stays enabled during a refresh so it keeps its active look
  const isPanelDisabled = (panel: string, feature?: LeaderboardFeature) =>
    panel !== panelParam &&
    (loadingOrRefetching ||
      (feature !== undefined && !leaderboard.features.includes(feature)));

  const panelTabClass =
    "h-12 px-3 text-sm font-bold uppercase text-white/80 after:hidden max-[380px]:px-2 sm:px-5 sm:text-[15px] hover:bg-black/10 hover:text-white disabled:opacity-40 data-[state=active]:bg-background data-[state=active]:text-foreground";

  return (
    <>
      <ShowBand
        className="pt-6"
        bottom={
          !isError && (
            <div className="mt-6 flex items-end justify-between gap-x-2">
              <Tabs
                className="select-none"
                value={panelParam}
                onValueChange={(tab) => {
                  navigate({
                    search: (prev) => ({
                      ...prev,
                      panel: tab === panels.LEADERBOARD ? undefined : tab,
                    }),
                  });
                }}
              >
                <TabsList className="h-12">
                  <TabsTrigger
                    value={panels.LEADERBOARD}
                    className={panelTabClass}
                    disabled={isPanelDisabled(panels.LEADERBOARD)}
                  >
                    Standings
                  </TabsTrigger>

                  <TabsTrigger
                    value={panels.STATS}
                    className={panelTabClass}
                    disabled={isPanelDisabled(panels.STATS, "statsPanel")}
                  >
                    Stats
                  </TabsTrigger>

                  <TabsTrigger
                    value={panels.CLUBS}
                    className={panelTabClass}
                    disabled={isPanelDisabled(panels.CLUBS, "clubsPanel")}
                  >
                    Clubs
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <div className="flex h-12 shrink-0 items-center text-sm text-white/80">
                <span className="mr-2 hidden items-center gap-1.5 sm:flex">
                  {loadingOrRefetching ? (
                    <>
                      <Loader2Icon className="size-3.5 animate-spin" />
                      Updating
                    </>
                  ) : (
                    `Updated ${updatedLabel}`
                  )}
                </span>

                <ResponsivePopover
                  title="Favorites"
                  align="end"
                  className="w-72 p-0"
                  trigger={
                    <button
                      className="flex h-9 items-center gap-1.5 px-2.5 font-semibold uppercase text-white transition-colors hover:bg-black/15 max-[380px]:px-2"
                      title="Favorites"
                    >
                      <StarIcon className="size-4" />

                      {favorites.length + clubFavorites.length > 0 &&
                        favorites.length + clubFavorites.length}
                    </button>
                  }
                >
                  <FavoritesList
                    favorites={favorites}
                    clubFavorites={clubFavorites}
                    toggleFavorite={toggleFavorite}
                    toggleClubFavorite={toggleClubFavorite}
                  />
                </ResponsivePopover>

                <TooltipProvider disableHoverableContent>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        className="flex h-9 items-center px-2.5 text-white transition-colors hover:bg-black/15 disabled:opacity-50 max-[380px]:px-2"
                        onClick={refreshAll}
                        disabled={loadingOrRefetching}
                        aria-label="Refresh"
                      >
                        <RefreshCwIcon
                          className={cn(
                            "size-4",
                            loadingOrRefetching && "animate-spin",
                          )}
                        />
                      </button>
                    </TooltipTrigger>

                    <TooltipContent>Fetch the latest standings.</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>
          )
        }
      >
        <div className="grid items-end gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_420px]">
          <div className="flex min-w-0 flex-col gap-5">
            <h1 className="tf-headline text-balance text-[clamp(2.5rem,5.5vw,4.75rem)]">
              {splitLeaderboardName(leaderboard.name).title}
            </h1>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
              {/* Leaderboards in groups tabGroup1, tabGroup2 */}
              {Object.values(leaderboards).filter(
                (x) =>
                  // @ts-ignore This may not exist at the moment, but it can
                  x.enabled &&
                  // @ts-ignore This may not exist at the moment, but it can
                  (x.group === "tabGroup1" || x.group === "tabGroup2"),
              ).length > 0 && (
                <Tabs
                  className="col-span-2 flex select-none flex-wrap gap-2"
                  value={lbParam}
                  onValueChange={(e) =>
                    navigate({
                      params: { leaderboard: e },
                    })
                  }
                >
                  {renderTabsListByGroup("tabGroup1")}

                  {renderTabsListByGroup("tabGroup2")}
                </Tabs>
              )}

              {/* Leaderboards in groups select1, select2 */}
              {(["select1", "select2"] as const).map((group) => {
                if (
                  Object.values(leaderboards).filter(
                    (x) => x.group === group && x.enabled,
                  ).length === 0
                ) {
                  return null;
                }

                return (
                  <LeaderboardCombobox
                    key={group}
                    group={group}
                    currentLeaderboard={leaderboard}
                    onSelect={setLeaderboard}
                    onHoverItem={(leaderboardId) =>
                      prefetchData({ leaderboardId })
                    }
                    onBand
                  />
                );
              })}

              {/* LEADERBOARD PLATFORM */}
              {leaderboard.features.includes("platformSelection") && (
                <Tabs
                  className="col-span-2 select-none"
                  defaultValue={platformParam}
                  onValueChange={(newPlatform) => {
                    navigate({
                      search: (prev) => ({
                        ...prev,
                        platform:
                          newPlatform === "crossplay"
                            ? undefined
                            : (newPlatform as
                                | "crossplay"
                                | "steam"
                                | "psn"
                                | "xbox"),
                      }),
                    });
                  }}
                >
                  <TabsList className="h-10 border border-white/55">
                    {[
                      {
                        leaderboardPlatform: platforms.CROSSPLAY,
                        title: "Crossplay",
                        icon: <CrossplayIcon className="inline size-[18px]" />,
                      },
                      {
                        leaderboardPlatform: platforms.STEAM,
                        title: "Steam",
                        icon: <SteamIcon className="inline size-[18px]" />,
                      },
                      {
                        leaderboardPlatform: platforms.XBOX,
                        title: "Xbox",
                        icon: <XboxIcon className="inline size-[18px]" />,
                      },
                      {
                        leaderboardPlatform: platforms.PSN,
                        title: "PlayStation",
                        icon: (
                          <PlayStationIcon className="inline size-[18px]" />
                        ),
                      },
                    ].map(({ leaderboardPlatform: value, title, icon }) => (
                      <TabsTrigger
                        key={value}
                        value={value}
                        title={title}
                        className="w-10 px-0 text-white/80 after:hidden hover:text-white data-[state=active]:bg-white data-[state=active]:text-brand-red"
                        onPointerEnter={() => prefetchData({ platform: value })}
                      >
                        {icon}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              )}
            </div>
          </div>

          {!isError && (
            <div className="max-md:hidden">
              <Podium
                users={data ?? []}
                leaderboard={leaderboard}
                isLoading={isLoading}
              />
            </div>
          )}
        </div>
      </ShowBand>

      <div className="container pt-8 max-sm:px-4">
        {isError &&
          (() => {
            const githubLink = new URL(
              "https://github.com/leonlarsson/the-finals-leaderboard/issues/new",
            );

            githubLink.searchParams.set(
              "title",
              error.message || "Error encountered",
            );

            githubLink.searchParams.set(
              "body",
              error.stack
                ? `I encountered the following error on ${location.href}\n\`\`\`\n${error.stack}\n\`\`\``
                : "I encountered an error.",
            );

            return (
              <div className="flex flex-col items-start gap-4">
                <span className="tf-title text-3xl">Failed to load data</span>

                <p className="max-w-prose text-muted-foreground">
                  Please contact the developer on{" "}
                  <BasicLink href="https://x.com/mozzyfx">X</BasicLink> or{" "}
                  <BasicLink href={githubLink.href}>
                    file an issue on GitHub
                  </BasicLink>{" "}
                  if this keeps happening.
                </p>

                <Button size="sm" onClick={refreshAll}>
                  Try again
                </Button>

                {error && (
                  <details className="w-full">
                    <summary className="cursor-pointer text-sm font-medium text-muted-foreground">
                      Error details
                    </summary>

                    <pre className="mt-2 overflow-x-auto bg-muted p-3 text-xs">
                      {error.stack}
                    </pre>
                  </details>
                )}
              </div>
            );
          })()}

        {!isError && panelParam === panels.LEADERBOARD && (
          <LeaderboardDataTable
            key={lbParam}
            leaderboardId={lbParam}
            queryState={{ isLoading, isRefetching }}
            columns={columns}
            data={data ?? []}
            initialNameFilter={nameParam}
            initialLeagues={leaguesParam}
          />
        )}

        <Suspense>
          {!isError && panelParam === panels.STATS && (
            <LeaderboardStatsPanel
              leaderboardVersion={lbParam}
              platform={platformParam}
              users={data ?? []}
            />
          )}

          {!isError && panelParam === panels.CLUBS && (
            <ClubsStatsPanel
              leaderboardVersion={lbParam}
              platform={platformParam}
              users={data ?? []}
              isLoading={isLoading}
              isRefetching={isRefetching}
            />
          )}
        </Suspense>
      </div>
    </>
  );
}

// "Season 11 Team Deathmatch" becomes a small season label over a large mode name
const FavoritesList = ({
  favorites,
  clubFavorites,
  toggleFavorite,
  toggleClubFavorite,
}: {
  favorites: string[];
  clubFavorites: string[];
  toggleFavorite: (name: string) => void;
  toggleClubFavorite: (tag: string) => void;
}) => (
  <>
    {favorites.length === 0 && clubFavorites.length === 0 ? (
      <p className="p-4 text-sm text-muted-foreground">
        Nothing saved yet. Open a player or club profile and hit{" "}
        <StarIcon className="inline size-3" /> to pin them here.
      </p>
    ) : (
      <div className="flex flex-col">
        {favorites.length > 0 && (
          <div className="flex flex-col p-1.5">
            <p className="tf-title text-sm text-muted-foreground px-2 pb-1.5 pt-2">
              Players
            </p>

            {favorites.map((name) => (
              <div
                key={name}
                className="flex items-center justify-between gap-1 px-2 py-1.5 hover:bg-accent max-sm:py-0"
              >
                <Link
                  to="/players/$playerName"
                  params={{ playerName: name }}
                  className="flex min-w-0 flex-1 items-center gap-1.5 text-sm max-sm:min-h-11 max-sm:gap-2.5 max-sm:text-base"
                >
                  <UserRoundIcon className="size-3.5 shrink-0 text-muted-foreground" />

                  <span className="truncate">{name}</span>
                </Link>

                <FavoriteStarButton
                  favorited
                  onToggle={() => toggleFavorite(name)}
                  size="size-3.5 max-sm:size-5"
                  className="max-sm:-mr-1 max-sm:p-2.5"
                />
              </div>
            ))}
          </div>
        )}

        {clubFavorites.length > 0 && (
          <div className="flex flex-col border-t p-1.5">
            <p className="tf-title text-sm text-muted-foreground px-2 pb-1.5 pt-2">
              Clubs
            </p>

            {clubFavorites.map((tag) => (
              <div
                key={tag}
                className="flex items-center justify-between gap-1 px-2 py-1.5 hover:bg-accent max-sm:py-0"
              >
                <Link
                  to="/clubs/$clubTag"
                  params={{ clubTag: tag }}
                  className="flex min-w-0 flex-1 items-center gap-1.5 text-sm max-sm:min-h-11 max-sm:gap-2.5 max-sm:text-base"
                >
                  <UsersRoundIcon className="size-3.5 shrink-0 text-muted-foreground" />

                  <span className="truncate">[{tag}]</span>
                </Link>

                <FavoriteStarButton
                  favorited
                  onToggle={() => toggleClubFavorite(tag)}
                  size="size-3.5 max-sm:size-5"
                  className="max-sm:-mr-1 max-sm:p-2.5"
                />
              </div>
            ))}
          </div>
        )}

        <Link
          to="/favorites"
          className="flex items-center justify-between border-t px-4 py-2.5 text-[15px] font-semibold uppercase hover:bg-accent max-sm:py-3.5"
        >
          Open dashboard
          <ArrowRightIcon className="size-4" />
        </Link>
      </div>
    )}
  </>
);

const panelToFeatureMap: Record<string, LeaderboardFeature> = {
  stats: "statsPanel",
  clubs: "clubsPanel",
};

/** Returns true if the given panel is supported in the given leaderboard. */
function isValidPanel(
  panel: string,
  leaderboardVersion: LeaderboardId,
): boolean {
  const feature = panelToFeatureMap[panel];

  return (
    feature !== undefined &&
    leaderboards[leaderboardVersion].features.includes(feature)
  );
}
