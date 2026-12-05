import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ChevronDown,
  ChevronUp,
  Minus,
  UserRoundIcon,
  UsersRoundIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { AutocompleteInput } from "@/components/AutocompleteInput";
import LeagueImage from "@/components/LeagueImage";
import { PageWrapper } from "@/components/PageWrapper";
import { shortLeaderboardName } from "@/components/SeasonAppearances";
import { SponsorImage } from "@/components/SponsorImage";
import { SuggestedMatchups } from "@/components/SuggestedMatchups";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { BaseUserWithExtras } from "@/types";
import { panels } from "@/types";
import {
  type ClubApiClub,
  type ClubApiLeaderboardEntry,
  fetchClub,
  searchClubs,
} from "@/utils/clubApi";
import {
  apiIdToWebId,
  getSeasonGroup,
  type Leaderboard,
  type LeaderboardId,
  leaderboards,
  seasonOrder,
} from "@/utils/leaderboards";
import {
  fetchPlayer,
  type PlayerApiResponse,
  searchPlayers,
} from "@/utils/playerApi";

enum CompareMode {
  Players = "players",
  Clubs = "clubs",
}

const searchSchema = z.object({
  players: z.string().array().optional(),
  clubs: z.string().array().optional(),
  mode: z.enum(CompareMode).optional(),
});

export const Route = createFileRoute("/compare")({
  validateSearch: (search) => searchSchema.parse(search),
  component: RouteComponent,
});

type PlatformMatch = { platform: "steam" | "xbox" | "psn"; value: string };

const platformMatchLabels: Record<PlatformMatch["platform"], string> = {
  steam: "Steam",
  xbox: "Xbox",
  psn: "PlayStation",
};

// platformMatch is only set when the query matched a linked Steam/Xbox/PSN name instead of the Embark name.
type PlayerSuggestion = {
  name: string;
  clubTag?: string;
  platformMatch?: PlatformMatch;
};

const fetchPlayerSuggestions = async (
  query: string,
  signal: AbortSignal,
): Promise<PlayerSuggestion[]> => {
  const entries = await searchPlayers(query, { signal });
  const lowerQuery = query.toLowerCase();

  type Candidate = PlayerSuggestion & { updatedAt: string; score: number };

  // Keep the most recently updated row per name so the suggestion reflects the player's current club.
  const byName = new Map<string, Candidate>();

  for (const entry of entries) {
    const user = entry as unknown as BaseUserWithExtras;

    if (!user.name) continue;

    const key = user.name.toLowerCase();
    const updatedAt = user.updatedAt ?? "";

    const nameMatches = key.includes(lowerQuery);
    let platformMatch: PlatformMatch | undefined;

    if (!nameMatches) {
      const platformNames: [PlatformMatch["platform"], string | undefined][] = [
        ["steam", user.steamName],
        ["xbox", user.xboxName],
        ["psn", user.psnName],
      ];
      const match = platformNames.find(
        ([, value]) => value && value.toLowerCase().includes(lowerQuery),
      );

      if (match) platformMatch = { platform: match[0], value: match[1]! };
    }

    const score = key.startsWith(lowerQuery)
      ? 0
      : platformMatch?.value.toLowerCase().startsWith(lowerQuery)
        ? 1
        : nameMatches
          ? 2
          : 3;

    const existing = byName.get(key);

    if (!existing || updatedAt > existing.updatedAt) {
      byName.set(key, {
        name: user.name,
        clubTag: user.clubTag,
        platformMatch,
        updatedAt,
        score,
      });
    }
  }

  return Array.from(byName.values())
    .sort((a, b) => a.score - b.score || b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 8)
    .map(({ name, clubTag, platformMatch }) => ({
      name,
      clubTag,
      platformMatch,
    }));
};

const leaderboardOrder = Object.keys(leaderboards);

const byLeaderboardOrder = (a: string, b: string) =>
  leaderboardOrder.indexOf(a) - leaderboardOrder.indexOf(b);

