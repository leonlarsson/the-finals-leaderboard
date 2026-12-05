import { useSearch } from "@tanstack/react-router";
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
import { Club } from "@/types";
import Loading from "../Loading";
import ClubsDataTableToolbar from "./ClubsDataTableToolbar";
import { ClubsMobileList } from "./ClubsMobileList";
import { DataTablePagination } from "./DataTablePagination";

interface DataTableProps<TData, TValue> {
  queryState: {
    isLoading: boolean;
    isRefetching: boolean;
  };
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  /** Name of the combined stat, shown under it in the phone layout. */
  valueLabel: string;
}

export function ClubsDataTable<TData, TValue>({
  queryState,
  columns,
  data,
  valueLabel,
}: DataTableProps<TData, TValue>) {
  const { clubTag } = useSearch({
    from: "/",
    select: ({ clubTag }) => ({ clubTag }),
  });

  const [sorting, setSorting] = useState<SortingState>([
    {
      id: "rank",
      desc: true,
    },
  ]);

  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([
    { id: "clubTag", value: clubTag ?? "" },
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

  const listTopRef = useRef<HTMLDivElement>(null);

  return (
    <div className="space-y-3">
      <ClubsDataTableToolbar table={table} />

      <div ref={listTopRef} className="scroll-mt-4 space-y-2">
        <DataTablePagination table={table} type="clubs" hotkeys />

        <div className="md:hidden">
          <ClubsMobileList
            clubs={table.getRowModel().rows.map((row) => row.original as Club)}
            isLoading={queryState.isLoading}
            skeletonRows={table.getState().pagination.pageSize}
            valueLabel={valueLabel}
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
              {table.getRowModel().rows?.length ? (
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
                    {queryState.isLoading ? (
                      <Loading justifyCenter />
                    ) : (
                      "No results."
                    )}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <DataTablePagination
          table={table}
          type="clubs"
          scrollTarget={listTopRef}
        />
      </div>
    </div>
  );
}
