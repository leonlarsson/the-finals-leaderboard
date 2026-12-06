import { clubMetric } from "@/components/club/clubValue";
import { type ClubApiLeaderboardEntry, fetchClub } from "@/utils/clubApi";
import { officialNameToShow } from "@/utils/clubBadge";
import {
  apiIdToWebId,
  type LeaderboardId,
  leaderboards,
} from "@/utils/leaderboards";
import { byRecency, fetchPlayer, type PlayerApiEntry } from "@/utils/playerApi";
import {
  allSeasons,
  clubCardFields,
  defaultClubCardFields,
  defaultPlayerCardFields,
  parseCardFields,
  parseCardLeaderboard,
  pickCardLeaderboard,
  playerCardFields,
  seasonsSummary,
  type TClubCardField,
  type TPlayerCardField,
} from "@/utils/shareCard";

export type TPlayerCard = {
  name: string;
  discriminator?: string;
  board?: string;
  rank?: number;
  league?: string;
  value?: { amount: string; label: string };
  clubTag?: string;
  officialClub: boolean;
  /** Left out when it's just the tag, e.g. TSM, which would show it twice */
  officialClubName?: string;
  platforms: { label: string; name: string }[];
  fields: TPlayerCardField[];
} & TAllSeasonsCard;

export type TClubCard = {
  tag: string;
  official: boolean;
  /** Left out when it's just the tag */
  officialName?: string;
  board?: string;
  rank?: number;
  value?: { amount: string; label: string };
  members?: number;
  fields: TClubCardField[];
} & TAllSeasonsCard;

/** Set only on all-seasons cards, where `rank` is the best ranked finish and `league` the peak league */
type TAllSeasonsCard = {
  bestSeason?: string;
  seasons?: number;
};

const boardName = (webId: string) =>
  leaderboards[webId as LeaderboardId]?.name ?? webId;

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
  const picked = pickCardLeaderboard(
    entries,
    (item) => apiIdToWebId(item.leaderboardId),
    parseCardLeaderboard(params.get("card")),
  );
  if (!picked) return null;

  // The all-seasons card takes the club and platform names from the newest row
  const summary =
    picked === allSeasons ? seasonsSummary(entries, "rank") : undefined;
  const entry = picked === allSeasons ? entries[0] : picked;

  const fields = parseCardFields(
    params.get("show"),
    playerCardFields,
    defaultPlayerCardFields,
  );

  const platforms = (
    [
      ["Steam", entry.steamName],
      ["Xbox", entry.xboxName],
      ["PSN", entry.psnName],
    ] as const
  ).flatMap(([label, name]) => {
    const value = text(name);

    return value ? [{ label, name: value }] : [];
  });

  const clubTag = text(entry.clubTag);
  const officialClubName = text(entry.officialClubName);

  return {
    name: player.displayName || player.name,
    discriminator: player.discriminator ?? undefined,
    board: summary
      ? "All seasons"
      : boardName(apiIdToWebId(entry.leaderboardId)),
    rank: summary
      ? summary.best?.rank
      : typeof entry.rank === "number"
        ? entry.rank
        : undefined,
    league: summary ? summary.peakLeague : text(entry.league),
    value: summary ? undefined : playerValue(entry),
    bestSeason: summary?.best?.season,
    seasons: summary?.seasons,
    clubTag,
    officialClub: !!officialClubName,
    officialClubName: clubTag
      ? officialNameToShow(clubTag, officialClubName)
      : undefined,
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

export const getClubCard = async (
  clubTag: string,
  params: URLSearchParams,
  signal: AbortSignal,
): Promise<TClubCard | null> => {
  // Members are only needed for the all-seasons card, but which card it is depends on the club's boards
  const club = await fetchClub(clubTag, { signal, withMembers: true });
  if (!club) return null;

  const entries = [...club.leaderboards].sort(byRecency);
  const webIdOf = (item: ClubApiLeaderboardEntry) =>
    apiIdToWebId(item.leaderboardId);
  const entry = pickCardLeaderboard(
    entries,
    webIdOf,
    parseCardLeaderboard(params.get("card")),
  );
  if (!entry) return null;

  const summary =
    entry === allSeasons ? seasonsSummary(entries, "clubRank") : undefined;

  return {
    tag: club.clubTag,
    official: !!club.officialClubName,
    officialName: officialNameToShow(club.clubTag, club.officialClubName),
    ...(entry === allSeasons
      ? {
          board: "All seasons",
          rank: summary?.best?.rank,
          bestSeason: summary?.best?.season,
          seasons: summary?.seasons,
          members: club.members.length,
        }
      : {
          board: boardName(webIdOf(entry)),
          rank: entry.clubRank,
          value: clubValue(webIdOf(entry), entry.totalValue),
          members: entry.memberCount,
        }),
    fields: parseCardFields(
      params.get("show"),
      clubCardFields,
      defaultClubCardFields,
    ),
  };
};
