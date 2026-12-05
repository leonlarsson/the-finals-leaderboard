import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { FC, useState } from "react";
import { FavoriteStarButton } from "@/components/FavoriteStarButton";
import { ResponsivePopover } from "@/components/ResponsivePopover";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useLeaderboardFavorites } from "@/hooks/useLeaderboardFavorites";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";
import {
  defaultSeason,
  getSeasonGroup,
  Leaderboard,
  LeaderboardId,
  leaderboards,
  seasonOrder,
  splitLeaderboardName,
} from "@/utils/leaderboards";

// Searchable replacement for a plain <Select> of leaderboards.
// Groups items by season (via seasonOrder/getSeasonGroup) so the long
// "Older Leaderboards" list stays scannable instead of one flat list.
export const LeaderboardCombobox: FC<{
  group: "select1" | "select2";
  currentLeaderboard: Leaderboard;
  onSelect: (id: LeaderboardId) => void;
  onHoverItem?: (id: LeaderboardId) => void;
  /** If set, only these leaderboards are listed (e.g. the ones a club has data for). */
  availableIds?: ReadonlySet<LeaderboardId>;
  /** Style the trigger for the red page band. */
  onBand?: boolean;
}> = ({
  group,
  currentLeaderboard,
  onSelect,
  onHoverItem,
  availableIds,
  onBand,
}) => {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const { isLeaderboardFavorite, toggleLeaderboardFavorite } =
    useLeaderboardFavorites();

  const items = Object.values(leaderboards).filter(
    (x) =>
      x.group === group &&
      x.enabled &&
      (!availableIds || availableIds.has(x.id as LeaderboardId)),
  );

  const favoriteItems = items.filter((x) =>
    isLeaderboardFavorite(x.id as LeaderboardId),
  );

  const seasonGroups = seasonOrder
    .map((season) => ({
      season,
      items: items.filter((x) => getSeasonGroup(x.id) === season),
    }))
    .filter((x) => x.items.length > 0);

  const triggerLabel =
    group === "select1"
      ? `Season ${defaultSeason} Leaderboards`
      : "Older Leaderboards";

  const isCurrentGroup = currentLeaderboard.group === group;

  // Phones show two pickers side by side, so name the season and let the page headline name the board
  const shortTriggerLabel =
    group === "select1"
      ? `Season ${defaultSeason}`
      : isCurrentGroup
        ? (splitLeaderboardName(currentLeaderboard.name).season ??
          currentLeaderboard.name.replace(/^Community /, ""))
        : "Older";

  // `keyPrefix` keeps values unique when the same leaderboard is rendered
  // twice (once under "Favorites", once under its season group), since cmdk
  // uses `value` to track the highlighted/selected item.
  const renderItem = (lb: Leaderboard, keyPrefix = "") => {
    const favorited = isLeaderboardFavorite(lb.id as LeaderboardId);

    return (
      <CommandItem
        key={`${keyPrefix}${lb.id}`}
        value={`${keyPrefix}${lb.name}`}
        onSelect={() => {
          onSelect(lb.id as LeaderboardId);
          setOpen(false);
        }}
        onPointerEnter={() => onHoverItem?.(lb.id as LeaderboardId)}
        className={cn(isMobile && "min-h-12 text-[15px]")}
      >
        <CheckIcon
          className={cn(
            "size-4",
            lb.id === currentLeaderboard.id ? "opacity-100" : "opacity-0",
          )}
        />

        <span className="flex-1">{lb.name}</span>

        <FavoriteStarButton
          favorited={favorited}
          onToggle={() => toggleLeaderboardFavorite(lb.id as LeaderboardId)}
          size={isMobile ? "size-5" : "size-3.5"}
          stopPropagation
          className={cn(isMobile && "-my-2 -mr-2 p-2")}
        />
      </CommandItem>
    );
  };

  const trigger = (
    <Button
      variant={onBand ? "band" : "outline"}
      role="combobox"
      aria-expanded={open}
      className={cn(
        "h-10 w-max min-w-0 select-none justify-between gap-2 max-sm:h-11 max-sm:w-full max-sm:px-3 max-sm:only:col-span-2",
        isCurrentGroup
          ? onBand
            ? "border-white bg-white text-brand-red hover:bg-white/90"
            : "border-foreground"
          : onBand
            ? "text-white/85"
            : "text-muted-foreground",
      )}
    >
      <span className="truncate max-sm:hidden">
        {isCurrentGroup ? currentLeaderboard.name : triggerLabel}
      </span>

      <span className="truncate sm:hidden">{shortTriggerLabel}</span>

      <ChevronsUpDownIcon className="size-3.5 shrink-0 opacity-50" />
    </Button>
  );

  const list = (
    <Command className={cn(isMobile && "min-h-0 flex-1 rounded-none")}>
      <CommandInput placeholder="Search leaderboards..." />

      <CommandList
        className={cn(isMobile && "max-h-none flex-1 overscroll-contain")}
      >
        <CommandEmpty>No leaderboard found.</CommandEmpty>

        {favoriteItems.length > 0 && (
          <>
            <CommandGroup heading="Favorites">
              {favoriteItems.map((lb) => renderItem(lb, "favorite-"))}
            </CommandGroup>

            <CommandSeparator />
          </>
        )}

        {seasonGroups.map(({ season, items: seasonItems }) => (
          <CommandGroup
            key={season}
            heading={seasonGroups.length > 1 ? season : undefined}
          >
            {seasonItems.map((lb) => renderItem(lb))}
          </CommandGroup>
        ))}
      </CommandList>
    </Command>
  );

  return (
    <ResponsivePopover
      open={open}
      onOpenChange={setOpen}
      title={triggerLabel}
      trigger={trigger}
      className="w-64 p-0"
    >
      {list}
    </ResponsivePopover>
  );
};
