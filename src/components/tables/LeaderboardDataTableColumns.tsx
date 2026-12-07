import { Link } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { ChevronDown, ChevronUp, ExternalLink, Minus } from "lucide-react";
import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BaseUser, BaseUserWithExtras } from "@/types";
import {
  clubBadgeClass,
  clubLinkTitle,
  officialNameToShow,
} from "@/utils/clubBadge";
import { LeaderboardId, leaderboards } from "@/utils/leaderboards";
import { PlayStationIcon, SteamIcon, XboxIcon } from "../icons";
import LeagueImage from "../LeagueImage";
import { LeaguePips, leagueColor } from "../LeaguePips";
import { SponsorImage } from "../SponsorImage";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";
import { DataTableColumnHeader } from "./DataTableColumnHeader";
import { DataTableFeatures } from "./dataTableFeatures";

const columnHelper = createColumnHelper<
  DataTableFeatures,
  BaseUserWithExtras
>();

// Natural order like the default alphanumeric sort, but much faster over 10,000 names
const nameCollator = new Intl.Collator("en", { numeric: true });

export const leaderboardDataTableColumns = (
  leaderboardId: LeaderboardId,
  selectedPlatform: string | undefined,
) => {
  return columnHelper.columns([
    // Rank
    columnHelper.accessor("rank", {
      id: "rank",
      invertSorting: true,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Rank" />
      ),
      cell: ({ getValue }) => {
        const rank = getValue();

        return (
          <span
            className={cn(
              "text-2xl font-[850] italic leading-none tracking-[-0.04em]",
              rank <= 3 && "text-brand-red",
            )}
          >
            {rank.toLocaleString("en")}
          </span>
        );
      },
    }),

    // Change
    columnHelper.accessor("change", {
      id: "change",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="24h change" />
      ),
      cell: ({ getValue }) => {
        const value = getValue();

        return value > 0 ? (
          <span className="inline-flex items-center gap-0.5 font-semibold text-up">
            <ChevronUp className="size-4" strokeWidth={3} />

            {value.toLocaleString("en")}
          </span>
        ) : value < 0 ? (
          <span className="inline-flex items-center gap-0.5 font-semibold text-brand-red">
            <ChevronDown className="size-4" strokeWidth={3} />

            {Math.abs(value).toLocaleString("en")}
          </span>
        ) : (
          <Minus className="size-4 text-muted-foreground/60" />
        );
      },
    }),

    // Name
    columnHelper.accessor(
      (user) =>
        `${user.clubTag ?? ""} ${user.name} ${user.steamName ?? ""} ${user.xboxName ?? ""} ${
          user.psnName ?? ""
        }`.toLowerCase(),
      {
        id: "name",
        sortFn: (rowA, rowB, columnId) =>
          nameCollator.compare(
            rowA.getValue<string>(columnId),
            rowB.getValue<string>(columnId),
          ),
        filterFn: (value, _, filterValue: string) => {
          // Filter by exact club tag
          if (filterValue.startsWith("clubTag:")) {
            const clubTag = filterValue.replace("clubTag:", "");

            return (
              value.original.clubTag?.toLowerCase() === clubTag.toLowerCase()
            );
          }

          // Regular filter
          const regularFilterableValue =
            `${value.original.name} ${value.original.steamName} ${value.original.xboxName} ${value.original.psnName} ${value.original.clubTag}`.toLowerCase();

          return regularFilterableValue.includes(filterValue.toLowerCase());
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Name" />
        ),
        cell: ({ row: { original: user } }) => {
          // If user has a non-empty platform name, show it in a tooltip
          // If no platform names are present, show just the Embark name
          return user.steamName || user.xboxName || user.psnName ? (
            <TooltipProvider>
              <Tooltip delayDuration={200}>
                <TooltipTrigger asChild className="w-fit">
                  {platformNamesInline(user)}
                </TooltipTrigger>

                <TooltipContent
                  align="start"
                  className="border bg-popover p-0 text-popover-foreground ring-0"
                >
                  {namePopoverContent(user)}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : (
            <span className="group/playerlink inline-flex items-center gap-1">
              {/* If platform selection is enabled, add the selected platform icon before the name */}
              {leaderboards[leaderboardId].features.includes(
                "platformSelection",
              ) && (
                <>
                  {selectedPlatform === "steam" && (
                    <SteamIcon className="inline size-5 opacity-60" />
                  )}

                  {selectedPlatform === "xbox" && (
                    <XboxIcon className="inline size-5 opacity-60" />
                  )}

                  {selectedPlatform === "psn" && (
                    <PlayStationIcon className="inline size-5 opacity-60" />
                  )}
                </>
              )}

              <Link
                to="/players/$playerName"
                params={{ playerName: user.name }}
                className="text-[15px] font-semibold transition-colors hover:text-brand-red"
              >
                {user.name}
              </Link>

              <ExternalLink className="size-3 opacity-0 transition-opacity group-hover/playerlink:opacity-40" />
            </span>
          );
        },
      },
    ),

    // XP
    columnHelper.accessor("xp", {
      id: "xp",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="XP" />
      ),
      cell: ({ getValue }) => (getValue() ?? 0).toLocaleString("en"),
    }),

    columnHelper.accessor("level", {
      id: "level",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Level" />
      ),
      cell: ({ getValue }) => (getValue() ?? 0).toLocaleString("en"),
    }),

    // Cashouts
    columnHelper.accessor("cashouts", {
      id: "cashouts",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Cashouts" />
      ),
      cell: ({ getValue }) =>
        (getValue() ?? 0).toLocaleString("en", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        }),
    }),

    // Fame
    columnHelper.accessor(
      (user) => ({
        fame: user.fame,
        rankScore: user.rankScore,
        league: user.league,
      }),
      {
        id: "fame",
        filterFn: (value, _, filterValue: string[]) =>
          !filterValue.length || filterValue.includes(value.original.league),
        header: ({ column }) => {
          return <DataTableColumnHeader column={column} title="League" />;
        },
        cell: ({ getValue, row }) => {
          const { fame, rankScore, league } = getValue();
          const score = fame ?? rankScore;

          return (
            <Popover>
              <PopoverTrigger className="-my-1 flex items-center gap-3 py-1 pr-2 text-left transition-colors hover:bg-foreground/5">
                <div className="size-[44px]">
                  {league && <LeagueImage league={league} size={44} />}
                </div>

                <div className="flex flex-col items-start gap-1.5">
                  <span className="flex items-center gap-2.5">
                    <span className="tf-title whitespace-nowrap text-[15px]">
                      {league}
                    </span>

                    {league && <LeaguePips league={league} />}
                  </span>

                  {(fame || rankScore) && (
                    <span className="text-sm leading-none text-muted-foreground">
                      {(fame ?? rankScore ?? 0).toLocaleString("en")}
                      {rankScore ? " RS" : " fame"}
                    </span>
                  )}
                </div>
              </PopoverTrigger>

              <PopoverContent
                align="start"
                className="w-72 overflow-hidden p-0 font-saira"
              >
                {/* Slash of league colour behind the badge, dark behind the text */}
                <div
                  className="relative flex h-24 items-end gap-3 px-4 pb-3 text-white"
                  style={{
                    background: `linear-gradient(110deg, ${leagueColor(league ?? "")} 0 34%, #0c0a0e 34.2%)`,
                  }}
                >
                  <div className="tf-halftone pointer-events-none absolute inset-0" />

                  <div className="relative -mb-8 shrink-0 drop-shadow-[0_6px_10px_rgb(0_0_0/0.35)]">
                    {league && <LeagueImage league={league} size={96} />}
                  </div>

                  <div className="relative flex min-w-0 flex-col gap-1.5">
                    <span className="text-[11px] font-semibold uppercase leading-none text-white/80">
                      League
                    </span>

                    <span className="tf-headline whitespace-nowrap text-[24px] [text-shadow:0_1px_0_rgb(0_0_0/0.25)]">
                      {league}
                    </span>
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-px bg-border pt-px text-sm">
                  <div className="flex flex-col gap-1 bg-popover px-4 pb-3 pt-9">
                    <dt className="text-[11px] font-semibold uppercase text-muted-foreground">
                      {rankScore !== undefined ? "Rank score" : "Fame"}
                    </dt>

                    <dd className="text-xl font-bold leading-none">
                      {(score ?? 0).toLocaleString("en")}
                    </dd>
                  </div>

                  <div className="flex flex-col gap-1 bg-popover px-4 pb-3 pt-9">
                    <dt className="text-[11px] font-semibold uppercase text-muted-foreground">
                      Rank
                    </dt>

                    <dd className="text-xl font-bold leading-none">
                      #{row.original.rank.toLocaleString("en")}
                    </dd>
                  </div>

                  {league && /\d/.test(league) && (
                    <div className="col-span-2 flex items-center justify-between bg-popover px-4 py-3">
                      <span className="text-[11px] font-semibold uppercase text-muted-foreground">
                        Tier
                      </span>

                      <LeaguePips league={league} />
                    </div>
                  )}
                </dl>
              </PopoverContent>
            </Popover>
          );
        },
      },
    ),

    // Sponsor
    columnHelper.accessor("sponsor", {
      id: "sponsor",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Sponsor" />
      ),
      cell: ({ getValue }) => (
        <div className="flex flex-col gap-2">
          <SponsorImage sponsor={getValue() ?? ""} size={80} />
        </div>
      ),
    }),

    // Fans
    columnHelper.accessor("fans", {
      id: "fans",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Fans" />
      ),
      cell: ({ getValue }) => (getValue() ?? 0).toLocaleString("en"),
    }),

    // Distance
    columnHelper.accessor("distance", {
      id: "distance",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Distance" />
      ),
      cell: ({ getValue }) =>
        `${(getValue() ?? 0).toLocaleString("en", {
          style: "decimal",
          maximumFractionDigits: 2,
        })} km`,
    }),

    // Games Won
    columnHelper.accessor("gamesWon", {
      id: "gamesWon",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Games Won" />
      ),
      cell: ({ getValue }) => (getValue() ?? 0).toLocaleString("en"),
    }),

    // Rounds Won
    columnHelper.accessor("roundsWon", {
      id: "roundsWon",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Rounds Won" />
      ),
      cell: ({ getValue }) => (getValue() ?? 0).toLocaleString("en"),
    }),

    // Total Rounds
    columnHelper.accessor("totalRounds", {
      id: "totalRounds",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Total Rounds" />
      ),
      cell: ({ getValue }) => (getValue() ?? 0).toLocaleString("en"),
    }),

    // Eliminations
    columnHelper.accessor("eliminations", {
      id: "eliminations",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Eliminations" />
      ),
      cell: ({ getValue }) => (getValue() ?? 0).toLocaleString("en"),
    }),

    // Score
    columnHelper.accessor("score", {
      id: "score" as const,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Score" />
      ),
      cell: ({ getValue }) => (getValue() ?? 0).toLocaleString("en"),
    }),

    // Points
    columnHelper.accessor("points", {
      id: "points" as const,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Points" />
      ),
      cell: ({ getValue }) => (getValue() ?? 0).toLocaleString("en"),
    }),

    // Damage Done
    columnHelper.accessor("damageDone", {
      id: "damageDone" as const,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Total Damage Done" />
      ),
      cell: ({ getValue }) => (getValue() ?? 0).toLocaleString("en"),
    }),

    // Tournament Wins
    columnHelper.accessor("tournamentWins", {
      id: "tournamentWins",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Tournament Wins" />
      ),
      cell: ({ getValue }) => (getValue() ?? 0).toLocaleString("en"),
    }),
  ]);
};

