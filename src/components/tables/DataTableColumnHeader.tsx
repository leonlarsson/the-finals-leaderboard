// Borrowed from https://ui.shadcn.com/docs/components/data-table#column-header

import { CellData, Column, RowData } from "@tanstack/react-table";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";
import { DataTableFeatures } from "./dataTableFeatures";

interface DataTableColumnHeaderProps<
  TData extends RowData,
  TValue extends CellData,
> extends React.HTMLAttributes<HTMLDivElement> {
  column: Column<DataTableFeatures, TData, TValue>;
  title: string;
}

export function DataTableColumnHeader<
  TData extends RowData,
  TValue extends CellData,
>({ column, title, className }: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort()) {
    return <div className={cn(className)}>{title}</div>;
  }

  return (
    <div className={cn("flex items-center space-x-2", className)}>
      <TooltipProvider>
        <Tooltip delayDuration={200} disableHoverableContent>
          <TooltipTrigger asChild className="w-fit">
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2 h-7 gap-1.5 px-2 text-[13px] text-muted-foreground hover:bg-transparent hover:text-foreground data-[state=open]:bg-accent [&_svg]:size-3.5"
              onClick={() => column.toggleSorting()}
            >
              <span>{title}</span>

              {column.getIsSorted() === "asc" ? (
                <ArrowUpIcon className="text-brand-red" />
              ) : column.getIsSorted() === "desc" ? (
                <ArrowDownIcon className="text-brand-red" />
              ) : (
                <ArrowUpDownIcon className="opacity-40" />
              )}
            </Button>
          </TooltipTrigger>

          <TooltipContent>
            Click to {(() => {
              switch (column.getNextSortingOrder()) {
                case "asc":
                  return "sort ascending";
                case "desc":
                  return "sort descending";
                default:
                  return "clear sorting";
              }
            })()}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
