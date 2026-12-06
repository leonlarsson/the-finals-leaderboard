import {
  apiIdToWebId,
  getSeasonGroup,
  seasonOrder,
} from "@/utils/leaderboards";

const API_BASE = "https://api.the-finals-leaderboard.com";

export type PlayerApiEntry = {
  leaderboardId: string;
  platform: string | null;
  updatedAt: string;
} & Record<string, unknown>;

export type PlayerApiResponse = {
  name: string;
  displayName: string;
  discriminator: string | null;
  leaderboards: PlayerApiEntry[];
};

type TDatedEntry = { leaderboardId: string; updatedAt: string };

const seasonIndex = (entry: TDatedEntry) =>
  seasonOrder.indexOf(getSeasonGroup(apiIdToWebId(entry.leaderboardId)));

/** Sort comparator for player or club rows: newest season first, then the most recently updated row. */
export const byRecency = (a: TDatedEntry, b: TDatedEntry) =>
  seasonIndex(a) - seasonIndex(b) || b.updatedAt.localeCompare(a.updatedAt);

const isCrossplay = (entry: PlayerApiEntry) =>
  entry.platform === null || entry.platform === "crossplay";

const isPreferredRow = (next: PlayerApiEntry, current: PlayerApiEntry) => {
  if (isCrossplay(next) !== isCrossplay(current)) return isCrossplay(next);

  const nextRank = next.rank as number;
  const currentRank = current.rank as number;

  if (nextRank !== currentRank) return nextRank < currentRank;

  return next.updatedAt > current.updatedAt;
};

// The API can repeat a leaderboard for one player (stale copies, or one row per platform in early seasons)
const dedupeEntries = (entries: PlayerApiEntry[]) => {
  const byKey = new Map<string, PlayerApiEntry>();

  for (const entry of entries) {
    const key = `${String(entry.name).toLowerCase()}|${entry.leaderboardId}`;
    const current = byKey.get(key);

    if (!current || isPreferredRow(entry, current)) {
      byKey.set(key, entry);
    }
  }

  return [...byKey.values()];
};

export const fetchPlayer = async (
  name: string,
  options?: { signal?: AbortSignal },
): Promise<PlayerApiResponse | null> => {
  const res = await fetch(`${API_BASE}/v1/player/${encodeURIComponent(name)}`, {
    signal: options?.signal,
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to fetch player");

  const data = (await res.json()) as PlayerApiResponse;

  return { ...data, leaderboards: dedupeEntries(data.leaderboards) };
};

export const searchPlayers = async (
  query: string,
  options?: {
    leaderboardIds?: string[];
    platforms?: string[];
    exactMatch?: boolean;
    signal?: AbortSignal;
  },
): Promise<PlayerApiEntry[]> => {
  const params = new URLSearchParams({ q: query });
  if (options?.leaderboardIds?.length) {
    params.set("leaderboards", options.leaderboardIds.join(","));
  }
  if (options?.platforms?.length) {
    params.set("platforms", options.platforms.join(","));
  }
  if (options?.exactMatch) {
    params.set("exactMatch", "true");
  }

  const res = await fetch(`${API_BASE}/v1/players?${params}`, {
    signal: options?.signal,
  });
  if (!res.ok) throw new Error("Failed to search players");
  const data = (await res.json()) as { entries: PlayerApiEntry[] };

  return dedupeEntries(data.entries);
};