const renderPlayerSuggestion = (item: PlayerSuggestion) => (
  <span className="flex min-w-0 flex-col">
    <span className="flex items-center gap-1.5">
      <span className="truncate" title={item.name}>
        {item.name}
      </span>

      {item.clubTag && (
        <span className="shrink-0 text-neutral-400">[{item.clubTag}]</span>
      )}
    </span>

    {item.platformMatch && (
      <span
        className="truncate text-xs text-neutral-400"
        title={`via ${platformMatchLabels[item.platformMatch.platform]}: ${item.platformMatch.value}`}
      >
        via {platformMatchLabels[item.platformMatch.platform]}:{" "}
        {item.platformMatch.value}
      </span>
    )}
  </span>
);

type ClubSuggestion = { clubTag: string; memberCount: number };

const fetchClubSuggestions = async (
  query: string,
  signal: AbortSignal,
): Promise<ClubSuggestion[]> => {
  // searchClubs only returns members when withMembers is true, needed here for memberCount.
  const clubs = await searchClubs(query, { withMembers: true, signal });

  return clubs
    .slice(0, 8)
    .map((c) => ({ clubTag: c.clubTag, memberCount: c.members.length }));
};

function RouteComponent() {
  const {
    players = [],
    clubs = [],
    mode = CompareMode.Players,
  } = Route.useSearch();
  const navigate = useNavigate();
  const isClubMode = mode === CompareMode.Clubs;

  const [playerInputs, setPlayerInputs] = useState<[string, string]>([
    players[0] ?? "",
    players[1] ?? "",
  ]);
  const [clubInputs, setClubInputs] = useState<[string, string]>([
    clubs[0] ?? "",
    clubs[1] ?? "",
  ]);

  const player1 = players[0];
  const player2 = players[1];
  const club1Tag = clubs[0];
  const club2Tag = clubs[1];

  useEffect(() => {
    const title = isClubMode
      ? club1Tag && club2Tag
        ? `[${club1Tag}] vs [${club2Tag}] · Enhanced Leaderboard – THE FINALS`
        : "Compare Clubs · Enhanced Leaderboard – THE FINALS"
      : player1 && player2
        ? `${player1} vs ${player2} · Enhanced Leaderboard – THE FINALS`
        : "Compare Players · Enhanced Leaderboard – THE FINALS";
    document.title = title;

    return () => {
      document.title = "Enhanced Leaderboard – THE FINALS";
    };
  }, [isClubMode, player1, player2, club1Tag, club2Tag]);

  const player1Query = useQuery({
    queryKey: ["player", player1],
    queryFn: ({ signal }) => fetchPlayer(player1!, { signal }),
    staleTime: Infinity,
    enabled: !isClubMode && Boolean(player1),
  });

  const player2Query = useQuery({
    queryKey: ["player", player2],
    queryFn: ({ signal }) => fetchPlayer(player2!, { signal }),
    staleTime: Infinity,
    enabled: !isClubMode && Boolean(player2),
  });

  const isLoading =
    !isClubMode &&
    ((Boolean(player1) && player1Query.isLoading) ||
      (Boolean(player2) && player2Query.isLoading));

  const club1Query = useQuery({
    queryKey: ["club", club1Tag],
    queryFn: ({ signal }) =>
      fetchClub(club1Tag!, { withMembers: true, signal }),
    staleTime: Infinity,
    enabled: isClubMode && Boolean(club1Tag),
  });

  const club2Query = useQuery({
    queryKey: ["club", club2Tag],
    queryFn: ({ signal }) =>
      fetchClub(club2Tag!, { withMembers: true, signal }),
    staleTime: Infinity,
    enabled: isClubMode && Boolean(club2Tag),
  });

  const isLoadingClubs =
    isClubMode &&
    ((Boolean(club1Tag) && club1Query.isLoading) ||
      (Boolean(club2Tag) && club2Query.isLoading));

  const handleComparePlayers = () => {
    const trimmed = playerInputs.map((s) => s.trim()).filter(Boolean);
    navigate({
      to: "/compare",
      search: { players: trimmed.length ? trimmed : undefined },
    });
  };

  const handleCompareClubs = () => {
    const trimmed = clubInputs.map((s) => s.trim()).filter(Boolean);
    navigate({
      to: "/compare",
      search: {
        clubs: trimmed.length ? trimmed : undefined,
        mode: CompareMode.Clubs,
      },
    });
  };

  const pickPlayers = (sides: [string, string]) => {
    setPlayerInputs(sides);
    navigate({ to: "/compare", search: { players: sides } });
  };

  const pickClubs = (sides: [string, string]) => {
    setClubInputs(sides);
    navigate({
      to: "/compare",
      search: { clubs: sides, mode: CompareMode.Clubs },
    });
  };

  const switchMode = (nextMode: CompareMode) => {
    navigate({
      to: "/compare",
      search: {
        mode: nextMode === CompareMode.Players ? undefined : nextMode,
      },
    });
  };

  const player1Data = player1Query.data;
  const player2Data = player2Query.data;

  const getPlayerEntry = (
    data: PlayerApiResponse | null | undefined,
    webId: string,
  ) =>
    data?.leaderboards.find((l) => apiIdToWebId(l.leaderboardId) === webId) as
      | BaseUserWithExtras
      | undefined;

  const relevantLbIds = player1
    ? Array.from(
        new Set([
          ...(player1Data?.leaderboards.map((l) =>
            apiIdToWebId(l.leaderboardId),
          ) ?? []),
          ...(player2Data?.leaderboards.map((l) =>
            apiIdToWebId(l.leaderboardId),
          ) ?? []),
        ]),
      )
        .filter(
          (webId) =>
            (leaderboards[webId as LeaderboardId] as Leaderboard | undefined)
              ?.enabled,
        )
        .sort(byLeaderboardOrder)
    : [];

  const grouped = new Map<string, string[]>();

  for (const webId of relevantLbIds) {
    const group = getSeasonGroup(webId);

    if (!grouped.has(group)) grouped.set(group, []);
    grouped.get(group)!.push(webId);
  }

  const sortedGroups = [...grouped.entries()].sort(
    ([a], [b]) => seasonOrder.indexOf(a) - seasonOrder.indexOf(b),
  );

  const club1 = club1Query.data;
  const club2 = club2Query.data;

  const getClubEntry = (club: ClubApiClub | null | undefined, webId: string) =>
    club?.leaderboards.find((l) => apiIdToWebId(l.leaderboardId) === webId);

  const relevantClubLbIds = club1Tag
    ? Array.from(
        new Set([
          ...(club1?.leaderboards.map((l) => apiIdToWebId(l.leaderboardId)) ??
            []),
          ...(club2?.leaderboards.map((l) => apiIdToWebId(l.leaderboardId)) ??
            []),
        ]),
      ).sort(byLeaderboardOrder)
    : [];

  const clubGrouped = new Map<string, string[]>();

  for (const webId of relevantClubLbIds) {
    const group = getSeasonGroup(webId);

    if (!clubGrouped.has(group)) clubGrouped.set(group, []);
    clubGrouped.get(group)!.push(webId);
  }

  const clubSortedGroups = [...clubGrouped.entries()].sort(
    ([a], [b]) => seasonOrder.indexOf(a) - seasonOrder.indexOf(b),
  );

  return (
    <PageWrapper
      title={isClubMode ? "Compare clubs" : "Compare players"}
      meta="Data can be up to 4 hours old."
      actions={
        <div className="flex border border-white/55">
          {[
            {
              mode: CompareMode.Players,
              label: "Players",
              active: !isClubMode,
            },
            { mode: CompareMode.Clubs, label: "Clubs", active: isClubMode },
          ].map(({ mode, label, active }) => (
            <button
              key={label}
              onClick={() => switchMode(mode)}
              className={cn(
                "h-9 px-4 text-sm font-semibold uppercase transition-colors",
                active
                  ? "bg-white text-brand-red"
                  : "text-white/85 hover:bg-black/10 hover:text-white",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      <div>
        {!isClubMode ? (
          <div className="grid items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-2 border bg-card p-4">
              <label className="tf-title text-xs text-muted-foreground">
                Player 1
              </label>

              <AutocompleteInput
                value={playerInputs[0]}
                onChange={(v) => setPlayerInputs((prev) => [v, prev[1]])}
                onSelect={(item) =>
                  setPlayerInputs((prev) => [item.name, prev[1]])
                }
                onEnter={handleComparePlayers}
                placeholder="Name#1234"
                className="h-11 w-full text-base"
                queryKeyPrefix="compare-player-search"
                fetchItems={fetchPlayerSuggestions}
                getKey={(item) => item.name}
                getLabel={(item) => item.name}
                renderItem={renderPlayerSuggestion}
                maxLength={100}
              />
            </div>

            <span className="tf-headline flex items-center justify-center pr-1 text-4xl italic text-brand-red md:text-5xl">
              vs
            </span>

            <div className="flex min-w-0 flex-col gap-2 border bg-card p-4">
              <label className="tf-title text-xs text-muted-foreground">
                Player 2
              </label>

              <AutocompleteInput
                value={playerInputs[1]}
                onChange={(v) => setPlayerInputs((prev) => [prev[0], v])}
                onSelect={(item) =>
                  setPlayerInputs((prev) => [prev[0], item.name])
                }
                onEnter={handleComparePlayers}
                placeholder="Name#1234"
                className="h-11 w-full text-base"
                queryKeyPrefix="compare-player-search"
                fetchItems={fetchPlayerSuggestions}
                getKey={(item) => item.name}
                getLabel={(item) => item.name}
                renderItem={renderPlayerSuggestion}
                maxLength={100}
              />
            </div>

            <Button
              onClick={handleComparePlayers}
              className="h-11 md:col-span-3"
            >
              Compare
            </Button>
          </div>
        ) : (
          <div className="grid items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-2 border bg-card p-4">
              <label className="tf-title text-xs text-muted-foreground">
                Club 1
              </label>

              <AutocompleteInput
                value={clubInputs[0]}
                onChange={(v) => setClubInputs((prev) => [v, prev[1]])}
                onSelect={(item) =>
                  setClubInputs((prev) => [item.clubTag, prev[1]])
                }
                onEnter={handleCompareClubs}
                placeholder="Club tag"
                className="h-11 w-full text-base"
                queryKeyPrefix="compare-club-search"
                fetchItems={fetchClubSuggestions}
                getKey={(item) => item.clubTag}
                getLabel={(item) => item.clubTag}
                renderItem={(item) => (
                  <span className="flex items-center gap-1.5">
                    <span>[{item.clubTag}]</span>

                    <span className="text-neutral-400">
                      {item.memberCount} member
                      {item.memberCount === 1 ? "" : "s"}
                    </span>
                  </span>
                )}
                maxLength={100}
              />
            </div>

            <span className="tf-headline flex items-center justify-center pr-1 text-4xl italic text-brand-red md:text-5xl">
              vs
            </span>

            <div className="flex min-w-0 flex-col gap-2 border bg-card p-4">
              <label className="tf-title text-xs text-muted-foreground">
                Club 2
              </label>

              <AutocompleteInput
                value={clubInputs[1]}
                onChange={(v) => setClubInputs((prev) => [prev[0], v])}
                onSelect={(item) =>
                  setClubInputs((prev) => [prev[0], item.clubTag])
                }
                onEnter={handleCompareClubs}
                placeholder="Club tag"
                className="h-11 w-full text-base"
                queryKeyPrefix="compare-club-search"
                fetchItems={fetchClubSuggestions}
                getKey={(item) => item.clubTag}
                getLabel={(item) => item.clubTag}
                renderItem={(item) => (
                  <span className="flex items-center gap-1.5">
                    <span>[{item.clubTag}]</span>

                    <span className="text-neutral-400">
                      {item.memberCount} member
                      {item.memberCount === 1 ? "" : "s"}
                    </span>
                  </span>
                )}
                maxLength={100}
              />
            </div>

            <Button onClick={handleCompareClubs} className="h-11 md:col-span-3">
              Compare
            </Button>
          </div>
        )}

        {!isClubMode && player1 && !player2 && !isLoading && (
          <p className="mt-3 text-sm text-neutral-500">
            Enter a second player name above and click Compare.
          </p>
        )}

        {isClubMode && club1Tag && !club2Tag && !isLoadingClubs && (
          <p className="mt-3 text-sm text-neutral-500">
            Enter a second club tag above and click Compare.
          </p>
        )}
      </div>

      {!isClubMode && !(player1 && player2) && (
        <SuggestedMatchups mode="players" onPick={pickPlayers} />
      )}

      {isClubMode && !(club1Tag && club2Tag) && (
        <SuggestedMatchups mode="clubs" onPick={pickClubs} />
      )}

      {!isClubMode && player1 && player2 && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-2 items-center gap-3 border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-4 sm:p-4">
            <PlayerNameChip
              name={player1}
              notFound={!player1Query.isLoading && player1Data === null}
            />

            <Tally
              hidden={player1Data === null || player2Data === null}
              wins={[
                relevantLbIds.filter(
                  (id) =>
                    winner(
                      getPlayerEntry(player1Data, id)?.rank,
                      getPlayerEntry(player2Data, id)?.rank,
                    ) === 0,
                ).length,
                relevantLbIds.filter(
                  (id) =>
                    winner(
                      getPlayerEntry(player1Data, id)?.rank,
                      getPlayerEntry(player2Data, id)?.rank,
                    ) === 1,
                ).length,
              ]}
            />

            <div className="flex justify-end">
              <PlayerNameChip
                alignEnd
                name={player2}
                notFound={!player2Query.isLoading && player2Data === null}
              />
            </div>
          </div>

          {isLoading && (
            <p className="text-sm text-neutral-500">Loading data...</p>
          )}

          {!isLoading && sortedGroups.length === 0 && (
            <p className="text-neutral-500">
              Neither player was found in the top 10K of any leaderboard.
            </p>
          )}

          {sortedGroups.map(([season, webIds]) => (
            <div key={season}>
              <div className="tf-title mb-2 text-sm text-muted-foreground">
                {season}
              </div>

              <div className="border bg-card">
                <table className="w-full text-sm">
                  <tbody>
                    {webIds.map((webId, lbLocalIdx) => {
                      const lb = leaderboards[
                        webId as LeaderboardId
                      ] as Leaderboard;
                      const u1 = getPlayerEntry(player1Data, webId);
                      const u2 = getPlayerEntry(player2Data, webId);

                      return (
                        <ComparisonRow
                          key={webId}
                          lb={lb}
                          u1={u1}
                          u2={u2}
                          isLast={lbLocalIdx === webIds.length - 1}
                        />
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {isClubMode && club1Tag && club2Tag && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-2 items-center gap-3 border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-4 sm:p-4">
            <ClubNameChip
              clubTag={club1Tag}
              notFound={!club1Query.isLoading && club1 === null}
            />

            <Tally
              hidden={club1 === null || club2 === null}
              wins={[
                relevantClubLbIds.filter(
                  (id) =>
                    winner(
                      getClubEntry(club1, id)?.clubRank,
                      getClubEntry(club2, id)?.clubRank,
                    ) === 0,
                ).length,
                relevantClubLbIds.filter(
                  (id) =>
                    winner(
                      getClubEntry(club1, id)?.clubRank,
                      getClubEntry(club2, id)?.clubRank,
                    ) === 1,
                ).length,
              ]}
            />

            <div className="flex justify-end">
              <ClubNameChip
                alignEnd
                clubTag={club2Tag}
                notFound={!club2Query.isLoading && club2 === null}
              />
            </div>
          </div>

          {isLoadingClubs && (
            <p className="text-sm text-neutral-500">Loading data...</p>
          )}

          {!isLoadingClubs && clubSortedGroups.length === 0 && (
            <p className="text-neutral-500">
              Neither club was found in the top 10K of any leaderboard.
            </p>
          )}

          {clubSortedGroups.map(([season, webIds]) => (
            <div key={season}>
              <div className="tf-title mb-2 text-sm text-muted-foreground">
                {season}
              </div>

              <div className="border bg-card">
                <table className="w-full text-sm">
                  <tbody>
                    {webIds.map((webId, idx) => (
                      <ClubComparisonRow
                        key={webId}
                        webId={webId}
                        entry1={getClubEntry(club1, webId)}
                        entry2={getClubEntry(club2, webId)}
                        isLast={idx === webIds.length - 1}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </PageWrapper>
  );
}

const PlayerNameChip = ({
  name,
  notFound,
  alignEnd,
}: {
  name: string;
  notFound?: boolean;
  alignEnd?: boolean;
}) => {
  const [base, tag] = name.split("#");

  return (
    <div
      className={cn(
        "flex min-w-0 max-w-full flex-col gap-0.5",
        alignEnd && "items-end text-right",
      )}
    >
      <Link
        to="/players/$playerName"
        params={{ playerName: name }}
        className="flex min-w-0 max-w-full items-center gap-1.5 font-medium transition-colors hover:text-brand-red"
      >
        <UserRoundIcon className="hidden size-4 shrink-0 text-neutral-400 sm:block" />

        <span
          className={cn(
            "flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-1.5",
            alignEnd && "items-end",
          )}
        >
          <span className="max-w-full [overflow-wrap:anywhere]">{base}</span>

          {tag && (
            <span className="text-xs text-neutral-400 sm:text-base">
              #{tag}
            </span>
          )}
        </span>
      </Link>

      {notFound && (
        <span className="text-xs text-red-500">Player not found</span>
      )}
    </div>
  );
};

const ClubNameChip = ({
  clubTag,
  notFound,
  alignEnd,
}: {
  clubTag: string;
  notFound?: boolean;
  alignEnd?: boolean;
}) => {
  return (
    <div
      className={cn(
        "flex min-w-0 max-w-full flex-col gap-0.5",
        alignEnd && "items-end text-right",
      )}
    >
      <Link
        to="/clubs/$clubTag"
        params={{ clubTag }}
        className="flex min-w-0 max-w-full items-center gap-1.5 font-medium transition-colors hover:text-brand-red"
      >
        <UsersRoundIcon className="hidden size-4 shrink-0 text-neutral-400 sm:block" />

        <span className="[overflow-wrap:anywhere]">[{clubTag}]</span>
      </Link>

      {notFound && <span className="text-xs text-red-500">Club not found</span>}
    </div>
  );
};

const ClubComparisonRow = ({
  webId,
  entry1,
  entry2,
  isLast,
}: {
  webId: string;
  entry1: ClubApiLeaderboardEntry | undefined;
  entry2: ClubApiLeaderboardEntry | undefined;
  isLast: boolean;
}) => {
  const lb = leaderboards[webId as LeaderboardId] as Leaderboard | undefined;
  const w = winner(entry1?.clubRank, entry2?.clubRank);

  return (
    <tr
      className={`grid grid-cols-[1fr_auto_1fr] items-center ${!isLast ? "border-b border-neutral-200 dark:border-neutral-800" : ""}`}
    >
      <td
        className={cn(
          "px-3 py-3 sm:px-4",
          w === 0 && "shadow-[inset_4px_0_0_#d31f3c]",
        )}
      >
        <ClubStat entry={entry1} lb={lb} win={w === 0} />
      </td>

      <td className="px-1 py-3 text-center max-sm:max-w-[6.5rem] sm:px-4">
        {lb ? (
          <Link
            to="/"
            search={{ lb: webId as LeaderboardId, panel: panels.CLUBS }}
            title={lb.name}
            className="text-xs font-semibold uppercase text-muted-foreground transition-colors hover:text-brand-red"
          >
            {shortLeaderboardName(lb)}
          </Link>
        ) : (
          <span className="text-xs font-medium text-neutral-500">{webId}</span>
        )}
      </td>

      <td
        className={cn(
          "px-3 py-3 text-right sm:px-4",
          w === 1 && "shadow-[inset_-4px_0_0_#d31f3c]",
        )}
      >
        <ClubStat entry={entry2} lb={lb} align="right" win={w === 1} />
      </td>
    </tr>
  );
};

/** A club's combined total, in the unit its leaderboard ranks by. */
const formatClubTotal = (value: number, lb: Leaderboard | undefined) => {
  const cols = (lb?.tableColumns ?? []) as string[];

  if (cols.includes("fame")) return `${value.toLocaleString("en")} RS`;
  if (cols.includes("fans")) return `${value.toLocaleString("en")} fans`;

  if (cols.includes("cashouts")) {
    return value.toLocaleString("en", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    });
  }

  return `${value.toLocaleString("en")} pts`;
};

const ClubStat = ({
  entry,
  lb,
  align = "left",
  win = false,
}: {
  entry: ClubApiLeaderboardEntry | undefined;
  lb: Leaderboard | undefined;
  align?: "left" | "right";
  win?: boolean;
}) => {
  const side = align === "right" ? "items-end" : "items-start";

  if (!entry) {
    return (
      <div className={`flex flex-col ${side}`}>
        <span className="text-sm text-neutral-400">—</span>
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-1 ${side}`}>
      <BigRank rank={entry.clubRank} win={win} />

      <span className="whitespace-nowrap text-xs text-neutral-500">
        {formatClubTotal(entry.totalValue, lb)}
      </span>

      <span className="whitespace-nowrap text-xs text-neutral-500">
        {entry.memberCount.toLocaleString("en")} member
        {entry.memberCount === 1 ? "" : "s"}
      </span>
    </div>
  );
};

const ComparisonRow = ({
  lb,
  u1,
  u2,
  isLast,
}: {
  lb: Leaderboard;
  u1: BaseUserWithExtras | undefined;
  u2: BaseUserWithExtras | undefined;
  isLast: boolean;
}) => {
  const w = winner(u1?.rank, u2?.rank);

  return (
    <tr
      className={`grid grid-cols-[1fr_auto_1fr] items-center ${!isLast ? "border-b border-neutral-200 dark:border-neutral-800" : ""}`}
    >
      <td
        className={cn(
          "px-3 py-3 sm:px-4",
          w === 0 && "shadow-[inset_4px_0_0_#d31f3c]",
        )}
      >
        <PlayerStat user={u1} lb={lb} win={w === 0} />
      </td>

      <td className="px-1 py-3 text-center max-sm:max-w-[6.5rem] sm:px-4">
        <Link
          to="/"
          search={{ lb: lb.id as LeaderboardId, panel: panels.LEADERBOARD }}
          title={lb.name}
          className="text-xs font-semibold uppercase text-muted-foreground transition-colors hover:text-brand-red"
        >
          {shortLeaderboardName(lb)}
        </Link>
      </td>

      <td
        className={cn(
          "px-3 py-3 text-right sm:px-4",
          w === 1 && "shadow-[inset_-4px_0_0_#d31f3c]",
        )}
      >
        <PlayerStat user={u2} lb={lb} align="right" win={w === 1} />
      </td>
    </tr>
  );
};

const PlayerStat = ({
  user,
  lb,
  align = "left",
  win = false,
}: {
  user: BaseUserWithExtras | undefined;
  lb: Leaderboard;
  align?: "left" | "right";
  win?: boolean;
}) => {
  const cols = lb.tableColumns;
  const side = align === "right" ? "items-end" : "items-start";

  if (!user) {
    return (
      <div className={`flex flex-col ${side}`}>
        <span className="text-sm text-neutral-400">—</span>
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-1 ${side}`}>
      <BigRank rank={user.rank} win={win} />

      {cols.includes("change") && <RankChange change={user.change} />}

      {cols.includes("fame") && user.league && (
        <div className="flex items-center gap-1">
          <LeagueImage league={user.league} size={14} />

          <span className="whitespace-nowrap text-xs text-neutral-500">
            {user.league}
          </span>
        </div>
      )}

      {cols.includes("fame") &&
        (user.fame !== undefined || user.rankScore !== undefined) && (
          <span className="text-xs text-neutral-500">
            {(user.fame ?? user.rankScore ?? 0).toLocaleString("en")}{" "}
            {user.rankScore !== undefined ? "RS" : "fame"}
          </span>
        )}

      {cols.includes("fans") && user.sponsor && (
        <div className="flex items-center gap-1">
          <SponsorImage sponsor={user.sponsor} size={14} useIcon />

          <span className="text-xs text-neutral-500">
            {(user.fans ?? 0).toLocaleString("en")} fans
          </span>
        </div>
      )}

      {!cols.includes("fame") &&
        cols.includes("cashouts") &&
        user.cashouts !== undefined && (
          <span className="text-xs text-neutral-500">
            {user.cashouts.toLocaleString("en", {
              style: "currency",
              currency: "USD",
              maximumFractionDigits: 0,
            })}
          </span>
        )}

      {!cols.includes("fame") &&
        !cols.includes("cashouts") &&
        cols.includes("points") &&
        user.points !== undefined && (
          <span className="text-xs text-neutral-500">
            {user.points.toLocaleString("en")} pts
          </span>
        )}
    </div>
  );
};

const RankChange = ({ change }: { change: number }) => {
  if (change > 0) {
    return (
      <span className="inline-flex items-center text-xs text-up">
        <ChevronUp className="size-3" />

        {change.toLocaleString("en")}
      </span>
    );
  }

  if (change < 0) {
    return (
      <span className="inline-flex items-center text-xs text-brand-red">
        <ChevronDown className="size-3" />

        {Math.abs(change).toLocaleString("en")}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center text-xs text-neutral-500">
      <Minus className="size-3" />
    </span>
  );
};

/** 0 when the first rank is better, 1 when the second is, -1 for a tie or when either side is unranked. */
const winner = (a: number | undefined, b: number | undefined) => {
  if (a === undefined || b === undefined) return -1;
  if (a < b) return 0;
  if (b < a) return 1;

  return -1;
};

// Phones put the tally on its own row above the names so they get the full width
const tallyPlacement =
  "justify-self-center max-sm:order-first max-sm:col-span-2";

const Tally = ({
  wins,
  hidden,
}: {
  wins: [number, number];
  hidden?: boolean;
}) => {
  if (hidden) {
    return (
      <span
        className={cn(
          tallyPlacement,
          "tf-headline text-2xl italic text-brand-red max-sm:hidden",
        )}
      >
        vs
      </span>
    );
  }

  return (
    <div className={cn(tallyPlacement, "flex flex-col items-center gap-1")}>
      <span className="flex items-center gap-2 text-3xl font-[850] italic leading-none tracking-[-0.05em] sm:text-4xl">
        <span className={cn(wins[0] > wins[1] && "text-brand-red")}>
          {wins[0]}
        </span>

        <span className="text-2xl text-muted-foreground">–</span>

        <span className={cn(wins[1] > wins[0] && "text-brand-red")}>
          {wins[1]}
        </span>
      </span>

      <span className="whitespace-nowrap text-[10px] font-semibold uppercase text-muted-foreground sm:text-[11px]">
        Leaderboards won
      </span>
    </div>
  );
};

const BigRank = ({ rank, win }: { rank: number; win: boolean }) => (
  <span
    className={cn(
      "text-[28px] font-[850] italic leading-none tracking-[-0.05em]",
      win && "text-brand-red",
    )}
  >
    <span className="mr-0.5 text-base text-muted-foreground">#</span>

    {rank.toLocaleString("en")}
  </span>
);
