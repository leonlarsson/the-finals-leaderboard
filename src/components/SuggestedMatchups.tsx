import { ReactNode } from "react";
import { useClubFavorites } from "@/hooks/useClubFavorites";
import { useCurrentStandings } from "@/hooks/useCurrentStandings";
import { useFavorites } from "@/hooks/useFavorites";
import { defaultLeaderboard } from "@/utils/leaderboards";

type Matchup = {
  eyebrow: string;
  sides: [string, string];
  footer: string;
};

const fmt = (n: number) => n.toLocaleString("en");

/** One-click pairings drawn from the current standings and the visitor's favorites. */
export const SuggestedMatchups = ({
  mode,
  onPick,
}: {
  mode: "players" | "clubs";
  onPick: (sides: [string, string]) => void;
}) => {
  const { favorites } = useFavorites();
  const { clubFavorites } = useClubFavorites();
  const { users, clubs, isLoading } = useCurrentStandings();

  const season = defaultLeaderboard.name;
  const matchups: Matchup[] = [];

  if (mode === "players") {
    if (favorites.length >= 2) {
      matchups.push({
        eyebrow: "Your favorites",
        sides: [favorites[0], favorites[1]],
        footer: "From your starred players",
      });
    }

    const pairs: [number, number, string][] = [
      [0, 1, "Title fight"],
      [1, 2, "Podium battle"],
      [2, 3, "Edge of the podium"],
    ];

    for (const [a, b, eyebrow] of pairs) {
      const u1 = users[a];
      const u2 = users[b];

      if (!u1 || !u2) continue;

      const gap =
        u1.rankScore !== undefined && u2.rankScore !== undefined
          ? ` · ${fmt(Math.abs(u1.rankScore - u2.rankScore))} RS apart`
          : "";

      matchups.push({
        eyebrow: `${eyebrow} · #${u1.rank} vs #${u2.rank}`,
        sides: [u1.name, u2.name],
        footer: `${season}${gap}`,
      });
    }
  } else {
    if (clubFavorites.length >= 2) {
      matchups.push({
        eyebrow: "Your favorites",
        sides: [clubFavorites[0], clubFavorites[1]],
        footer: "From your starred clubs",
      });
    }

    const tags = clubs.map((c) => c.clubTag);
    const bestRank = new Map(clubs.map((c) => [c.clubTag, c.bestRank]));

    for (let i = 0; i + 1 < tags.length && i < 6; i += 2) {
      matchups.push({
        eyebrow: i === 0 ? "Top of the ladder" : "Chasing pack",
        sides: [tags[i], tags[i + 1]],
        footer: `Best members ranked #${bestRank.get(tags[i])} and #${bestRank.get(tags[i + 1])} in ${season}`,
      });
    }
  }

  const shown = matchups.slice(0, 3);

  if (!isLoading && shown.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="tf-title text-xl">Suggested matchups</h2>

        <span className="text-sm text-muted-foreground max-sm:hidden">
          Pick one to see it head to head
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {isLoading && shown.length === 0
          ? Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-[132px] animate-pulse border bg-card" />
            ))
          : shown.map((m) => (
              <button
                key={m.sides.join("|")}
                type="button"
                onClick={() => onPick(m.sides)}
                className="group flex min-w-0 flex-col gap-3 border bg-card p-4 text-left transition-colors hover:border-brand-red"
              >
                <span className="text-xs font-semibold uppercase text-muted-foreground">
                  {m.eyebrow}
                </span>

                <span className="flex min-w-0 flex-col gap-1">
                  <Side mode={mode}>{m.sides[0]}</Side>

                  <span className="tf-headline text-sm italic text-brand-red">
                    vs
                  </span>

                  <Side mode={mode}>{m.sides[1]}</Side>
                </span>

                <span className="mt-auto text-xs text-muted-foreground">
                  {m.footer}
                </span>
              </button>
            ))}
      </div>
    </section>
  );
};

const Side = ({
  mode,
  children,
}: {
  mode: "players" | "clubs";
  children: string;
}): ReactNode => {
  if (mode === "clubs") {
    return (
      <span className="truncate text-lg font-bold leading-tight">
        [{children}]
      </span>
    );
  }

  const [name, tag] = children.split("#");

  return (
    <span className="flex min-w-0 items-baseline gap-1">
      <span className="truncate text-lg font-bold leading-tight">{name}</span>

      {tag && (
        <span className="shrink-0 text-xs text-muted-foreground">#{tag}</span>
      )}
    </span>
  );
};
