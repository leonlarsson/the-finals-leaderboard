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
import { Fragment, useRef, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { BaseUserWithExtras } from "@/types";
import { LeaderboardId, leaderboards } from "@/utils/leaderboards";
import { DataTablePagination } from "./DataTablePagination";
import { LeaderboardDataTableToolbar } from "./LeaderboardDataTableToolbar";
import { LeaderboardMobileList } from "./LeaderboardMobileList";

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
}

export function LeaderboardDataTable<TData, TValue>({
  leaderboardId,
  queryState,
  columns,
  data,
  initialNameFilter,
  initialLeagues,
  showToolbar = true,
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
          Number(localStorage.getItem("tfl-table-page-size")) || 10,
          100,
        ),
      },
    },
  });

  // Pagination falls back to a 10K row count while loading, so hide it when there's no data at all
  const showPagination = queryState.isLoading || data.length > 0;

  const listTopRef = useRef<HTMLDivElement>(null);

  return (
    <div className="space-y-3">
      {showToolbar && (
        <LeaderboardDataTableToolbar
          leaderboardId={leaderboardId}
          table={table}
        />
      )}

      <div ref={listTopRef} className="scroll-mt-4 space-y-2">
        {showPagination && (
          <DataTablePagination table={table} type="players" hotkeys />
        )}

        <div className="md:hidden">
          <LeaderboardMobileList
            leaderboardId={leaderboardId}
            users={table
              .getRowModel()
              .rows.map((row) => row.original as BaseUserWithExtras)}
            isLoading={queryState.isLoading}
            skeletonRows={table.getState().pagination.pageSize}
          />
        </div>

        <div className="max-md:hidden">
          <Table className="min-w-[600px]">
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="hover:bg-inherit">
                  {headerGroup.headers.map((header) => {
                    return (
                      <TableHead key={header.id}>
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
                Array.from({ length: 10 }).map((_, i) => (
                  <TableRow key={i} className="animate-pulse">
                    {columns.map((_, j) => (
                      <TableCell key={j} className="p-3">
                        <div
                          className={`h-5 rounded bg-neutral-200 dark:bg-neutral-700 ${
                            j === 0
                              ? "w-8"
                              : j === 1
                                ? "w-10"
                                : j === 2
                                  ? "w-36"
                                  : "w-16"
                          }`}
                        />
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
                    className="h-24 text-center"
                  >
                    No results.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {showPagination && (
          <DataTablePagination
            table={table}
            type="players"
            scrollTarget={listTopRef}
          />
        )}
      </div>
    </div>
  );
}
