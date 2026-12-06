import {
  defaultLeaderboardId,
  type LeaderboardId,
  leaderboards,
} from "./leaderboards";

// Link preview card options, shared by the share panel and the Worker that renders the card

export const playerCardFields = [
  "rank",
  "league",
  "score",
  "club",
  "platforms",
] as const;
export type TPlayerCardField = (typeof playerCardFields)[number];
export const defaultPlayerCardFields: readonly TPlayerCardField[] = [
  "rank",
  "league",
  "score",
  "club",
];

export const clubCardFields = ["rank", "score", "members"] as const;
export type TClubCardField = (typeof clubCardFields)[number];
export const defaultClubCardFields: readonly TClubCardField[] = clubCardFields;

export const cardFieldLabels: Record<
  TPlayerCardField | TClubCardField,
  string
> = {
  rank: "Rank",
  league: "League",
  score: "Score",
  club: "Club",
  platforms: "Platforms",
  members: "Members",
};

const hasText = (value: unknown) =>
  typeof value === "string" && value.trim() !== "";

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
      case "club":
        return hasText(entry.clubTag);
      case "platforms":
        return ["steamName", "xboxName", "psnName"].some((key) =>
          hasText(entry[key]),
        );
    }
  });

/** `?card=` takes the site's leaderboard ids, e.g. season11 or season12WorldTour */
export const parseCardLeaderboard = (lb: string | null | undefined) =>
  lb && lb in leaderboards ? (lb as LeaderboardId) : undefined;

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

/** The card's row: the one for `card`, else this season's ranked board. Never an older board, so a link without `card` always means this season */
export const pickCardLeaderboard = <T>(
  items: T[],
  idOf: (item: T) => string,
  lb?: LeaderboardId,
) => {
  const id = lb ?? defaultLeaderboardId;

  return items.find((item) => idOf(item) === id);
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
