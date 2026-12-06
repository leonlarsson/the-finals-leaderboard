import { getRouteApi } from "@tanstack/react-router";
import { RowData } from "@tanstack/react-table";
import { cn } from "@/lib/utils";
import { Input } from "../ui/input";
import { DataTable } from "./dataTableFeatures";

type Props<TData extends RowData> = {
  table: DataTable<TData>;
};

export default function <TData extends RowData>({ table }: Props<TData>) {
  const navigate = getRouteApi("/").useNavigate();

  const clubTagColumn = table.getColumn("clubTag")!;

  // Club pages link here with "exactCt:TAG" to match that one tag only
  const isExact = String(clubTagColumn.getFilterValue() ?? "").startsWith(
    "exactCt:",
  );

  return (
    <div className="flex flex-wrap gap-2">
      <div className="relative w-full sm:max-w-xs">
        <Input
          type="search"
          className={cn(
            "select-none data-[active=true]:border-foreground",
            isExact && "pr-16",
          )}
          data-active={!!clubTagColumn.getFilterValue()}
          placeholder="Filter club tags..."
          maxLength={20}
          value={String(clubTagColumn.getFilterValue() ?? "").replace(
            /^exactCt:/,
            "",
          )}
          onChange={(event) => {
            clubTagColumn.setFilterValue(event.target.value);

            navigate({
              viewTransition: true,
              search: (prev) => ({
                ...prev,
                clubTag: event.target.value.length
                  ? event.target.value
                  : undefined,
              }),
            });
          }}
        />

        {isExact && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 border px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-none text-muted-foreground">
            Exact
          </span>
        )}
      </div>
    </div>
  );
}
