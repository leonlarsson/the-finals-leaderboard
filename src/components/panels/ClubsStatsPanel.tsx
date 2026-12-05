import { ColumnDef } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { AppBarChart } from "@/components/AppBarChart";
import { BaseUser } from "@/types";
import getPlatformName from "@/utils/getPlatformName";
import { LeaderboardId, leaderboards } from "@/utils/leaderboards";
import Loading from "../Loading";
import { ClubsDataTable } from "../tables/ClubsDataTable";
import { clubsDataTableColumns } from "../tables/ClubsDataTableColumns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { PanelSection, StatTiles } from "./PanelParts";

const TOP_X_OPTIONS = [10, 20, 30, 50, 100, 200, 500, "all"] as const;
type TopXOption = (typeof TOP_X_OPTIONS)[number];
const DEFAULT_TOP_X: TopXOption = 30;

const getLeaderboardMetadata = (leaderboardVersion: LeaderboardId) => {
  const tableColumns = (leaderboards[leaderboardVersion]?.tableColumns ??
    []) as string[];

  if (tableColumns.includes("fame")) return { barChartLabel: "Rank Score" };
  if (tableColumns.includes("fans")) return { barChartLabel: "Fans" };
  if (tableColumns.includes("cashouts")) return { barChartLabel: "Cashouts" };
  if (tableColumns.includes("points")) return { barChartLabel: "Points" };

  return { barChartLabel: "Unknown" };
};

type ClubsStatsPanelProps = {
  leaderboardVersion: LeaderboardId;
  platform: string;
  users: BaseUser[];
  isLoading: boolean;
  isRefetching: boolean;
};

export const ClubsStatsPanel = ({
  leaderboardVersion,
  platform,
  users,
  isLoading,
  isRefetching,
}: ClubsStatsPanelProps) => {
  const [topXToDisplay, setTopXToDisplay] = useState<TopXOption>(DEFAULT_TOP_X);
  const leaderboard = leaderboards[leaderboardVersion];
  const platformName = getPlatformName(platform);

  const leaderboardMetadata = getLeaderboardMetadata(leaderboardVersion);

  const amountOfUniqueClubTags = new Set(
    users.filter((user) => user.clubTag).map((user) => user.clubTag),
  ).size;

  const amountOfPlayersWithoutClub = users.filter(
    (user) => !user.clubTag,
  ).length;

  const topClubsByMetric = useMemo(() => {
    return Object.entries(
      users.reduce(
        (acc, user) => {
          if (!user.clubTag) return acc;

          if (!acc[user.clubTag]) acc[user.clubTag] = 0;
          acc[user.clubTag] +=
            user.rankScore ?? user.points ?? user.fans ?? user.cashouts ?? 0;

          return acc;
        },
        {} as { [clubTag: string]: number },
      ),
    ).sort((a, b) => b[1] - a[1]);
  }, [users]);

  const tableData = useMemo(() => {
    const memberCounts: { [key: string]: number } = {};
    const officialNames: { [key: string]: string } = {};

    for (const user of users) {
      if (user.clubTag) {
        memberCounts[user.clubTag] = (memberCounts[user.clubTag] || 0) + 1;

        if (!officialNames[user.clubTag] && user.officialClubName) {
          officialNames[user.clubTag] = user.officialClubName;
        }
      }
    }

    return topClubsByMetric.map(([clubTag, int], index) => ({
      rank: index + 1,
      clubTag,
      officialClubName: officialNames[clubTag],
      members: memberCounts[clubTag] || 0,
      totalValue: int ?? 0,
    }));
  }, [topClubsByMetric, users]);

  const averageClubMetrics = topClubsByMetric.reduce(
    (acc, [, amount]) => acc + amount / topClubsByMetric.length,
    0,
  );

  const scopeLabel = `top ${users.length.toLocaleString("en")} ${leaderboard.name}${leaderboard.features.includes("platformSelection") ? ` ${platformName}` : ""} players`;

  return (
    <div className="flex flex-col gap-10">
      <ClubsDataTable
        queryState={{ isLoading, isRefetching }}
        columns={
          clubsDataTableColumns(leaderboardVersion) as ColumnDef<unknown>[]
        }
        data={tableData}
        valueLabel={leaderboardMetadata.barChartLabel}
      />

      {users.length === 0 ? (
        <Loading />
      ) : (
        <>
          <StatTiles
            tiles={[
              {
                label: "Clubs represented",
                value: amountOfUniqueClubTags.toLocaleString("en"),
                sub: `In the ${scopeLabel}`,
              },
              {
                label: "Players without a club",
                value: amountOfPlayersWithoutClub.toLocaleString("en"),
                sub: `${(amountOfPlayersWithoutClub / users.length).toLocaleString("en", { style: "percent", maximumFractionDigits: 1 })} of the field`,
              },
              {
                label: `Average club ${leaderboardMetadata.barChartLabel.toLowerCase()}`,
                value: averageClubMetrics.toLocaleString("en", {
                  maximumFractionDigits: 0,
                }),
                sub: "Combined across members",
              },
            ]}
          />

          <PanelSection
            title={`Top clubs by ${leaderboardMetadata.barChartLabel}`}
            description={`Combined ${leaderboardMetadata.barChartLabel.toLowerCase()} of each club's members in the ${scopeLabel}.`}
            aside={
              <Select
                value={String(topXToDisplay)}
                onValueChange={(v) =>
                  setTopXToDisplay(
                    v === "all" ? "all" : (Number(v) as TopXOption),
                  )
                }
              >
                <SelectTrigger className="h-9 w-fit gap-2">
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>
                  {TOP_X_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={String(opt)}>
                      {opt === "all" ? "All clubs" : `Top ${opt}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          >
            <AppBarChart
              orientation="columns"
              data={topClubsByMetric
                .slice(0, topXToDisplay === "all" ? undefined : topXToDisplay)
                .map(([clubTag, int]) => ({
                  name: clubTag,
                  [leaderboardMetadata.barChartLabel]: int,
                }))}
              dataKey={leaderboardMetadata.barChartLabel}
              yAxisFormatter={(v) => v.toLocaleString("en")}
              yAxisWidth={100}
              tooltip={({ label, payload }) => {
                const clubTag = label as string;
                const clubPosition =
                  topClubsByMetric.findIndex(([tag]) => tag === clubTag) + 1;
                const amount = payload?.[0]?.value as number | undefined;
                const playersInClub = users.filter(
                  (user) => user.clubTag === clubTag,
                ).length;

                return (
                  <div className="flex flex-col gap-1 border bg-popover p-2 text-sm shadow-lg">
                    <span className="font-bold">
                      #{clubPosition.toLocaleString("en")} {clubTag}
                    </span>

                    <span className="text-muted-foreground">
                      {playersInClub.toLocaleString("en")}{" "}
                      {playersInClub === 1 ? "player" : "players"} in club
                    </span>

                    {typeof amount === "number" && (
                      <span>
                        {amount.toLocaleString("en")}{" "}
                        {leaderboardMetadata.barChartLabel.toLowerCase()}
                      </span>
                    )}
                  </div>
                );
              }}
            />
          </PanelSection>
        </>
      )}
    </div>
  );
};
