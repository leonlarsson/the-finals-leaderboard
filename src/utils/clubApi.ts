import type { BaseUserWithExtras } from "@/types";
import { LeaderboardId, webIdToApiId } from "./leaderboards";

const API_BASE = "https://api.the-finals-leaderboard.com";

export type ClubApiLeaderboardEntry = {
  leaderboardId: string;
  totalValue: number;
  memberCount: number;
  clubRank: number;
  updatedAt: string;
};

export type ClubApiClub = {
  clubTag: string;
  /** Official esports org's name, from its newest board that has one. Null for other clubs */
  officialClubName: string | null;
  members: { name: string }[];
  leaderboards: ClubApiLeaderboardEntry[];
};

export const fetchClub = async (
  clubTag: string,
  options?: { withMembers?: boolean; signal?: AbortSignal },
): Promise<ClubApiClub | null> => {
  const params = new URLSearchParams();
  if (options?.withMembers) params.set("withMembers", "true");

  const res = await fetch(
    `${API_BASE}/v1/club/${encodeURIComponent(clubTag)}?${params}`,
    { signal: options?.signal },
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to fetch club");
  return res.json();
};

export const searchClubs = async (
  query: string,
  options?: {
    leaderboardIds?: string[];
    exactMatch?: boolean;
    withMembers?: boolean;
    signal?: AbortSignal;
  },
): Promise<ClubApiClub[]> => {
  const params = new URLSearchParams({ q: query });
  if (options?.leaderboardIds?.length) {
    params.set("leaderboards", options.leaderboardIds.join(","));
  }
  if (options?.exactMatch) {
    params.set("exactMatch", "true");
  }
  if (options?.withMembers) {
    params.set("withMembers", "true");
  }

  const res = await fetch(`${API_BASE}/v1/clubs?${params}`, {
    signal: options?.signal,
  });
  if (!res.ok) throw new Error("Failed to search clubs");
  const data = (await res.json()) as { clubs: ClubApiClub[] };

  // The API's partial search is an unescaped SQL LIKE, so `_` and `%` match anything
  if (!options?.exactMatch && /[_%]/.test(query)) {
    const needle = query.toLowerCase();

    return data.clubs.filter((club) =>
      club.clubTag.toLowerCase().includes(needle),
    );
  }

  return data.clubs;
};

/**
 * One leaderboard's rows for a single club, filtered by the API.
 * Much smaller than loading the whole leaderboard and filtering it here
 */
export const fetchClubLeaderboard = async (
  leaderboardId: LeaderboardId,
  clubTag: string,
  options?: { signal?: AbortSignal },
): Promise<BaseUserWithExtras[]> => {
  const params = new URLSearchParams({ clubTag, exactClubTag: "true" });
  const res = await fetch(
    `${API_BASE}/v1/leaderboard/${webIdToApiId(leaderboardId)}/crossplay?${params}`,
    { signal: options?.signal },
  );
  if (!res.ok) throw new Error("Failed to fetch club leaderboard");
  const data = (await res.json()) as { data: BaseUserWithExtras[] };
  // Leaderboards without club data ignore clubTag and return the whole top 10K
  const tag = clubTag.toLowerCase();
  return data.data.filter((user) => user.clubTag?.toLowerCase() === tag);
};
