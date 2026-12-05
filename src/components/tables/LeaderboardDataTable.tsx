import { getRouteApi } from "@tanstack/react-router";
import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { Fragment, ReactNode, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { BaseUserWithExtras } from "@/types";
import { LeaderboardId, leaderboards } from "@/utils/leaderboards";
import { DataTablePagination } from "./DataTablePagination";
import { LeaderboardDataTableToolbar } from "./LeaderboardDataTableToolbar";
import { LeaderboardMobileList } from "./LeaderboardMobileList";

/** Lists up to this many rows fit on the default page, so they don't need pagination */
export const SHORT_LIST_ROWS = 10;

interface LeaderboatdDataTableProps<TData, TValue> {
  leaderboardId: LeaderboardId;
  queryState: {
    isLoading: boolean;
    isRefetching: boolean;
  };
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  initialNameFilter?: string;
  initialLeagues?: string[];
  /** The toolbar syncs filters with the main page's URL, so hide it on other routes. */
  showToolbar?: boolean;
  /** Hide the pagination when all rows fit on one page, e.g. for short lists */
  hidePaginationIfSinglePage?: boolean;
  /** localStorage key for the page size, so other pages don't share the main leaderboard's setting */
  pageSizeStorageKey?: string;
  /** What the pagination calls the rows, e.g. "members" on the club page */
  paginationType?: "players" | "members";
}

export function LeaderboardDataTable<TData, TValue>({
  leaderboardId,
  queryState,
  columns,
  data,
  initialNameFilter,
  initialLeagues,
  showToolbar = true,
  hidePaginationIfSinglePage = false,
  pageSizeStorageKey = "tfl-table-page-size",
  paginationType = "players",
}: LeaderboatdDataTableProps<TData, TValue>) {
  const [sorting, setSorting] = useState<SortingState>([
    {
      id: "rank",
      desc: true,
    },
  ]);

  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([
    { id: "name", value: initialNameFilter ?? "" },
    ...(leaderboards[leaderboardId].features.includes("leagueFilter")
      ? [{ id: "fame", value: initialLeagues ?? [] }]
      : []),
  ]);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    state: {
      sorting,
      columnFilters,
    },
    initialState: {
      pagination: {
        pageSize: Math.min(
          Number(localStorage.getItem(pageSizeStorageKey)) || 10,
          100,
        ),
      },
    },
  });

  const navigate = getRouteApi("/").useNavigate();
  const listTopRef = useRef<HTMLDivElement>(null);

  const hasRows = table.getFilteredRowModel().rows.length > 0;
  const rawNameFilter =
    (table.getColumn("name")?.getFilterValue() as string) ?? "";
  const clubFilter = rawNameFilter.match(/^clubTag:(.*)$/)?.[1];
  const isFiltered = table
    .getState()
    .columnFilters.some(({ value }) =>
      Array.isArray(value) ? value.length > 0 : !!value,
    );

  const clearFilters = () => {
    table.resetColumnFilters(true);

    navigate({
      search: (prev) => ({ ...prev, name: undefined, leagues: undefined }),
    });
  };

  const emptyState: ReactNode = isFiltered ? (
    <div className="flex flex-col items-center gap-3">
      <p className="text-muted-foreground">
        {clubFilter ? (
          <>No players from [{clubFilter}] on this leaderboard.</>
        ) : rawNameFilter ? (
          <>No players match &ldquo;{rawNameFilter}&rdquo;.</>
        ) : (
          "No players match these filters."
        )}
      </p>

      {showToolbar && (
        <Button variant="outline" size="sm" onClick={clearFilters}>
          Clear filters
        </Button>
      )}
    </div>
  ) : (
    <p className="text-muted-foreground">No players to show.</p>
  );

  // Short lists like a club roster skip pagination while loading and when everything fits on one page.
  // Longer lists keep it, otherwise picking a big page size would hide the page size selector
  const hidePagination =
    hidePaginationIfSinglePage &&
    (queryState.isLoading ||
      (table.getPageCount() <= 1 && data.length <= SHORT_LIST_ROWS));

  return (
    <div className="space-y-3">
      {showToolbar && (
        <LeaderboardDataTableToolbar
          leaderboardId={leaderboardId}
          table={table}
        />
      )}

      <div ref={listTopRef} className="scroll-mt-4 space-y-2">
        {!hidePagination && (queryState.isLoading || hasRows) && (
          <DataTablePagination
            table={table}
            type={paginationType}
            pageSizeStorageKey={pageSizeStorageKey}
            isLoading={queryState.isLoading}
            hotkeys
          />
        )}

        <div className="md:hidden">
          <LeaderboardMobileList
            leaderboardId={leaderboardId}
            users={table
              .getRowModel()
              .rows.map((row) => row.original as BaseUserWithExtras)}
            isLoading={queryState.isLoading}
            skeletonRows={table.getState().pagination.pageSize}
            emptyState={emptyState}
          />
        </div>

        <div className="max-md:hidden">
          <Table className="min-w-[600px]">
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="hover:bg-inherit">
                  {headerGroup.headers.map((header) => {
                    return (
                      <TableHead
                        key={header.id}
                        className={columnWidths[header.column.id]}
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {queryState.isLoading ? (
                Array.from({
                  length: table.getState().pagination.pageSize,
                }).map((_, i) => (
                  <TableRow key={i} className="animate-pulse">
                    {table.getVisibleLeafColumns().map((column) => (
                      <TableCell key={column.id} className="p-3">
                        <SkeletonCell columnId={column.id} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <Fragment key={row.id}>
                    <TableRow>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className="p-3">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  </Fragment>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-32 text-center"
                  >
                    {emptyState}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {!hidePagination &&
          (queryState.isLoading || table.getPageCount() > 1) && (
            <DataTablePagination
              table={table}
              type={paginationType}
              pageSizeStorageKey={pageSizeStorageKey}
              isLoading={queryState.isLoading}
              scrollTarget={listTopRef}
            />
          )}
      </div>
    </div>
  );
}

// Fixed widths keep the columns from jumping as the visible rows change
const columnWidths: Record<string, string> = {
  rank: "w-28",
  change: "w-36",
  fame: "w-64",
};

// Same height and line layout as a loaded row, so the table does not jump when data arrives
const SkeletonCell = ({ columnId }: { columnId: string }) => {
  if (columnId === "fame") {
    return (
      <div className="flex items-center gap-3">
        <div className="size-11 bg-muted" />

        <div className="flex flex-col gap-2">
          <div className="h-4 w-24 bg-muted" />

          <div className="h-3 w-16 bg-muted" />
        </div>
      </div>
    );
  }

  if (columnId === "name") {
    return (
      <div className="flex h-10 flex-col justify-center gap-2">
        <div className="h-4 w-36 bg-muted" />

        <div className="h-3 w-24 bg-muted" />
      </div>
    );
  }

  return (
    <div className="flex h-10 items-center">
      <div
        className={cn(
          "bg-muted",
          columnId === "rank" ? "h-6 w-10" : "h-4 w-14",
        )}
      />
    </div>
  );
};
