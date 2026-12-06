import {
  apiIdToWebId,
  defaultLeaderboardId,
  getSeasonGroup,
  type LeaderboardId,
  leaderboards,
} from "./leaderboards";
import { leagueRanking } from "./leagues";

// Link preview card options, shared by the share panel and the Worker that renders the card

/** `?card=all` makes a card across every season instead of one leaderboard */
export const allSeasons = "all";
export type TCardBoard = LeaderboardId | typeof allSeasons;

export const playerCardFields = [
  "rank",
  "league",
  "score",
  "seasons",
  "club",
  "platforms",
] as const;
export type TPlayerCardField = (typeof playerCardFields)[number];
export const defaultPlayerCardFields: readonly TPlayerCardField[] = [
  "rank",
  "league",
  "score",
  "seasons",
  "club",
];

export const clubCardFields = ["rank", "score", "members", "seasons"] as const;
export type TClubCardField = (typeof clubCardFields)[number];
export const defaultClubCardFields: readonly TClubCardField[] = clubCardFields;

export const cardFieldLabels: Record<
  TPlayerCardField | TClubCardField,
  string
> = {
  rank: "Rank",
  league: "League",
  score: "Score",
  seasons: "Seasons",
  club: "Club",
  platforms: "Platforms",
  members: "Members",
};

type TCardRow = { leaderboardId: string } & Record<string, unknown>;

const hasText = (value: unknown) =>
  typeof value === "string" && value.trim() !== "";

const isRankedSeason = (webId: string) =>
  (
    leaderboards[webId as LeaderboardId]?.features as string[] | undefined
  )?.includes("rankedSeason") ?? false;

export type TSeasonsSummary = {
  best?: { rank: number; season: string };
  peakLeague?: string;
  seasons: number;
};

/** Best ranked finish, peak league and number of seasons across every board, for the all-seasons card */
export const seasonsSummary = (
  rows: TCardRow[],
  rankKey: "rank" | "clubRank",
): TSeasonsSummary => {
  const boards = rows
    .map((row) => ({ row, webId: apiIdToWebId(row.leaderboardId) }))
    .filter(({ webId }) => leaderboards[webId as LeaderboardId]?.enabled);

  let best: TSeasonsSummary["best"];
  let peakIndex = -1;

  for (const { row, webId } of boards) {
    if (!isRankedSeason(webId)) continue;

    const rank = row[rankKey];

    if (typeof rank === "number" && (!best || rank < best.rank)) {
      best = { rank, season: getSeasonGroup(webId) };
    }

    const leagueIndex =
      typeof row.league === "string" ? leagueRanking.indexOf(row.league) : -1;

    if (leagueIndex > peakIndex) peakIndex = leagueIndex;
  }

  return {
    best,
    peakLeague: peakIndex >= 0 ? leagueRanking[peakIndex] : undefined,
    seasons: new Set(boards.map(({ webId }) => getSeasonGroup(webId))).size,
  };
};

/** The fields a player's row has data for, e.g. sponsor boards have no league */
export const playerCardFieldsWithData = (
  entry: Record<string, unknown>,
): TPlayerCardField[] =>
  playerCardFields.filter((field) => {
    switch (field) {
      case "rank":
        return typeof entry.rank === "number";
      case "league":
        return hasText(entry.league);
      case "score":
        return [
          "rankScore",
          "fame",
          "cashouts",
          "fans",
          "points",
          "score",
          "tournamentWins",
        ].some((key) => typeof entry[key] === "number");
      case "seasons":
        return false;
      case "club":
        return hasText(entry.clubTag);
      case "platforms":
        return ["steamName", "xboxName", "psnName"].some((key) =>
          hasText(entry[key]),
        );
    }
  });

/** The fields an all-seasons player card has data for. Club and platforms come from the newest row */
export const playerAllSeasonsFieldsWithData = (
  summary: TSeasonsSummary,
  newest: Record<string, unknown>,
): TPlayerCardField[] => {
  const newestFields = playerCardFieldsWithData(newest);

  return playerCardFields.filter((field) => {
    switch (field) {
      case "rank":
        return !!summary.best;
      case "league":
        return !!summary.peakLeague;
      case "score":
        return false;
      case "seasons":
        return true;
      case "club":
      case "platforms":
        return newestFields.includes(field);
    }
  });
};

/** One board has no season count, and all seasons have no single score */
export const clubCardFieldsWithData = (
  board: TCardBoard,
  summary?: TSeasonsSummary,
): TClubCardField[] =>
  clubCardFields.filter((field) =>
    board === allSeasons
      ? field === "members" ||
        field === "seasons" ||
        (field === "rank" && !!summary?.best)
      : field !== "seasons",
  );

/** `?card=` takes the site's leaderboard ids, e.g. season11 or season12WorldTour, or `all` */
export const parseCardLeaderboard = (
  card: string | null | undefined,
): TCardBoard | undefined => {
  if (card === allSeasons) return allSeasons;

  return card && Object.hasOwn(leaderboards, card)
    ? (card as LeaderboardId)
    : undefined;
};

/** `?show=rank,league` picks the card fields; without it the card uses the defaults */
export const parseCardFields = <T extends string>(
  show: string | null | undefined,
  allowed: readonly T[],
  defaults: readonly T[],
): T[] => {
  if (show === null || show === undefined) return [...defaults];

  const wanted = show.toLowerCase().split(",");

  return allowed.filter((field) => wanted.includes(field));
};

/**
 * The card's row for `card`, or `all` for the all-seasons card.
 * Without `card` it's this season's ranked board, else all seasons, never a single older board
 */
export const pickCardLeaderboard = <T>(
  items: T[],
  idOf: (item: T) => string,
  card?: TCardBoard,
): T | typeof allSeasons | undefined => {
  if (items.length === 0) return undefined;
  if (card === allSeasons) return allSeasons;

  const row = items.find(
    (item) => idOf(item) === (card ?? defaultLeaderboardId),
  );

  return row ?? (card ? undefined : allSeasons);
};

/** Sets `card` and `show` on a link, leaving out whatever matches the card's defaults */
export const setCardSearchParams = <T extends string>(
  params: URLSearchParams,
  {
    lb,
    defaultLb,
    fields,
    allowed,
    defaults,
  }: {
    lb?: string;
    defaultLb?: string;
    fields: readonly T[];
    allowed: readonly T[];
    defaults: readonly T[];
  },
) => {
  if (lb && lb !== defaultLb) {
    params.set("card", lb);
  } else {
    params.delete("card");
  }

  const ordered = allowed.filter((field) => fields.includes(field));
  const isDefault =
    ordered.length === defaults.length &&
    ordered.every((field) => defaults.includes(field));

  if (isDefault) {
    params.delete("show");
  } else {
    params.set("show", ordered.join(","));
  }

  return params;
};