/** Columns for the given leaderboard, limited to the ones in its `tableColumns`. */
export const getLeaderboardTableColumns = (
  leaderboardId: LeaderboardId,
  selectedPlatform: string | undefined,
) =>
  leaderboardDataTableColumns(leaderboardId, selectedPlatform).filter(
    (col) =>
      col.id &&
      (leaderboards[leaderboardId].tableColumns as readonly string[]).includes(
        col.id,
      ),
  );

const platformNamesInline = (user: BaseUser) => {
  const [name, discriminator] = user.name.split("#");

  return (
    <div className="flex flex-col gap-1">
      <div>
        <div className="inline-flex items-center gap-1.5">
          {user.clubTag && (
            <ClickableClubTag
              clubTag={user.clubTag}
              officialClubName={user.officialClubName}
            />
          )}

          <Link
            to="/players/$playerName"
            params={{ playerName: user.name }}
            className="group/namelink inline-flex items-center gap-1 transition-colors hover:text-brand-red"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-[15px] font-semibold">{name}</span>

            {discriminator && (
              <span className="text-xs text-muted-foreground">
                #{discriminator}
              </span>
            )}

            <ExternalLink className="size-3 opacity-0 transition-opacity group-hover/namelink:opacity-40" />
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
        {user.steamName && (
          <span className="inline-flex items-center gap-1">
            <SteamIcon className="size-3.5 opacity-70" />

            <span>{user.steamName}</span>
          </span>
        )}

        {user.xboxName && (
          <span className="inline-flex items-center gap-1">
            <XboxIcon className="size-3.5 opacity-70" />

            <span>{user.xboxName}</span>
          </span>
        )}

        {user.psnName && (
          <span className="inline-flex items-center gap-1">
            <PlayStationIcon className="size-3.5 opacity-70" />

            <span>{user.psnName}</span>
          </span>
        )}
      </div>
    </div>
  );
};

