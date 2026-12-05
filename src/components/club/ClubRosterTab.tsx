import { Link } from "@tanstack/react-router";
import { UsersRoundIcon } from "lucide-react";
import { useState } from "react";
import { PanelSection } from "@/components/panels/PanelParts";
import { Input } from "@/components/ui/input";
import { ClubApiClub } from "@/utils/clubApi";
import { splitPlayerName } from "@/utils/playerName";
import { ClubEmptyState } from "./ClubEmptyState";

type ClubRosterTabProps = {
  club: ClubApiClub;
};

/** Everyone in the club, A-Z. Ranks are on the Player ranks tab */
export const ClubRosterTab = ({ club }: ClubRosterTabProps) => {
  const [playersFilter, setPlayersFilter] = useState("");

  const filteredMembers = club.members
    .filter((member) =>
      member.name.toLowerCase().includes(playersFilter.trim().toLowerCase()),
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  if (club.members.length === 0) {
    return (
      <ClubEmptyState
        icon={UsersRoundIcon}
        title="No members"
        description="Nobody in this club has been in the top 10K of a leaderboard."
      />
    );
  }

  return (
    <PanelSection
      title={`${club.members.length.toLocaleString("en")} ${club.members.length === 1 ? "member" : "members"}`}
      description="Everyone who has been in the top 10K of a leaderboard while in this club, in any season."
      aside={
        <Input
          type="search"
          placeholder="Filter members..."
          className="sm:h-9 sm:w-60"
          value={playersFilter}
          onChange={(e) => setPlayersFilter(e.target.value)}
        />
      }
      bare
    >
      {filteredMembers.length === 0 ? (
        <p className="border bg-card p-5 text-sm text-muted-foreground">
          No members match &ldquo;{playersFilter}&rdquo;.
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {filteredMembers.map((member) => {
            const { name, tag } = splitPlayerName(member.name);

            return (
              <Link
                key={member.name}
                to="/players/$playerName"
                params={{ playerName: member.name }}
                title={member.name}
                className="flex min-w-0 max-w-full items-baseline border bg-card px-2.5 py-1.5 text-sm font-medium transition-colors hover:border-brand-red hover:text-brand-red max-sm:min-h-10 max-sm:items-center"
              >
                <span className="truncate">{name}</span>

                {tag !== undefined && (
                  <span className="shrink-0 text-xs font-normal text-muted-foreground">
                    #{tag}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </PanelSection>
  );
};
