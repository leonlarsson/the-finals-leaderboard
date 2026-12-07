const base = "cursor-pointer text-[0.85em] font-semibold transition-colors";

const neutral = "bg-foreground/10 text-foreground/85 hover:bg-foreground/20";

// Official esports orgs get the show's yellow, like the stat pips in game
const official = "bg-pip text-ink hover:bg-pip/85";

export const clubBadgeClass = (isOfficial: boolean) =>
  `${base} ${isOfficial ? official : neutral}`;

/** The official name to show beside the tag, left out when it's just the tag (e.g. ENVY) */
export const officialNameToShow = (
  clubTag: string,
  officialClubName: string | null | undefined,
) =>
  officialClubName && officialClubName.toLowerCase() !== clubTag.toLowerCase()
    ? officialClubName
    : undefined;

export const clubLinkTitle = (officialClubName: string | null | undefined) =>
  officialClubName ? `${officialClubName}, view club page` : "View club page";
