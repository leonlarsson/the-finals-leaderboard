import { Link } from "@tanstack/react-router";
import {
  createColumnHelper,
  flexRender,
  SortingState,
  useTable,
} from "@tanstack/react-table";
import { TrophyIcon } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { ErrorState } from "@/components/ErrorState";
import LeagueImage from "@/components/LeagueImage";
import { DataTableColumnHeader } from "@/components/tables/DataTableColumnHeader";
import { DataTablePagination } from "@/components/tables/DataTablePagination";
import {
  DataTableFeatures,
  dataTableFeatures,
} from "@/components/tables/dataTableFeatures";
import { SHORT_LIST_ROWS } from "@/components/tables/LeaderboardDataTable";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { BaseUserWithExtras } from "@/types";
import {
  defaultLeaderboardId,
  LeaderboardId,
  leaderboards,
} from "@/utils/leaderboards";
import { splitPlayerName } from "@/utils/playerName";
import { ClubEmptyState } from "./ClubEmptyState";
import { CLUB_MEMBERS_PAGE_SIZE_KEY } from "./clubSearch";
import { currentSeason, stripSeasonPrefix } from "./clubSeason";
import { useClubLeaderboards } from "./useClubLeaderboard";

type SeasonRow = {
  name: string;
  entries: Map<LeaderboardId, BaseUserWithExtras>;
};

const columnHelper = createColumnHelper<DataTableFeatures, SeasonRow>();

const hasLeagues = (id: LeaderboardId) =>
  leaderboards[id].features.includes("leagueFilter");

type ClubSeasonRanksViewProps = {
  clubTag: string;
  /** Current season leaderboards the club has members on, in `leaderboards` order */
  seasonLbIds: LeaderboardId[];
};

