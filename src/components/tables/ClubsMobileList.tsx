import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Club, panels } from "@/types";
import { clubBadgeClass, officialNameToShow } from "@/utils/clubBadge";

/** Compact club standings for phones: rank, tag, member count and the combined stat in one row. */
export const ClubsMobileList = ({
  clubs,
  isLoading,
  skeletonRows,
  valueLabel,
  emptyState,
}: {
  clubs: Club[];
  isLoading: boolean;
  skeletonRows: number;
  valueLabel: string;
  emptyState: ReactNode;
}) => {
  const navigate = useNavigate({ from: "/" });

  const formatValue = (value: number) =>
    valueLabel === "Cashouts"
      ? value.toLocaleString("en", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        })
      : value.toLocaleString("en");

  if (isLoading) {
    return (
      <ol className="border-t">
        {Array.from({ length: skeletonRows }).map((_, i) => (
          <li
            key={i}
            className="flex h-[60px] animate-pulse items-center gap-3 border-b px-1"
          >
            <div className="w-12 shrink-0">
              <div className="h-6 w-8 bg-muted" />
            </div>

            <div className="flex flex-1 flex-col gap-2">
              <div className="h-4 w-16 bg-muted" />

              <div className="h-3 w-24 bg-muted" />
            </div>

            <div className="h-5 w-20 bg-muted" />
          </li>
        ))}
      </ol>
    );
  }

  if (clubs.length === 0) {
    return (
      <div className="border-y py-8 text-center text-sm">{emptyState}</div>
    );
  }

  return (
    <ol className="border-t">
      {clubs.map((club) => (
        <li
          key={club.clubTag}
          className="relative flex min-h-[60px] items-center gap-3 border-b px-1 py-2 transition-colors hover:bg-foreground/[0.035] has-[a:active]:bg-foreground/5"
        >
          <span
            className={cn(
              "w-12 shrink-0 text-[22px] font-[850] italic leading-none tracking-[-0.04em]",
              club.rank <= 3 && "text-brand-red",
              club.rank >= 1000 && "text-lg",
              club.rank >= 10_000 && "text-sm",
            )}
          >
            {club.rank.toLocaleString("en")}
          </span>

          <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
            {/* Stretched over the row so the whole row opens the club */}
            <span className="flex min-w-0 max-w-full items-center gap-1.5">
              <Link
                to="/clubs/$clubTag"
                params={{ clubTag: club.clubTag }}
                className={cn(
                  clubBadgeClass(!!club.officialClubName),
                  "shrink-0 px-1.5 py-0.5 text-sm leading-none after:absolute after:inset-0 after:content-['']",
                )}
              >
                {club.clubTag}
              </Link>

              {officialNameToShow(club.clubTag, club.officialClubName) && (
                <span className="truncate text-xs font-medium text-foreground/80">
                  {officialNameToShow(club.clubTag, club.officialClubName)}
                </span>
              )}
            </span>

            <button
              className="relative z-10 -my-1 py-1 text-xs text-muted-foreground underline decoration-foreground/25 underline-offset-2"
              onClick={() =>
                navigate({
                  search: (prev) => ({
                    ...prev,
                    panel: panels.LEADERBOARD,
                    name: `clubTag:${club.clubTag}`,
                  }),
                })
              }
            >
              {club.members.toLocaleString("en")}{" "}
              {club.members === 1 ? "member" : "members"}
            </button>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1 text-right">
            <span className="text-[15px] font-bold leading-none tabular-nums">
              {formatValue(club.totalValue)}
            </span>

            <span className="text-[10px] font-semibold uppercase leading-none text-muted-foreground">
              {valueLabel}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
};
