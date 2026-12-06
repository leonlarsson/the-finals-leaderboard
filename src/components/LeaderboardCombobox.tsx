import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { FC, useEffect, useRef, useState } from "react";
import { FavoriteStarButton } from "@/components/FavoriteStarButton";
import { ResponsivePopover } from "@/components/ResponsivePopover";
import { shortLeaderboardName } from "@/components/SeasonAppearances";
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
  /** Which dropdown this is. Without it, one dropdown lists the leaderboards from both */
  group?: "select1" | "select2";
  currentLeaderboard: Leaderboard;
  onSelect: (id: LeaderboardId) => void;
  onHoverItem?: (id: LeaderboardId) => void;
  /** If set, only these leaderboards are listed (e.g. the ones a club has data for). */
  availableIds?: ReadonlySet<LeaderboardId>;
  /** Style the trigger for the red page band. */
  onBand?: boolean;
  /** Something next to the picker is selected instead, like "All seasons" in the share panel */
  inactive?: boolean;
}> = ({
  group,
  currentLeaderboard,
  onSelect,
  onHoverItem,
  availableIds,
  onBand,
  inactive,
}) => {
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const { isLeaderboardFavorite, toggleLeaderboardFavorite } =
    useLeaderboardFavorites();

  const items = Object.values(leaderboards).filter(
    (x) =>
      (!group || x.group === group) &&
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

  const triggerLabel = !group
    ? "Leaderboards"
    : group === "select1"
      ? `Season ${defaultSeason} Leaderboards`
      : "Older Leaderboards";

  const isCurrentGroup =
    !inactive && (!group || currentLeaderboard.group === group);

  // Phones and the hero below xl name just the season so both pickers fit a row; the headline names the board
  // A single combined picker has the row to itself, so it keeps the full name
  const shortTriggerLabel = !group
    ? isCurrentGroup
      ? currentLeaderboard.name
      : triggerLabel
    : group === "select1"
      ? `Season ${defaultSeason}`
      : isCurrentGroup
        ? (splitLeaderboardName(currentLeaderboard.name).season ??
          currentLeaderboard.name.replace(/^Community /, ""))
        : "Older";

  // Centre the current board in the list, since cmdk only scrolls on keyboard moves
  useEffect(() => {
    if (!open) return;

    const frame = requestAnimationFrame(() => {
      const list = listRef.current;
      const item = list?.querySelector("[cmdk-item][data-selected=true]");

      if (!list || !item) return;

      const listRect = list.getBoundingClientRect();
      const itemRect = item.getBoundingClientRect();

      list.scrollTop +=
        itemRect.top - listRect.top - (listRect.height - itemRect.height) / 2;
    });

    return () => cancelAnimationFrame(frame);
  }, [open]);

  // Headings only help when a season has several boards, e.g. not on a ranked-only list
  const showSeasonHeadings =
    seasonGroups.length > 1 && seasonGroups.some((x) => x.items.length > 1);

  // `keyPrefix` keeps values unique when the same leaderboard is rendered
  // twice (once under "Favorites", once under its season group), since cmdk
  // uses `value` to track the highlighted/selected item.
  const renderItem = (lb: Leaderboard, keyPrefix = "") => {
    const favorited = isLeaderboardFavorite(lb.id as LeaderboardId);

    // Under a season heading the season is implied, so name only the board
    const label =
      showSeasonHeadings && !keyPrefix ? shortLeaderboardName(lb) : lb.name;

    return (
      <CommandItem
        key={`${keyPrefix}${lb.id}`}
        value={`${keyPrefix}${lb.name}`}
        keywords={[label]}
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

        <span className="flex-1">{label}</span>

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
      aria-label={triggerLabel}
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
      <span
        className={cn("truncate", onBand ? "max-xl:hidden" : "max-sm:hidden")}
      >
        {isCurrentGroup ? currentLeaderboard.name : triggerLabel}
      </span>

      <span className={cn("truncate", onBand ? "xl:hidden" : "sm:hidden")}>
        {shortTriggerLabel}
      </span>

      <ChevronsUpDownIcon className="size-3.5 shrink-0 opacity-50" />
    </Button>
  );

  const list = (
    <Command
      className={cn(isMobile && "min-h-0 flex-1 rounded-none")}
      defaultValue={isCurrentGroup ? currentLeaderboard.name : undefined}
    >
      <CommandInput placeholder="Search leaderboards..." />

      <CommandList
        ref={listRef}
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

        {showSeasonHeadings ? (
          seasonGroups.map(({ season, items: seasonItems }) => (
            <CommandGroup key={season} heading={season}>
              {seasonItems.map((lb) => renderItem(lb))}
            </CommandGroup>
          ))
        ) : (
          <CommandGroup>
            {seasonGroups.flatMap(({ items: seasonItems }) =>
              seasonItems.map((lb) => renderItem(lb)),
            )}
          </CommandGroup>
        )}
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
