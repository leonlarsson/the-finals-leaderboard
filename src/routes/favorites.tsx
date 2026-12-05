import { useQueries } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  StarIcon,
  TrophyIcon,
  UserRoundIcon,
  UsersRoundIcon,
} from "lucide-react";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { type ClubResult, ClubResultCard } from "@/components/ClubResultCard";
import { FavoriteStarButton } from "@/components/FavoriteStarButton";
import { PageWrapper } from "@/components/PageWrapper";
import {
  type PlayerResult,
  PlayerResultCard,
} from "@/components/PlayerResultCard";
import { SearchSkeletons } from "@/components/SearchSkeletons";
import { shortLeaderboardName } from "@/components/SeasonAppearances";
import { Button } from "@/components/ui/button";
import { useClubFavorites } from "@/hooks/useClubFavorites";
import { useCurrentStandings } from "@/hooks/useCurrentStandings";
import { useFavorites } from "@/hooks/useFavorites";
import { useLeaderboardFavorites } from "@/hooks/useLeaderboardFavorites";
import { cn } from "@/lib/utils";
import type { BaseUserWithExtras } from "@/types";
import { fetchClub } from "@/utils/clubApi";
import {
  apiIdToWebId,
  defaultLeaderboardId,
  getSeasonGroup,
  Leaderboard,
  LeaderboardId,
  leaderboards,
} from "@/utils/leaderboards";
import { byRecency, fetchPlayer } from "@/utils/playerApi";

export const Route = createFileRoute("/favorites")({
  component: RouteComponent,
});

