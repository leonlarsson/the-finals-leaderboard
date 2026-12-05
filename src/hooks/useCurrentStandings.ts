import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { platforms } from "@/types";
import { fetchData } from "@/utils/fetchData";
import { defaultLeaderboardId } from "@/utils/leaderboards";

/** Current season crossplay standings, sorted by rank. Shares the main page's cache entry. */
export const useCurrentStandings = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard", defaultLeaderboardId, platforms.CROSSPLAY],
    queryFn: () => fetchData(defaultLeaderboardId, platforms.CROSSPLAY),
    staleTime: Infinity,
  });

  const users = useMemo(
    () => [...(data ?? [])].sort((a, b) => a.rank - b.rank),
    [data],
  );

  // Clubs ordered by their best placed member
  const clubs = useMemo(() => {
    const best = new Map<
      string,
      { clubTag: string; bestRank: number; members: number }
    >();

    for (const u of users) {
      if (!u.clubTag) continue;

      const entry = best.get(u.clubTag);

      if (entry) {
        entry.members++;
      } else {
        best.set(u.clubTag, {
          clubTag: u.clubTag,
          bestRank: u.rank,
          members: 1,
        });
      }
    }

    return [...best.values()];
  }, [users]);

  // Lowercased tag to official club name, for the yellow official badge
  const officialClubNames = useMemo(() => {
    const names = new Map<string, string>();

    for (const u of users) {
      if (u.clubTag && u.officialClubName) {
        names.set(u.clubTag.toLowerCase(), u.officialClubName);
      }
    }

    return names;
  }, [users]);

  return { users, clubs, officialClubNames, isLoading };
};