const namePopoverContent = (user: BaseUser) => {
  if (!user.steamName && !user.xboxName && !user.psnName) return;

  const [name, discriminator] = user.name.split("#");
  const ids: [ReactNode, string, string | undefined][] = [
    [
      <>
        <img
          src="/images/misc/Embark.png"
          width={16}
          height={16}
          className="size-4 dark:hidden"
        />

        <img
          src="/images/misc/Embark-White.png"
          className="hidden size-4 dark:block"
        />
      </>,
      "Embark",
      user.name,
    ],
    [<SteamIcon className="size-4" />, "Steam", user.steamName],
    [<XboxIcon className="size-4" />, "Xbox", user.xboxName],
    [<PlayStationIcon className="size-4" />, "PlayStation", user.psnName],
  ];

  return (
    <div className="flex w-72 flex-col">
      <div className="flex flex-col gap-1.5 border-b px-3 pb-2.5 pt-3">
        <span className="flex min-w-0 items-baseline gap-1">
          <span className="tf-title truncate text-lg">{name}</span>

          {discriminator && (
            <span className="text-xs text-muted-foreground">
              #{discriminator}
            </span>
          )}
        </span>

        {user.clubTag && (
          <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            <span
              className={`${clubBadgeClass(!!user.officialClubName)} px-1.5 py-0.5 font-bold leading-none`}
            >
              {user.clubTag}
            </span>

            {officialNameToShow(user.clubTag, user.officialClubName) && (
              <span className="truncate font-medium text-foreground/80">
                {officialNameToShow(user.clubTag, user.officialClubName)}
              </span>
            )}
          </span>
        )}
      </div>

      <dl className="flex flex-col py-1.5">
        {ids
          .filter(([, , value]) => value)
          .map(([icon, label, value]) => (
            <div
              key={label}
              className="grid grid-cols-[16px_76px_minmax(0,1fr)] items-center gap-2 px-3 py-1"
            >
              {icon}

              <dt className="text-[11px] font-semibold uppercase text-muted-foreground">
                {label}
              </dt>

              <dd className="truncate text-sm font-medium">{value}</dd>
            </div>
          ))}
      </dl>
    </div>
  );
};

export const ClickableClubTag = ({
  clubTag,
  officialClubName,
}: {
  clubTag: string;
  officialClubName?: string;
}) => {
  return (
    <Link
      className={`${clubBadgeClass(!!officialClubName)} px-1.5 py-0.5 leading-none`}
      title={clubLinkTitle(officialClubName)}
      to="/clubs/$clubTag"
      params={{ clubTag }}
    >
      {clubTag}
    </Link>
  );
};
