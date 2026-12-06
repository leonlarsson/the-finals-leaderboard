import { clubMetric } from "@/components/club/clubValue";
import { type ClubApiLeaderboardEntry, fetchClub } from "@/utils/clubApi";
import {
  apiIdToWebId,
  defaultLeaderboardId,
  getSeasonGroup,
  type LeaderboardId,
  leaderboards,
  seasonOrder,
  webIdToApiId,
} from "@/utils/leaderboards";
import { byRecency, fetchPlayer, type PlayerApiEntry } from "@/utils/playerApi";

const API_BASE = "https://api.the-finals-leaderboard.com";

export const playerFields = [
  "rank",
  "league",
  "score",
  "club",
  "platforms",
] as const;
export type TPlayerField = (typeof playerFields)[number];
const defaultPlayerFields: TPlayerField[] = ["rank", "league", "score", "club"];

export const clubFields = ["rank", "score", "members"] as const;
export type TClubField = (typeof clubFields)[number];

export type TPlayerCard = {
  name: string;
  discriminator?: string;
  board?: string;
  rank?: number;
  league?: string;
  value?: { amount: string; label: string };
  clubTag?: string;
  officialClubName?: string;
  platforms: { label: string; name: string }[];
  fields: TPlayerField[];
};

export type TClubCard = {
  tag: string;
  officialName?: string;
  board?: string;
  rank?: number;
  value?: { amount: string; label: string };
  members?: number;
  fields: TClubField[];
};

/** `?lb=` takes the site's leaderboard ids, e.g. season11 or season12WorldTour */
export const parseLeaderboard = (params: URLSearchParams) => {
  const lb = params.get("lb");

  return lb && lb in leaderboards ? (lb as LeaderboardId) : undefined;
};

/** `?show=rank,league` picks the card fields; without it the card uses the defaults */
export const parseFields = <T extends string>(
  params: URLSearchParams,
  allowed: readonly T[],
  defaults: readonly T[],
): T[] => {
  const show = params.get("show");
  if (show === null) return [...defaults];

  const wanted = show.toLowerCase().split(",");

  return allowed.filter((field) => wanted.includes(field));
};

const boardName = (webId: string) =>
  leaderboards[webId as LeaderboardId]?.name ?? webId;

const isRankedSeason = (webId: string) =>
  (
    leaderboards[webId as LeaderboardId]?.features as string[] | undefined
  )?.includes("rankedSeason") ?? false;

/** The asked-for leaderboard, else this season's ranked one, else the latest ranked season, else the latest anything */
const pickBoard = <T>(
  items: T[],
  webIdOf: (item: T) => string,
  lb: LeaderboardId | undefined,
) =>
  (lb && items.find((item) => webIdOf(item) === lb)) ||
  items.find((item) => webIdOf(item) === defaultLeaderboardId) ||
  items.find((item) => isRankedSeason(webIdOf(item))) ||
  items[0];

const format = (value: number) => value.toLocaleString("en");

const playerValue = (entry: PlayerApiEntry) => {
  const number = (key: string) =>
    typeof entry[key] === "number" ? (entry[key] as number) : undefined;

  const rankScore = number("rankScore");
  if (rankScore !== undefined) {
    return { amount: format(rankScore), label: "Rank score" };
  }

  const fame = number("fame");
  if (fame !== undefined) return { amount: format(fame), label: "Fame" };

  const cashouts = number("cashouts");
  if (cashouts !== undefined) {
    return { amount: `$${format(cashouts)}`, label: "Cashouts" };
  }

  for (const [key, label] of [
    ["fans", "Fans"],
    ["points", "Points"],
    ["score", "Score"],
    ["tournamentWins", "Wins"],
  ]) {
    const value = number(key);
    if (value !== undefined) return { amount: format(value), label };
  }

  return undefined;
};

const text = (value: unknown) =>
  typeof value === "string" && value.trim() ? value : undefined;

