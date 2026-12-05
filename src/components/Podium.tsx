import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import LeagueImage from "@/components/LeagueImage";
import { cn } from "@/lib/utils";
import type { BaseUserWithExtras } from "@/types";
import type { Leaderboard } from "@/utils/leaderboards";

const ordinal = ["1st", "2nd", "3rd"];

const fmt = (n: number) => n.toLocaleString("en");

/** The single number that best sums up a contestant on this leaderboard. */
const headlineStat = (
  user: BaseUserWithExtras,
  cols: string[],
): string | null => {
  if (cols.includes("fame") && user.rankScore !== undefined) {
    return `${fmt(user.rankScore)} RS`;
  }

  if (cols.includes("fame") && user.fame !== undefined) {
    return `${fmt(user.fame)} fame`;
  }

  if (cols.includes("cashouts") && user.cashouts !== undefined) {
    return user.cashouts.toLocaleString("en", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    });
  }

  const candidates: [string, number | undefined, string][] = [
    ["points", user.points, "pts"],
    ["fans", user.fans, "fans"],
    ["score", user.score, "score"],
    ["tournamentWins", user.tournamentWins, "wins"],
    ["eliminations", user.eliminations, "elims"],
    ["gamesWon", user.gamesWon, "wins"],
    ["damageDone", user.damageDone, "damage"],
    ["xp", user.xp, "XP"],
  ];
  const hit = candidates.find(([col, v]) => cols.includes(col) && v != null);

  return hit ? `${fmt(hit[1]!)} ${hit[2]}` : null;
};

export const Podium = ({
  users,
  leaderboard,
  isLoading,
}: {
  users: BaseUserWithExtras[];
  leaderboard: Leaderboard;
  isLoading: boolean;
}) => {
  const top = useMemo(
    () => [...users].sort((a, b) => a.rank - b.rank).slice(0, 3),
    [users],
  );

  if (isLoading) {
    return (
      <ol className="flex flex-col gap-1">
        {ordinal.map((o, i) => (
          <li
            key={o}
            className={cn(
              "animate-pulse",
              "h-12",
              i === 0 ? "bg-[#fff8f8]/70" : "bg-ink/85",
            )}
          />
        ))}
      </ol>
    );
  }

  if (top.length === 0) return null;

  return (
    <ol className="flex flex-col gap-1" aria-label="Top three">
      {top.map((user, i) => {
        const [name] = user.name.split("#");
        const stat = headlineStat(user, leaderboard.tableColumns);

        return (
          <li key={user.name}>
            <Link
              to="/players/$playerName"
              params={{ playerName: user.name }}
              title={user.name}
              className={cn(
                "group grid h-12 grid-cols-[52px_minmax(0,1fr)_auto_auto] items-center gap-3 pr-3 transition-shadow duration-150 [--sub:rgb(255_255_255/0.6)]",
                i === 0
                  ? "bg-[#fff8f8] text-ink [--sub:rgb(12_10_14/0.55)] hover:shadow-[inset_0_0_0_2px_#0c0a0e]"
                  : "bg-ink/90 text-white hover:shadow-[inset_0_0_0_2px_#fff8f8]",
              )}
            >
              <span className="flex h-full items-center justify-center text-[10px] font-bold uppercase italic">
                <span className="text-[26px] font-[850] not-italic leading-none tracking-[-0.05em]">
                  {i + 1}
                </span>

                <span className="mb-2.5 ml-0.5 text-[--sub]">
                  {ordinal[i].slice(1)}
                </span>
              </span>

              <span className="min-w-0">
                <span className="flex items-baseline gap-1.5 truncate">
                  {user.clubTag && (
                    <span className="shrink-0 text-xs font-semibold text-[--sub]">
                      [{user.clubTag}]
                    </span>
                  )}

                  <span className="truncate text-base font-bold leading-none">
                    {name}
                  </span>
                </span>
              </span>

              <span className="whitespace-nowrap text-sm font-medium leading-none text-[--sub]">
                {stat}
              </span>

              {user.league ? (
                <span className="drop-shadow-[0_1px_1.5px_rgb(0_0_0/0.45)]">
                  <LeagueImage league={user.league} size={32} />
                </span>
              ) : (
                <span />
              )}
            </Link>
          </li>
        );
      })}
    </ol>
  );
};
