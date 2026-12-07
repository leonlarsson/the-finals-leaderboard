import { Link } from "@tanstack/react-router";
import LeagueImage from "@/components/LeagueImage";
import { useCurrentStandings } from "@/hooks/useCurrentStandings";
import { cn } from "@/lib/utils";
import {
  clubBadgeClass,
  clubLinkTitle,
  officialNameToShow,
} from "@/utils/clubBadge";
import { defaultLeaderboard } from "@/utils/leaderboards";

const tileClass =
  "group flex h-16 min-w-0 items-center gap-3 border bg-card px-3 transition-[border-color,box-shadow] hover:border-brand-red hover:shadow-[inset_4px_0_0_#d31f3c]";

const rankClass =
  "w-10 shrink-0 text-center text-2xl font-[850] italic leading-none tracking-[-0.04em] transition-colors group-hover:text-brand-red";

/** Jump-off grid shown on the search pages before anything is typed. */
export const LadderPicks = ({ mode }: { mode: "players" | "clubs" }) => {
  const { users, clubs, officialClubNames, isLoading } = useCurrentStandings();

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="tf-title whitespace-nowrap text-xl">
          Top of the ladder
        </h2>

        <span className="whitespace-nowrap text-sm text-muted-foreground">
          {defaultLeaderboard.name}, right now
        </span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse border bg-card" />
            ))
          : mode === "players"
            ? users.slice(0, 8).map((user) => {
                const [name, tag] = user.name.split("#");

                return (
                  <Link
                    key={user.name}
                    to="/players/$playerName"
                    params={{ playerName: user.name }}
                    title={user.name}
                    className={tileClass}
                  >
                    <span className={rankClass}>{user.rank}</span>

                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex min-w-0 items-baseline gap-1">
                        <span className="truncate font-bold leading-none">
                          {name}
                        </span>

                        {tag && (
                          <span className="shrink-0 text-xs text-muted-foreground">
                            #{tag}
                          </span>
                        )}
                      </span>

                      <span className="text-xs leading-none text-muted-foreground">
                        {user.clubTag ? `[${user.clubTag}] · ` : ""}
                        {(user.rankScore ?? 0).toLocaleString("en")} RS
                      </span>
                    </span>

                    {user.league && (
                      <LeagueImage league={user.league} size={32} />
                    )}
                  </Link>
                );
              })
            : clubs.slice(0, 8).map((club) => {
                const officialClubName = officialClubNames.get(
                  club.clubTag.toLowerCase(),
                );

                // Ordered by best member, not club rank, so no ordinal here
                return (
                  <Link
                    key={club.clubTag}
                    to="/clubs/$clubTag"
                    params={{ clubTag: club.clubTag }}
                    title={clubLinkTitle(officialClubName)}
                    className={tileClass}
                  >
                    <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                      <span className="flex min-w-0 max-w-full items-center gap-1.5">
                        <span
                          className={cn(
                            clubBadgeClass(!!officialClubName),
                            "shrink-0 px-1.5 py-0.5 text-sm font-bold leading-none",
                          )}
                        >
                          {club.clubTag}
                        </span>

                        {officialNameToShow(club.clubTag, officialClubName) && (
                          <span className="truncate text-xs font-medium text-foreground/80">
                            {officialNameToShow(club.clubTag, officialClubName)}
                          </span>
                        )}
                      </span>

                      <span className="text-xs leading-none text-muted-foreground">
                        Top player #{club.bestRank.toLocaleString("en")} ·{" "}
                        {club.members.toLocaleString("en")} in the top 10K
                      </span>
                    </span>
                  </Link>
                );
              })}
      </div>
    </section>
  );
};
