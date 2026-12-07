import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { ArrowRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Club, panels } from "@/types";
import { fetchClub } from "@/utils/clubApi";
import { officialNameToShow } from "@/utils/clubBadge";
import { LeaderboardId, leaderboards } from "@/utils/leaderboards";
import { DataTableColumnHeader } from "./DataTableColumnHeader";
import { DataTableFeatures } from "./dataTableFeatures";
import { ClickableClubTag } from "./LeaderboardDataTableColumns";

const columnHelper = createColumnHelper<DataTableFeatures, Club>();

export const clubsDataTableColumns = (leaderboardId: LeaderboardId) => {
  const navigate = useNavigate({ from: "/" });
  const queryClient = useQueryClient();

  const columns: ColumnDef<DataTableFeatures, Club, any>[] = [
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

    // Club Tag
    columnHelper.accessor("clubTag", {
      id: "clubTag",
      filterFn: (value, _, filterValue: string) => {
        if (filterValue.startsWith("exactCt:")) {
          const clubTag = filterValue.replace("exactCt:", "");

          return value.original.clubTag.toLowerCase() === clubTag.toLowerCase();
        }

        // Fallback to default filter
        return value.original.clubTag
          .toLowerCase()
          .includes(filterValue.toLowerCase());
      },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Club" />
      ),
      cell: ({ getValue, row }) => {
        const officialName = officialNameToShow(
          getValue(),
          row.original.officialClubName,
        );

        return (
          <span className="flex min-w-0 items-center gap-1.5">
            <ClickableClubTag
              clubTag={getValue()}
              officialClubName={row.original.officialClubName}
            />

            {officialName && (
              <span className="truncate text-xs font-medium text-foreground/80">
                {officialName}
              </span>
            )}
          </span>
        );
      },
    }),

    // Members
    columnHelper.accessor("members", {
      id: "members",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Members (in top 10K)" />
      ),
      cell: ({ getValue, row }) => (
        <button
          className="font-semibold tabular-nums underline decoration-foreground/25 decoration-2 underline-offset-4 transition-colors hover:text-brand-red hover:decoration-brand-red"
          title="View members"
          onClick={() => {
            navigate({
              search: (prev) => ({
                ...prev,
                panel: panels.LEADERBOARD,
                name: `clubTag:${row.original.clubTag}`,
              }),
            });
          }}
        >
          {getValue().toLocaleString("en")}
        </button>
      ),
    }),
  ];

  const columnByTableColumn: Partial<
    Record<string, ColumnDef<DataTableFeatures, Club, any>>
  > = {
    fame: totalRankScoreColumn,
    fans: totalFansColumn,
    cashouts: totalCashoutsColumn,
    points: totalPointsColumn,
  };

  // Add column based on the leaderboard's tableColumns
  for (const col of leaderboards[leaderboardId]?.tableColumns ?? []) {
    const matched = columnByTableColumn[col];

    if (matched) {
      columns.push(matched);
      break;
    }
  }

  columns.push(
    columnHelper.display({
      header: "Club page",
      cell: ({ row }) => (
        <Link
          to="/clubs/$clubTag"
          params={{ clubTag: row.original.clubTag }}
          className="inline-flex items-center gap-1 whitespace-nowrap font-medium transition-colors hover:text-brand-red"
          onPointerEnter={() => {
            queryClient.prefetchQuery({
              queryKey: ["club", row.original.clubTag],
              queryFn: () =>
                fetchClub(row.original.clubTag, { withMembers: true }),
              staleTime: 5 * 60 * 1000,
            });
          }}
        >
          View club
          <ArrowRightIcon className="size-3.5" />
        </Link>
      ),
    }),
  );

  return columns;
};

// Total Rank Score
const totalRankScoreColumn = columnHelper.accessor("totalValue", {
  id: "rankScore",
  header: ({ column }) => (
    <DataTableColumnHeader column={column} title="Total Rank Score" />
  ),
  cell: ({ getValue }) => getValue().toLocaleString("en"),
});

// Total Fans
const totalFansColumn = columnHelper.accessor("totalValue", {
  id: "fans",
  header: ({ column }) => (
    <DataTableColumnHeader column={column} title="Total Fans" />
  ),
  cell: ({ getValue }) => getValue().toLocaleString("en"),
});

// Total Cashouts
const totalCashoutsColumn = columnHelper.accessor("totalValue", {
  id: "cashouts",
  header: ({ column }) => (
    <DataTableColumnHeader column={column} title="Total Cashouts" />
  ),
  cell: ({ getValue }) =>
    getValue().toLocaleString("en", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }),
});

// Total Points
const totalPointsColumn = columnHelper.accessor("totalValue", {
  id: "points",
  header: ({ column }) => (
    <DataTableColumnHeader column={column} title="Total Points" />
  ),
  cell: ({ getValue }) => getValue().toLocaleString("en"),
});
