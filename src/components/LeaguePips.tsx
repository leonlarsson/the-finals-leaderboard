import { cn } from "@/lib/utils";

/** Four pips for the division within a league (4 is lowest, 1 is highest), like the stat bars in game. */
export const LeaguePips = ({ league }: { league: string }) => {
  const division = Number(league.split(" ")[1]);
  const isTopLeague = league === "Ruby";

  // Closed Beta 1 leagues had no divisions
  if (!isTopLeague && Number.isNaN(division)) return null;

  const filled = isTopLeague ? 4 : 5 - division;

  return (
    <span className="flex gap-[3px]" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn(
            "h-[5px] w-3 skew-x-[-20deg]",
            i < filled
              ? isTopLeague
                ? "bg-brand-red"
                : "bg-pip"
              : "bg-foreground/15",
          )}
        />
      ))}
    </span>
  );
};

const leagueColors: Record<string, string> = {
  Bronze: "#a8683c",
  Silver: "#9ea7b3",
  Gold: "#e2a925",
  Platinum: "#6fc7c4",
  Diamond: "#4f8fe0",
  Ruby: "#d31f3c",
};

/** Approximate tint of each league's badge art. */
export const leagueColor = (league: string) =>
  leagueColors[league.split(" ")[0]] ?? "#d31f3c";
