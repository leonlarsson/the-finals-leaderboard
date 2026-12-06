import { getRouteApi, useSearch } from "@tanstack/react-router";
import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  Row,
  RowData,
  SortingState,
  useTable,
} from "@tanstack/react-table";
import {
  memo,
  ReactNode,
  startTransition,
  useDeferredValue,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useIsTableLayout } from "@/hooks/useMediaQuery";
import { Club } from "@/types";
import Loading from "../Loading";
import ClubsDataTableToolbar from "./ClubsDataTableToolbar";
import { ClubsMobileList } from "./ClubsMobileList";
import { DataTablePagination } from "./DataTablePagination";
import { DataTableFeatures, dataTableFeatures } from "./dataTableFeatures";

interface DataTableProps<TData extends RowData> {
  queryState: {
    isLoading: boolean;
    isRefetching: boolean;
  };
  columns: ColumnDef<DataTableFeatures, TData>[];
  data: TData[];
  /** Name of the combined stat, shown under it in the phone layout. */
  valueLabel: string;
}

export function ClubsDataTable<TData extends RowData>({
  queryState,
  columns,
  data,
  valueLabel,
}: DataTableProps<TData>) {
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

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    // Sorting all rows is slow, so the new order renders in the background
    onSortingChange: (updater) => startTransition(() => setSorting(updater)),
    onColumnFiltersChange: setColumnFilters,
    state: {
      sorting,
      columnFilters,
    },
    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize: Math.min(
          Number(localStorage.getItem("tfl-table-page-size")) || 10,
          100,
        ),
      },
    },
  });

  const navigate = getRouteApi("/").useNavigate();
  const listTopRef = useRef<HTMLDivElement>(null);
  const isTableLayout = useIsTableLayout();

  // Rows render after the next paint so input responds right away; isLoading is deferred too so both swap together
  const rows = useDeferredValue(table.getRowModel().rows);
  const isLoading = useDeferredValue(queryState.isLoading);
  const clubs = useMemo(() => rows.map((row) => row.original as Club), [rows]);

  const tagFilter = String(
    table.getColumn("clubTag")?.getFilterValue() ?? "",
  ).replace(/^exactCt:/, "");

  const clearFilter = () => {
    table.resetColumnFilters(true);

    navigate({ search: (prev) => ({ ...prev, clubTag: undefined }) });
  };

  const emptyState: ReactNode = tagFilter ? (
    <div className="flex flex-col items-center gap-3">
      <p className="text-muted-foreground">
        No clubs match &ldquo;{tagFilter}&rdquo;.
      </p>

      <Button variant="outline" size="sm" onClick={clearFilter}>
        Clear filter
      </Button>
    </div>
  ) : (
    <p className="text-muted-foreground">No clubs to show.</p>
  );

  return (
    <div className="space-y-3">
      <ClubsDataTableToolbar table={table} />

      <div ref={listTopRef} className="scroll-mt-4 space-y-2">
        {(queryState.isLoading ||
          table.getFilteredRowModel().rows.length > 0) && (
          <DataTablePagination
            table={table}
            type="clubs"
            isLoading={queryState.isLoading}
            hotkeys
          />
        )}

        {isTableLayout ? (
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
              {rows.length ? (
                <TableRows rows={rows} />
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-32 text-center"
                  >
                    {isLoading ? <Loading justifyCenter /> : emptyState}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        ) : (
          <MobileList
            clubs={clubs}
            isLoading={isLoading}
            skeletonRows={table.state.pagination.pageSize}
            valueLabel={valueLabel}
            // Only shown without rows, and leaving it out lets the memoized list skip renders
            emptyState={clubs.length ? null : emptyState}
          />
        )}

        {(queryState.isLoading || table.getPageCount() > 1) && (
          <DataTablePagination
            table={table}
            type="clubs"
            isLoading={queryState.isLoading}
            scrollTarget={listTopRef}
          />
        )}
      </div>
    </div>
  );
}

const TableRowsContent = <TData extends RowData>({
  rows,
}: {
  rows: Row<DataTableFeatures, TData>[];
}) => (
  <>
    {rows.map((row) => (
      <TableRow key={row.id}>
        {row.getAllCells().map((cell) => (
          <TableCell key={cell.id} className="p-3">
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </TableCell>
        ))}
      </TableRow>
    ))}
  </>
);

// Memoized so the render before the deferred rows catch up doesn't redo every cell
const TableRows = memo(TableRowsContent) as typeof TableRowsContent;
const MobileList = memo(ClubsMobileList);
