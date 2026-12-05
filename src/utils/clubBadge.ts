const base = "cursor-pointer text-[0.85em] font-semibold transition-colors";

const neutral = "bg-foreground/10 text-foreground/85 hover:bg-foreground/20";

// Official esports orgs get the show's yellow, like the stat pips in game
const official = "bg-pip text-ink hover:bg-pip/85";

export const clubBadgeClass = (isOfficial: boolean) =>
  `${base} ${isOfficial ? official : neutral}`;
