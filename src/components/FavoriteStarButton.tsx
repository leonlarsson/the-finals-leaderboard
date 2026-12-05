import { StarIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export const FavoriteStarButton = ({
  favorited,
  onToggle,
  size = "size-4",
  favoritedTitle = "Remove from favorites",
  unfavoritedTitle = "Add to favorites",
  stopPropagation = false,
  className,
}: {
  favorited: boolean;
  onToggle: () => void;
  size?: string;
  favoritedTitle?: string;
  unfavoritedTitle?: string;
  // Set when nested inside another clickable row (e.g. a cmdk CommandItem)
  // so the row's own click/select handler doesn't also fire.
  stopPropagation?: boolean;
  className?: string;
}) => (
  <button
    onClick={(e) => {
      if (stopPropagation) e.stopPropagation();
      onToggle();
    }}
    className={cn(
      // The centered pseudo element gives touch screens a 44px target without moving the icon
      "relative shrink-0 transition-colors after:absolute after:left-1/2 after:top-1/2 after:size-11 after:-translate-x-1/2 after:-translate-y-1/2 mouse:after:hidden",
      favorited
        ? "text-yellow-400 hover:text-yellow-500"
        : "text-neutral-400 hover:text-yellow-400",
      className,
    )}
    title={favorited ? favoritedTitle : unfavoritedTitle}
  >
    <StarIcon className={cn(size, favorited && "fill-current")} />
  </button>
);
