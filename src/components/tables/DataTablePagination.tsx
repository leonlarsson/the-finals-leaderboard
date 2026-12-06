// Borrowed from https://ui.shadcn.com/docs/components/data-table#pagination-1

import { useHotkey } from "@tanstack/react-hotkeys";
import { RowData } from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { RefObject } from "react";
import { Button } from "../ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { DataTable } from "./dataTableFeatures";

interface DataTablePaginationProps<TData extends RowData> {
  table: DataTable<TData>;
  type: "players" | "clubs" | "members";
  /** localStorage key the chosen page size is saved under */
  pageSizeStorageKey?: string;
  isLoading?: boolean;
  /** Bind the arrow keys to paging. Only one pagination per table should, or each press skips several pages. */
  hotkeys?: boolean;
  /** Scrolled back into view after paging, for a pagination that sits below its table. */
  scrollTarget?: RefObject<HTMLElement | null>;
}

// Typical totals, so the loading placeholders match the width of the real text
const expectedRows = { players: 10_000, clubs: 4_000, members: 50 };

const skeletonTextClass =
  "inline-block animate-pulse select-none whitespace-nowrap bg-muted text-sm text-transparent";

export const DataTablePagination = <TData extends RowData>({
  table,
  type,
  isLoading = false,
  hotkeys = false,
  scrollTarget,
  pageSizeStorageKey = "tfl-table-page-size",
}: DataTablePaginationProps<TData>) => {
  // A null hotkey registers nothing, so the second pagination doesn't claim the keys too
  useHotkey(
    hotkeys ? "ArrowLeft" : null,
    () => {
      if (table.getCanPreviousPage()) table.previousPage();
    },
    { preventDefault: false },
  );

  useHotkey(
    hotkeys ? "ArrowRight" : null,
    () => {
      if (table.getCanNextPage()) table.nextPage();
    },
    { preventDefault: false },
  );

  const goToPage = (pageIndex: number) => {
    table.setPageIndex(pageIndex);

    const target = scrollTarget?.current;

    if (target && target.getBoundingClientRect().top < 0) {
      target.scrollIntoView({ block: "start" });
    }
  };

  const totalRows = table.getCoreRowModel().rows.length;
  const filteredRows = table.getFilteredRowModel().rows.length;
  const pageCount = table.getPageCount();
  const pageSize = table.state.pagination.pageSize;
  const expectedPages = Math.ceil(expectedRows[type] / pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      {isLoading ? (
        <span aria-hidden className={skeletonTextClass}>
          {expectedRows[type].toLocaleString("en")} {type}
        </span>
      ) : (
        <div className="text-sm text-muted-foreground">
          {filteredRows < totalRows ? (
            <>
              <span className="font-medium text-foreground">
                {filteredRows.toLocaleString("en")}
              </span>
              {" of "}
              {totalRows.toLocaleString("en")} {type}
            </>
          ) : (
            <>
              {totalRows.toLocaleString("en")}{" "}
              {totalRows === 1 ? type.slice(0, -1) : type}
            </>
          )}
        </div>
      )}

      <div className="flex items-center gap-2">
        <p className="text-sm font-medium">Rows per page</p>

        <Select
          value={`${table.state.pagination.pageSize}`}
          onValueChange={(value) => {
            localStorage.setItem(pageSizeStorageKey, value);
            table.setPageSize(Number(value));
          }}
        >
          <SelectTrigger
            className="h-8 w-[70px] max-sm:h-10 max-sm:w-20"
            aria-label="Rows per page"
          >
            <SelectValue placeholder={table.state.pagination.pageSize} />
          </SelectTrigger>

          <SelectContent side="top" className="font-saira">
            {[5, 10, 20, 30, 40, 50, 100].map((pageSize) => (
              <SelectItem key={pageSize} value={`${pageSize}`}>
                {pageSize}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {(isLoading || pageCount > 1) && (
        <div className="flex items-center justify-between gap-2 max-md:w-full">
          {isLoading ? (
            <span aria-hidden className={`${skeletonTextClass} font-medium`}>
              <span className="max-[380px]:hidden">Page&nbsp;</span>1 of{" "}
              {expectedPages}
            </span>
          ) : (
            <div className="flex items-center justify-center whitespace-nowrap text-sm font-medium">
              <span className="max-[380px]:hidden">Page&nbsp;</span>
              {table.state.pagination.pageIndex + 1} of {pageCount}
            </div>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Button
              variant="outline"
              className="size-8 p-0 max-sm:size-10"
              onClick={() => goToPage(0)}
              disabled={!table.getCanPreviousPage()}
              title="Go to first page"
            >
              <span className="sr-only">Go to first page</span>

              <ChevronsLeft className="size-4" />
            </Button>

            <Button
              variant="outline"
              className="size-8 p-0 max-sm:size-10"
              onClick={() => goToPage(table.state.pagination.pageIndex - 1)}
              disabled={!table.getCanPreviousPage()}
              title="Go to previous page"
            >
              <span className="sr-only">Go to previous page</span>

              <ChevronLeft className="size-4" />
            </Button>

            <Button
              variant="outline"
              className="size-8 p-0 max-sm:size-10"
              onClick={() => goToPage(table.state.pagination.pageIndex + 1)}
              disabled={!table.getCanNextPage()}
              title="Go to next page"
            >
              <span className="sr-only">Go to next page</span>

              <ChevronRight className="size-4" />
            </Button>

            <Button
              variant="outline"
              className="size-8 p-0 max-sm:size-10"
              onClick={() => goToPage(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
              title="Go to last page"
            >
              <span className="sr-only">Go to last page</span>

              <ChevronsRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