/** Every member on every current season leaderboard, to see who plays what */
export const ClubSeasonRanksView = ({
  clubTag,
  seasonLbIds,
}: ClubSeasonRanksViewProps) => {
  const { data, isLoading, isError, refetchFailed } = useClubLeaderboards(
    seasonLbIds,
    clubTag,
  );
  const listTopRef = useRef<HTMLDivElement>(null);

  // One row per member with their entry on each leaderboard, by best rank anywhere.
  // Sorting is stable, so members without a rank in the sorted column keep this order
  const rows = useMemo(() => {
    const byName = new Map<string, SeasonRow>();

    seasonLbIds.forEach((id, i) => {
      for (const user of data[i] ?? []) {
        const key = user.name.toLowerCase();

        if (!byName.has(key)) {
          byName.set(key, { name: user.name, entries: new Map() });
        }

        byName.get(key)!.entries.set(id, user);
      }
    });

    const bestRank = (row: SeasonRow) =>
      Math.min(...Array.from(row.entries.values(), (user) => user.rank));

    return Array.from(byName.values()).sort(
      (a, b) => bestRank(a) - bestRank(b),
    );
  }, [seasonLbIds, data]);

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("name", {
          id: "name",
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Member" />
          ),
          cell: ({ getValue }) => <MemberLink name={getValue()} />,
        }),
        ...seasonLbIds.map((id) =>
          columnHelper.accessor((row) => row.entries.get(id)?.rank, {
            id,
            sortUndefined: "last",
            header: ({ column }) => (
              <DataTableColumnHeader
                column={column}
                title={stripSeasonPrefix(leaderboards[id].name, currentSeason)}
                className="whitespace-nowrap"
              />
            ),
            cell: ({ row }) => {
              const user = row.original.entries.get(id);

              return (
                <span className="inline-flex h-7 items-center gap-1.5 whitespace-nowrap">
                  {hasLeagues(id) && (
                    <span className="inline-flex w-7 justify-center">
                      {user?.league && (
                        <LeagueImage league={user.league} size={28} />
                      )}
                    </span>
                  )}

                  {user ? (
                    <span
                      className={cn(
                        "font-semibold tabular-nums",
                        user.rank <= 3 && "text-brand-red",
                      )}
                    >
                      #{user.rank.toLocaleString("en")}
                    </span>
                  ) : (
                    <span className="text-muted-foreground/60">–</span>
                  )}
                </span>
              );
            },
          }),
        ),
      ]),
    [seasonLbIds],
  );

  // Best rank on the ranked leaderboard first
  const [sorting, setSorting] = useState<SortingState>(() => {
    const sortId = seasonLbIds.includes(defaultLeaderboardId)
      ? defaultLeaderboardId
      : seasonLbIds[0];

    return sortId ? [{ id: sortId, desc: false }] : [];
  });

  const table = useTable({
    features: dataTableFeatures,
    data: rows,
    columns,
    onSortingChange: setSorting,
    autoResetPageIndex: false,
    state: { sorting },
    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize: Math.min(
          Number(localStorage.getItem(CLUB_MEMBERS_PAGE_SIZE_KEY)) || 10,
          100,
        ),
      },
    },
  });

  if (seasonLbIds.length === 0) {
    return (
      <ClubEmptyState
        icon={TrophyIcon}
        title={`Not active in ${currentSeason}`}
        description={`No members are in the top 10K of a ${currentSeason} leaderboard.`}
      />
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Failed to load leaderboard data"
        onRetry={refetchFailed}
      />
    );
  }

  // Same rule as the leaderboard tables: short lists don't need pagination
  const showPagination =
    !isLoading && (table.getPageCount() > 1 || rows.length > SHORT_LIST_ROWS);

  // The sorted column's leaderboard goes first in the phone list
  const sortedId = sorting[0]?.id as LeaderboardId | undefined;
  const listLbIds =
    sortedId && seasonLbIds.includes(sortedId)
      ? [sortedId, ...seasonLbIds.filter((id) => id !== sortedId)]
      : seasonLbIds;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-pretty text-sm text-muted-foreground">
        Where each member ranks on the {currentSeason} leaderboards.
      </p>

      <div ref={listTopRef} className="scroll-mt-4 space-y-2">
        {showPagination && (
          <DataTablePagination
            table={table}
            type="members"
            pageSizeStorageKey={CLUB_MEMBERS_PAGE_SIZE_KEY}
          />
        )}

        <ol className="border-t md:hidden">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <li
                  key={i}
                  className="flex animate-pulse flex-col gap-2.5 border-b px-1 py-3"
                >
                  <div className="h-4 w-32 bg-muted" />

                  <div className="flex gap-1.5">
                    <div className="h-8 w-24 bg-muted" />

                    <div className="h-8 w-20 bg-muted" />
                  </div>
                </li>
              ))
            : table.getRowModel().rows.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-col gap-2 border-b px-1 py-3 transition-colors hover:bg-foreground/[0.035]"
                >
                  <MemberLink name={row.original.name} />

                  <div className="flex flex-wrap gap-1.5">
                    {listLbIds
                      .filter((id) => row.original.entries.has(id))
                      .map((id) => {
                        const user = row.original.entries.get(id)!;

                        return (
                          <span
                            key={id}
                            className="inline-flex min-h-8 items-center gap-1.5 border px-2 text-xs leading-none"
                          >
                            {hasLeagues(id) && user.league && (
                              <LeagueImage league={user.league} size={20} />
                            )}

                            <span className="text-muted-foreground">
                              {stripSeasonPrefix(
                                leaderboards[id].name,
                                currentSeason,
                              )}
                            </span>

                            <span
                              className={cn(
                                "font-bold tabular-nums",
                                user.rank <= 3 && "text-brand-red",
                              )}
                            >
                              #{user.rank.toLocaleString("en")}
                            </span>
                          </span>
                        );
                      })}
                  </div>
                </li>
              ))}
        </ol>

        <div className="max-md:hidden">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="hover:bg-inherit">
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className={
                        header.column.id === "name"
                          ? "sticky left-0 z-10 bg-background"
                          : undefined
                      }
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i} className="animate-pulse">
                      {columns.map((_, j) => (
                        <TableCell key={j} className="p-3">
                          <div
                            className={cn(
                              "h-5 bg-muted",
                              j === 0 ? "w-32" : "w-14",
                            )}
                          />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id} className="group">
                      {row.getAllCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          // Opaque hover color, so the sticky cell still covers the cells scrolled under it
                          className={cn(
                            "p-3",
                            cell.column.id === "name" &&
                              "sticky left-0 z-10 bg-background group-hover:shadow-[inset_0_0_0_999px_hsl(var(--foreground)/0.035)]",
                          )}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </div>

        {showPagination && table.getPageCount() > 1 && (
          <DataTablePagination
            table={table}
            type="members"
            pageSizeStorageKey={CLUB_MEMBERS_PAGE_SIZE_KEY}
            scrollTarget={listTopRef}
          />
        )}
      </div>
    </div>
  );
};

const MemberLink = ({ name: fullName }: { name: string }) => {
  const { name, tag } = splitPlayerName(fullName);

  return (
    <Link
      to="/players/$playerName"
      params={{ playerName: fullName }}
      title={fullName}
      className="inline-flex min-w-0 max-w-full items-baseline gap-0.5 whitespace-nowrap font-bold transition-colors hover:text-brand-red"
    >
      <span className="truncate">{name}</span>

      {tag !== undefined && (
        <span className="shrink-0 text-xs font-normal text-muted-foreground">
          #{tag}
        </span>
      )}
    </Link>
  );
};