function RouteComponent() {
  const { favorites, isFavorite, toggleFavorite, clearFavorites } =
    useFavorites();
  const {
    clubFavorites,
    isClubFavorite,
    toggleClubFavorite,
    clearClubFavorites,
  } = useClubFavorites();
  const {
    leaderboardFavorites,
    toggleLeaderboardFavorite,
    clearLeaderboardFavorites,
  } = useLeaderboardFavorites();
  const { officialClubNames } = useCurrentStandings();

  useEffect(() => {
    document.title = "Favorites · Enhanced Leaderboard – THE FINALS";

    return () => {
      document.title = "Enhanced Leaderboard – THE FINALS";
    };
  }, []);

  const playerQueries = useQueries({
    queries: favorites.map((name) => ({
      queryKey: ["player", name],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        fetchPlayer(name, { signal }),
      staleTime: Infinity,
    })),
  });

  const clubQueries = useQueries({
    queries: clubFavorites.map((tag) => ({
      queryKey: ["club", tag],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        fetchClub(tag, { withMembers: true, signal }),
      staleTime: Infinity,
    })),
  });

  const isAllLoading =
    favorites.length > 0 && playerQueries.some((q) => q.isLoading);
  const isClubsLoading =
    clubFavorites.length > 0 && clubQueries.some((q) => q.isLoading);

  const playerResults = useMemo<PlayerResult[]>(
    () =>
      favorites.map((name, i) => {
        const data = playerQueries[i]?.data;

        // Newest rows first, so the club and platform names are current
        const appearances = (data?.leaderboards ?? [])
          .toSorted(byRecency)
          .map((entry) => {
            const webId = apiIdToWebId(entry.leaderboardId);
            const lb = leaderboards[webId as LeaderboardId] as
              | Leaderboard
              | undefined;

            return lb
              ? { lb, user: entry as unknown as BaseUserWithExtras }
              : undefined;
          })
          .filter(
            (e): e is { lb: Leaderboard; user: BaseUserWithExtras } =>
              e !== undefined,
          );

        const firstUser = appearances[0]?.user;

        return {
          name,
          clubTag: firstUser?.clubTag,
          steamName: firstUser?.steamName ?? "",
          psnName: firstUser?.psnName ?? "",
          xboxName: firstUser?.xboxName ?? "",
          appearances,
          bestRank: appearances.length
            ? Math.min(...appearances.map((a) => a.user.rank))
            : Infinity,
        };
      }),
    [favorites, playerQueries],
  );

  // Config order rather than starring order, so seasons stay grouped newest first
  const leaderboardResults = useMemo<Leaderboard[]>(
    () =>
      Object.values(leaderboards).filter((lb) =>
        leaderboardFavorites.includes(lb.id as LeaderboardId),
      ),
    [leaderboardFavorites],
  );

  // A club the API no longer knows still gets a card, so it can be unstarred
  const clubResults = useMemo<ClubResult[]>(
    () =>
      clubFavorites.map((tag, i) => {
        const club = clubQueries[i]?.data ?? {
          clubTag: tag,
          members: [],
          leaderboards: [],
        };

        return {
          ...club,
          bestRank: club.leaderboards.length
            ? Math.min(...club.leaderboards.map((lb) => lb.clubRank))
            : Infinity,
        };
      }),
    [clubFavorites, clubQueries],
  );

  if (
    favorites.length === 0 &&
    clubFavorites.length === 0 &&
    leaderboardFavorites.length === 0
  ) {
    return (
      <PageWrapper
        title="Favorites"
        meta="Players, clubs and leaderboards you have starred. Stored in this browser."
      >
        <div className="flex flex-col gap-4">
          <p className="text-muted-foreground">
            Nothing starred yet. Here is where to find the stars.
          </p>

          <div className="grid gap-3 lg:grid-cols-3">
            {[
              {
                step: "01",
                title: "Players",
                body: "Open a profile and hit Favorite, or star them straight from search results.",
                to: "/players",
                cta: "Find a player",
                icon: <UserRoundIcon />,
              },
              {
                step: "02",
                title: "Clubs",
                body: "Star a club from its page or from club search to keep tabs on the whole roster.",
                to: "/clubs",
                cta: "Find a club",
                icon: <UsersRoundIcon />,
              },
              {
                step: "03",
                title: "Leaderboards",
                body: "Star a leaderboard in the leaderboard picker or the header search to pin it.",
                to: "/",
                cta: "Browse leaderboards",
                icon: <TrophyIcon />,
              },
            ].map((card) => (
              <div
                key={card.step}
                className="flex flex-col gap-3 border bg-card p-5"
              >
                <div className="flex items-start justify-between">
                  <span className="text-5xl font-[850] italic leading-none tracking-[-0.05em] text-brand-red">
                    {card.step}
                  </span>

                  <StarIcon className="size-5 text-muted-foreground" />
                </div>

                <h2 className="tf-title text-2xl">{card.title}</h2>

                <p className="text-sm text-muted-foreground">{card.body}</p>

                <Button
                  variant="outline"
                  size="sm"
                  className="mt-auto w-fit"
                  asChild
                >
                  <Link to={card.to}>
                    {card.icon}

                    {card.cta}
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title="Favorites"
      meta="Players, clubs and leaderboards you have starred. Stored in this browser."
    >
      <div className="flex flex-col gap-10">
        {favorites.length > 0 && (
          <FavoritesSection
            title="Players"
            count={favorites.length}
            onClear={clearFavorites}
          >
            {isAllLoading ? (
              <SearchSkeletons hideTop />
            ) : (
              playerResults.map((player) => (
                <PlayerResultCard
                  key={player.name}
                  player={player}
                  isFavorited={isFavorite(player.name)}
                  onToggleFavorite={() => toggleFavorite(player.name)}
                />
              ))
            )}
          </FavoritesSection>
        )}

        {clubFavorites.length > 0 && (
          <FavoritesSection
            title="Clubs"
            count={clubFavorites.length}
            onClear={clearClubFavorites}
          >
            {isClubsLoading ? (
              <SearchSkeletons hideTop />
            ) : (
              clubResults.map((club) => (
                <ClubResultCard
                  key={club.clubTag}
                  club={club}
                  officialClubName={officialClubNames.get(
                    club.clubTag.toLowerCase(),
                  )}
                  isFavorited={isClubFavorite(club.clubTag)}
                  onToggleFavorite={() => toggleClubFavorite(club.clubTag)}
                />
              ))
            )}
          </FavoritesSection>
        )}

        {leaderboardResults.length > 0 && (
          <FavoritesSection
            title="Leaderboards"
            count={leaderboardResults.length}
            onClear={clearLeaderboardFavorites}
          >
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {leaderboardResults.map((lb) => (
                <div
                  key={lb.id}
                  className="group relative flex items-center gap-3 border bg-card py-3 pl-4 pr-3 transition-[border-color,box-shadow] mouse:has-[a:hover]:border-brand-red mouse:has-[a:hover]:shadow-[inset_4px_0_0_#d31f3c]"
                >
                  <Link
                    to="/"
                    search={{
                      lb:
                        lb.id === defaultLeaderboardId
                          ? undefined
                          : (lb.id as LeaderboardId),
                    }}
                    className="flex min-w-0 flex-1 flex-col gap-1.5 after:absolute after:inset-0"
                  >
                    <span className="text-[11px] font-bold uppercase leading-none tracking-wide text-muted-foreground">
                      {getSeasonGroup(lb.id)}
                    </span>

                    <span className="tf-title truncate text-lg transition-colors mouse:group-has-[a:hover]:text-brand-red">
                      {shortLeaderboardName(lb)}
                    </span>
                  </Link>

                  <FavoriteStarButton
                    favorited
                    size="size-5"
                    className="relative"
                    onToggle={() =>
                      toggleLeaderboardFavorite(lb.id as LeaderboardId)
                    }
                  />
                </div>
              ))}
            </div>
          </FavoritesSection>
        )}
      </div>
    </PageWrapper>
  );
}

const FavoritesSection = ({
  title,
  count,
  onClear,
  children,
}: {
  title: string;
  count: number;
  onClear: () => void;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-3">
    <div className="flex items-end justify-between gap-3">
      <h2 className="tf-title flex items-baseline gap-2 text-xl">
        {title}

        <span className="text-sm font-bold text-muted-foreground">{count}</span>
      </h2>

      <ClearAllButton onClear={onClear} />
    </div>

    {children}
  </section>
);

/** Asks for a second click before wiping a whole section. */
const ClearAllButton = ({ onClear }: { onClear: () => void }) => {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;

    const timeout = setTimeout(() => setArmed(false), 3000);

    return () => clearTimeout(timeout);
  }, [armed]);

  return (
    <button
      onClick={() => (armed ? onClear() : setArmed(true))}
      onBlur={() => setArmed(false)}
      className={cn(
        "px-2 py-1 text-sm font-semibold transition-colors max-sm:-my-1.5 max-sm:py-2.5",
        armed
          ? "bg-brand-red text-white"
          : "-mr-2 text-muted-foreground hover:text-brand-red",
      )}
    >
      {armed ? "Click again to clear" : "Clear all"}
    </button>
  );
};
