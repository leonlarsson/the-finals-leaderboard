import { useHotkey } from "@tanstack/react-hotkeys";
import { getRouteApi } from "@tanstack/react-router";
import { RowData } from "@tanstack/react-table";
import { CheckIcon, ClockIcon, PlusCircle, XIcon } from "lucide-react";
import { useRef, useState } from "react";
import { ResponsivePopover } from "@/components/ResponsivePopover";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { useSearchHistory } from "@/hooks/useSearchHistory";
import { cn } from "@/lib/utils";
import { LeaderboardId, leaderboards } from "@/utils/leaderboards";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "../ui/command";
import { Input } from "../ui/input";
import { Separator } from "../ui/separator";
import { DataTable } from "./dataTableFeatures";

type LeaderboardDataTableToolbarProps<TData extends RowData> = {
  leaderboardId: LeaderboardId;
  table: DataTable<TData>;
};

export function LeaderboardDataTableToolbar<TData extends RowData>({
  leaderboardId,
  table,
}: LeaderboardDataTableToolbarProps<TData>) {
  const { useSearch, useNavigate } = getRouteApi("/");
  const { name } = useSearch({
    select: ({ name }) => ({
      name: name ?? "",
    }),
  });

  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const { history, addToHistory, removeFromHistory, clearHistory } =
    useSearchHistory();

  useHotkey("/", () => {
    searchInputRef.current?.focus();
    searchInputRef.current?.select();
  });

  const handleSelectHistory = (selectedName: string) => {
    nameColumn.setFilterValue(selectedName);
    navigate({
      viewTransition: true,
      search: (prev) => ({
        ...prev,
        name: selectedName.length ? selectedName : undefined,
      }),
    });

    setHistoryOpen(false);
  };

  const nameColumn = table.getColumn("name")!;
  const fameColumn = leaderboards[leaderboardId].features.includes(
    "leagueFilter",
  )
    ? table.getColumn("fame")
    : null;
  const uniqueLeagues = [
    ...new Set(
      Array.from(fameColumn?.getFacetedUniqueValues()?.keys() ?? []).map(
        ({ league }) => league,
      ),
    ),
  ];

  const selectedValues = new Set(fameColumn?.getFilterValue() as string[]);

  return (
    <div className="flex flex-wrap gap-2">
      <div className="group relative min-w-0 flex-1 sm:max-w-xs">
        <Input
          ref={searchInputRef}
          type="search"
          className="w-full select-none data-[active=true]:border-foreground sm:pr-12"
          data-active={!!name}
          placeholder={isMobile ? "Filter names..." : "Filter usernames..."}
          maxLength={20}
          value={(nameColumn.getFilterValue() as string | undefined) ?? ""}
          onFocus={() => {
            if (history.length > 0) setHistoryOpen(true);
          }}
          onBlur={(e) => {
            setHistoryOpen(false);

            if (e.target.value) addToHistory(e.target.value);
          }}
          onChange={(event) => {
            nameColumn.setFilterValue(event.target.value);
            navigate({
              viewTransition: true,
              search: (prev) => ({
                ...prev,
                name: event.target.value.length
                  ? event.target.value
                  : undefined,
              }),
            });
          }}
        />

        <kbd className="pointer-events-none absolute right-3 top-1/2 max-sm:hidden -translate-y-1/2 rounded border border-neutral-200 px-1.5 py-0.5 font-mono text-xs text-neutral-400 transition-opacity group-focus-within:opacity-0 dark:border-neutral-700">
          /
        </kbd>

        {/* History dropdown */}
        {historyOpen && history.length > 0 && (
          <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden border border-foreground/20 bg-popover shadow-lg">
            <div className="flex items-center justify-between gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-400">
              <span className="flex items-center gap-1.5">
                <ClockIcon className="size-3" />
                Recent searches
              </span>

              <button
                className="normal-case tracking-normal text-neutral-400 hover:text-red-500 max-sm:-my-2 max-sm:py-2"
                onMouseDown={(e) => {
                  e.preventDefault();
                  clearHistory();
                }}
              >
                Clear all
              </button>
            </div>

            {history.map((historyName) => (
              <div
                key={historyName}
                className="flex items-center justify-between gap-1 px-3 py-1.5 hover:bg-neutral-100 max-sm:py-0 dark:hover:bg-neutral-800"
              >
                <button
                  className="flex-1 text-left text-sm max-sm:py-2.5 max-sm:text-[15px]"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectHistory(historyName);
                  }}
                >
                  {historyName}
                </button>

                <button
                  className="shrink-0 text-neutral-400 hover:text-red-500 max-sm:-mr-2 max-sm:p-2.5"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    removeFromHistory(historyName);
                  }}
                  title="Remove from history"
                >
                  <XIcon className="size-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {leaderboards[leaderboardId].features.includes("leagueFilter") && (
        <ResponsivePopover
          title="Filter leagues"
          className="w-[200px] p-0 font-saira"
          trigger={
            <Button
              variant="outline"
              size="sm"
              className="h-10 select-none data-[active=true]:border-foreground"
              data-active={selectedValues.size > 0}
            >
              <PlusCircle className="h-4 w-4" />

              <span className="max-sm:hidden">Filter leagues</span>

              <span className="sm:hidden">Leagues</span>

              {selectedValues.size > 0 && (
                <>
                  <Separator orientation="vertical" className="mx-2 h-4" />

                  <Badge
                    variant="secondary"
                    className="rounded-sm px-1 font-medium md:hidden"
                  >
                    {selectedValues.size}
                  </Badge>

                  <div className="hidden gap-1 font-medium md:flex">
                    {selectedValues.size > 2 ? (
                      <Badge
                        variant="secondary"
                        className="rounded-sm px-1 font-medium"
                      >
                        {selectedValues.size} selected
                      </Badge>
                    ) : (
                      Array.from(selectedValues).map((value) => (
                        <Badge
                          key={value}
                          variant="secondary"
                          className="rounded-sm px-1 font-medium"
                        >
                          {value}
                        </Badge>
                      ))
                    )}
                  </div>
                </>
              )}
            </Button>
          }
        >
          <Command className="max-sm:rounded-none">
            <CommandInput placeholder="Filter..." />

            <CommandList className="max-sm:max-h-none">
              <CommandEmpty>No league found.</CommandEmpty>

              <CommandGroup>
                {uniqueLeagues.map((league) => {
                  const isSelected = selectedValues.has(league);

                  // TODO: Take current filters into account?
                  const amountOfPlayersInLeague = Array.from(
                    fameColumn?.getFacetedUniqueValues().keys() ?? [],
                  ).filter(({ league: l }) => l === league).length;

                  return (
                    <CommandItem
                      // https://github.com/shadcn-ui/ui/pull/1522
                      value={league}
                      key={league}
                      className="max-sm:min-h-12 max-sm:text-[15px]"
                      onSelect={() => {
                        isSelected
                          ? selectedValues.delete(league)
                          : selectedValues.add(league);

                        const filterValues = Array.from(selectedValues);
                        fameColumn?.setFilterValue(filterValues);

                        navigate({
                          search: (prev) => ({
                            ...prev,
                            leagues: filterValues.length
                              ? filterValues
                              : undefined,
                          }),
                        });
                      }}
                    >
                      <div
                        className={cn(
                          "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary",
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "opacity-50 [&_svg]:invisible",
                        )}
                      >
                        <CheckIcon className={cn("h-4 w-4")} />
                      </div>

                      <div className="flex w-full items-center justify-between">
                        <span>{league}</span>

                        <Badge
                          variant="secondary"
                          className="rounded-sm px-1 text-xs"
                        >
                          {amountOfPlayersInLeague.toLocaleString("en")}
                        </Badge>
                      </div>
                    </CommandItem>
                  );
                })}
              </CommandGroup>

              {selectedValues.size > 0 && (
                <>
                  <CommandSeparator />

                  <CommandGroup>
                    <CommandItem
                      onSelect={() => {
                        fameColumn?.setFilterValue(undefined);
                        navigate({
                          search: (prev) => ({
                            ...prev,
                            leagues: undefined,
                          }),
                        });
                      }}
                      className="justify-center text-center max-sm:min-h-12 max-sm:text-[15px]"
                    >
                      Clear filters
                    </CommandItem>
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </ResponsivePopover>
      )}
    </div>
  );
}