export const getPlayerCard = async (
  playerName: string,
  params: URLSearchParams,
  signal: AbortSignal,
): Promise<TPlayerCard | null> => {
  const player = await fetchPlayer(playerName, { signal });
  if (!player) return null;

  const entries = [...player.leaderboards].sort(byRecency);
  const entry = pickBoard(
    entries,
    (item) => apiIdToWebId(item.leaderboardId),
    parseLeaderboard(params),
  );
  const fields = parseFields(params, playerFields, defaultPlayerFields);

  const platforms = (
    [
      ["Steam", entry?.steamName],
      ["Xbox", entry?.xboxName],
      ["PSN", entry?.psnName],
    ] as const
  ).flatMap(([label, name]) => {
    const value = text(name);

    return value ? [{ label, name: value }] : [];
  });

  const clubTag = text(entry?.clubTag);
  const officialClubName = text(entry?.officialClubName);

  return {
    name: player.displayName || player.name,
    discriminator: player.discriminator ?? undefined,
    board: entry && boardName(apiIdToWebId(entry.leaderboardId)),
    rank: typeof entry?.rank === "number" ? entry.rank : undefined,
    league: text(entry?.league),
    value: entry && playerValue(entry),
    clubTag,
    officialClubName:
      officialClubName?.toLowerCase() === clubTag?.toLowerCase()
        ? undefined
        : officialClubName,
    platforms,
    fields,
  };
};

const clubMetricLabels = {
  fame: "Rank score",
  cashouts: "Cashouts",
  fans: "Fans",
  points: "Points",
};

const clubValue = (webId: string, total: number) => {
  const metric = clubMetric(webId);
  const amount = format(total);

  return {
    amount: metric === "cashouts" ? `$${amount}` : amount,
    label: metric ? clubMetricLabels[metric] : "Total",
  };
};

const seasonIndex = (entry: ClubApiLeaderboardEntry) =>
  seasonOrder.indexOf(getSeasonGroup(apiIdToWebId(entry.leaderboardId)));

// Official esports orgs have their name on the leaderboard rows, not in the club data
const fetchOfficialName = async (
  webId: string,
  clubTag: string,
  signal: AbortSignal,
) => {
  const params = new URLSearchParams({ clubTag, exactClubTag: "true" });
  const res = await fetch(
    `${API_BASE}/v1/leaderboard/${webIdToApiId(webId)}/crossplay?${params}`,
    { signal },
  );
  if (!res.ok) return undefined;

  const data = (await res.json()) as {
    data: { clubTag?: string; officialClubName?: string }[];
  };
  const tag = clubTag.toLowerCase();

  return data.data.find(
    (row) => row.clubTag?.toLowerCase() === tag && row.officialClubName,
  )?.officialClubName;
};

export const getClubCard = async (
  clubTag: string,
  params: URLSearchParams,
  signal: AbortSignal,
): Promise<TClubCard | null> => {
  const club = await fetchClub(clubTag, { signal });
  if (!club) return null;

  const entries = [...club.leaderboards].sort(
    (a, b) =>
      seasonIndex(a) - seasonIndex(b) || b.updatedAt.localeCompare(a.updatedAt),
  );
  const webIdOf = (item: ClubApiLeaderboardEntry) =>
    apiIdToWebId(item.leaderboardId);
  const entry = pickBoard(entries, webIdOf, parseLeaderboard(params));

  // Ranked rows carry the official name, so look on the latest ranked board the club is on
  const nameBoard = entries.find((item) => isRankedSeason(webIdOf(item)));
  const officialName = nameBoard
    ? await fetchOfficialName(webIdOf(nameBoard), club.clubTag, signal).catch(
        () => undefined,
      )
    : undefined;

  return {
    tag: club.clubTag,
    officialName:
      officialName?.toLowerCase() === club.clubTag.toLowerCase()
        ? undefined
        : officialName,
    board: entry && boardName(webIdOf(entry)),
    rank: entry?.clubRank,
    value: entry && clubValue(webIdOf(entry), entry.totalValue),
    members: entry?.memberCount,
    fields: parseFields(params, clubFields, clubFields),
  };
};
