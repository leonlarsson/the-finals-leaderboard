import { Link } from "@tanstack/react-router";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { FC, ReactElement, useMemo } from "react";
import { Cell, Pie, PieChart } from "recharts";
import { AppBarChart } from "@/components/AppBarChart";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { BaseUser } from "@/types";
import getPlatformName from "@/utils/getPlatformName";
import { LeaderboardId, leaderboards } from "@/utils/leaderboards";
import leagues from "@/utils/leagues";
import LeagueImage from "../LeagueImage";
import { leagueColor } from "../LeaguePips";
import Loading from "../Loading";
import { SponsorImage } from "../SponsorImage";
import {
  PanelSection,
  panelTableCellClass,
  panelTableHeadClass,
  type StatTile,
  StatTiles,
} from "./PanelParts";

const ChartContainerWrapper: FC<{
  data: { name: string; color: string }[];
  children: ReactElement;
}> = ({ data, children }) => (
  <ChartContainer
    config={Object.fromEntries(
      data.map((s) => [s.name, { label: s.name, color: s.color }]),
    )}
    // A fixed height, since Safari ignores max-height on an aspect-ratio box and the pie overflows
    className="aspect-auto h-[250px] w-full"
  >
    {children}
  </ChartContainer>
);

type LeagueThreshold = {
  league: string;
  lowestRank: number;
  minScore: number;
};

const allSponsors = {
  OSPUZE: {
    name: "OSPUZE",
    color: "#f8bc2c",
  },
  ENGIMO: {
    name: "ENGIMO",
    color: "#d31f3c",
  },
  "ALFA ACTA": {
    name: "ALFA ACTA",
    color: "#e01d45",
  },
  DISSUN: {
    name: "DISSUN",
    color: "#d21f3c",
  },
  VAIIYA: {
    name: "VAIIYA",
    color: "#cf2046",
  },
  "ISEUL-T": {
    name: "ISEUL-T",
    color: "#0094df",
  },
  HOLTOW: {
    name: "HOLTOW",
    color: "#f36b00",
  },
  CNS: {
    name: "CNS",
    color: "#ff56ff",
  },
  TRENTILA: {
    name: "TRENTILA",
    color: "#66d668",
  },
  VOLPE: {
    name: "VOLPE",
    color: "#d41d3f",
  },
};

const leaderboardToSponsors = {
  season12Sponsor: [
    allSponsors.OSPUZE,
    allSponsors["ALFA ACTA"],
    allSponsors["ISEUL-T"],
  ],
  season11Sponsor: [
    allSponsors.OSPUZE,
    allSponsors.ENGIMO,
    allSponsors["ALFA ACTA"],
    allSponsors.DISSUN,
    allSponsors.VAIIYA,
    allSponsors["ISEUL-T"],
    allSponsors.HOLTOW,
    allSponsors.TRENTILA,
    allSponsors.VOLPE,
  ],
  season10Sponsor: [
    allSponsors.OSPUZE,
    allSponsors.ENGIMO,
    allSponsors["ALFA ACTA"],
    allSponsors.DISSUN,
    allSponsors.VAIIYA,
    allSponsors["ISEUL-T"],
    allSponsors.HOLTOW,
    allSponsors.TRENTILA,
    allSponsors.VOLPE,
  ],
  season9Sponsor: [
    allSponsors.OSPUZE,
    allSponsors.ENGIMO,
    allSponsors["ALFA ACTA"],
    allSponsors.DISSUN,
    allSponsors.VAIIYA,
    allSponsors["ISEUL-T"],
    allSponsors.HOLTOW,
    allSponsors.TRENTILA,
    allSponsors.VOLPE,
  ],
  season8Sponsor: [allSponsors.HOLTOW, allSponsors.TRENTILA],
  season7Sponsor: [allSponsors.VAIIYA, allSponsors.CNS],
  season6Sponsor: [
    allSponsors.OSPUZE,
    allSponsors.ENGIMO,
    allSponsors["ALFA ACTA"],
  ],
  season5Sponsor: [
    allSponsors.DISSUN,
    allSponsors.VAIIYA,
    allSponsors["ISEUL-T"],
  ],
  season4Sponsor: [
    allSponsors["ISEUL-T"],
    allSponsors.HOLTOW,
    allSponsors.ENGIMO,
  ],
} satisfies Partial<Record<LeaderboardId, { name: string; color: string }[]>>;

type LeaderboardStatsPanelProps = {
  leaderboardVersion: LeaderboardId;
  platform: string;
  users: BaseUser[];
};

export const LeaderboardStatsPanel = ({
  leaderboardVersion,
  platform,
  users,
}: LeaderboardStatsPanelProps) => {
  const leaderboard = leaderboards[leaderboardVersion];
  const platformName = getPlatformName(platform);
  const isSponsored = leaderboard.id in leaderboardToSponsors;
  const leaderboardSponsors = isSponsored
    ? leaderboardToSponsors[
        leaderboard.id as keyof typeof leaderboardToSponsors
      ]
    : [];

  const sortedSponsorsByPlayerCount = useMemo(() => {
    return [...leaderboardSponsors].sort((a, b) => {
      const aCount = users.filter((user) => user.sponsor === a.name).length;
      const bCount = users.filter((user) => user.sponsor === b.name).length;

      return bCount - aCount;
    });
  }, [leaderboardSponsors, users]);

  const sortedSponsorsByTotalFans = useMemo(() => {
    return [...leaderboardSponsors].sort((a, b) => {
      const aTotal = users
        .filter((user) => user.sponsor === a.name)
        .reduce((sum, u) => sum + u.fans!, 0);
      const bTotal = users
        .filter((user) => user.sponsor === b.name)
        .reduce((sum, u) => sum + u.fans!, 0);

      return bTotal - aTotal;
    });
  }, [leaderboardSponsors, users]);

  const leagueThresholds = useMemo<LeagueThreshold[]>(() => {
    if (!(leaderboardVersion in leagues) || users.length === 0) return [];

    const leagueList =
      leagues[leaderboardVersion as keyof typeof leagues] ?? [];

    return leagueList
      .map((league) => {
        const playersInLeague = users.filter((u) => u.league === league);

        if (playersInLeague.length === 0) return null;

        // The lowest-ranked player in a league marks what it takes to get in
        const lastPlayer = playersInLeague.reduce((a, b) =>
          b.rank > a.rank ? b : a,
        );

        return {
          league,
          lowestRank: lastPlayer.rank,
          minScore: lastPlayer.fame ?? lastPlayer.rankScore ?? 0,
        };
      })
      .filter((t): t is LeagueThreshold => t !== null);
  }, [leaderboardVersion, users]);

  const { gainers, decliners } = useMemo(() => {
    const movers = users.filter((u) => u.change !== 0);
    const gainers = [...movers]
      .sort((a, b) => b.change - a.change)
      .slice(0, 20);
    const decliners = [...movers]
      .sort((a, b) => a.change - b.change)
      .slice(0, 20);

    return { gainers, decliners };
  }, [users]);

  const scoreLabel =
    users.length > 0 && "rankScore" in users[0] ? "Rank Score" : "Fame";

  const scopeLabel = `top ${users.length.toLocaleString("en")} ${leaderboard.name}${leaderboard.features.includes("platformSelection") ? ` ${platformName}` : ""} players`;

  const average = (pick: (user: BaseUser) => number) =>
    users.reduce((sum, user) => sum + pick(user), 0) / users.length;

  if (users.length === 0) return <Loading />;

  if (isSponsored) {
    const sponsorRows = sortedSponsorsByPlayerCount.map((sponsor) => {
      const signed = users.filter((user) => user.sponsor === sponsor.name);
      const totalFans = signed.reduce((sum, u) => sum + (u.fans ?? 0), 0);

      return {
        ...sponsor,
        players: signed.length,
        totalFans,
        avgFans: signed.length ? totalFans / signed.length : 0,
      };
    });

    const mostFans = [...sponsorRows].sort((a, b) => b.avgFans - a.avgFans)[0];

    return (
      <div className="flex flex-col gap-10">
        <StatTiles
          tiles={[
            {
              label: "Players",
              value: users.length.toLocaleString("en"),
              sub: `Ranked in ${leaderboard.name}`,
            },
            {
              label: "Average fans",
              value: average((u) => u.fans ?? 0).toLocaleString("en", {
                maximumFractionDigits: 0,
              }),
              sub: "Across all sponsors",
            },
            {
              label: "Biggest sponsor",
              value: sponsorRows[0]?.name ?? "–",
              sub: sponsorRows[0]
                ? `${sponsorRows[0].players.toLocaleString("en")} players signed`
                : undefined,
            },
            {
              label: "Most fans per player",
              value: mostFans?.name ?? "–",
              sub: mostFans
                ? `${mostFans.avgFans.toLocaleString("en", { maximumFractionDigits: 0 })} fans on average`
                : undefined,
            },
          ]}
        />

        <PanelSection
          title="Sponsors"
          description={`How the ${scopeLabel} split between sponsors.`}
          bare
        >
          <div className="overflow-x-auto border bg-card">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr>
                  <th className={panelTableHeadClass}>Sponsor</th>

                  <th className={cn(panelTableHeadClass, "text-right")}>
                    Players
                  </th>

                  <th className={cn(panelTableHeadClass, "text-right")}>
                    Share
                  </th>

                  <th className={cn(panelTableHeadClass, "text-right")}>
                    Total fans
                  </th>

                  <th className={cn(panelTableHeadClass, "text-right")}>
                    Avg fans
                  </th>
                </tr>
              </thead>

              <tbody className="[&_tr:last-child_td]:border-b-0">
                {sponsorRows.map((row) => (
                  <tr key={row.name}>
                    <td className={panelTableCellClass}>
                      <span className="flex items-center gap-2.5">
                        <span
                          className="h-5 w-1 shrink-0"
                          style={{ backgroundColor: row.color }}
                        />

                        <SponsorImage sponsor={row.name} useIcon size={22} />

                        <span className="font-bold">{row.name}</span>
                      </span>
                    </td>

                    <td className={cn(panelTableCellClass, "text-right")}>
                      {row.players.toLocaleString("en")}
                    </td>

                    <td
                      className={cn(
                        panelTableCellClass,
                        "text-right text-muted-foreground",
                      )}
                    >
                      {(row.players / users.length).toLocaleString("en", {
                        style: "percent",
                        maximumFractionDigits: 1,
                      })}
                    </td>

                    <td className={cn(panelTableCellClass, "text-right")}>
                      {row.totalFans.toLocaleString("en")}
                    </td>

                    <td className={cn(panelTableCellClass, "text-right")}>
                      {row.avgFans.toLocaleString("en", {
                        maximumFractionDigits: 0,
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </PanelSection>

        <div className="grid gap-10 md:grid-cols-2 md:gap-4">
          <SponsorPie
            title="Players by sponsor"
            unit="players"
            data={sponsorRows.map((row) => ({
              name: row.name,
              color: row.color,
              value: row.players,
            }))}
          />

          <SponsorPie
            title="Fans by sponsor"
            unit="total fans"
            data={sortedSponsorsByTotalFans.map((sponsor) => ({
              name: sponsor.name,
              color: sponsor.color,
              value:
                sponsorRows.find((row) => row.name === sponsor.name)
                  ?.totalFans ?? 0,
            }))}
          />
        </div>
      </div>
    );
  }

  const topThreshold = leagueThresholds.at(-1);
  const showThresholds =
    leagueThresholds.length > 0 && leaderboardVersion !== "season2";

  const tiles: StatTile[] = [
    {
      label: "Players",
      value: users.length.toLocaleString("en"),
      sub: `Ranked in ${leaderboard.name}`,
    },
  ];

  if (leaderboardVersion !== "season2") {
    tiles.push({
      label: `Average ${scoreLabel.toLowerCase()}`,
      value: average((u) => u.fame ?? u.rankScore ?? 0).toLocaleString("en", {
        maximumFractionDigits: 0,
      }),
      sub: "Across every ranked player",
    });
  }

  if ("cashouts" in users[0]) {
    tiles.push({
      label: "Average cashouts",
      value: average((u) => u.cashouts ?? 0).toLocaleString("en", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }),
      sub: "Across every ranked player",
    });
  }

  if (leaderboardVersion === leaderboards.closedBeta1.id) {
    tiles.push(
      {
        label: "Average XP",
        value: average((u) => u.xp ?? 0).toLocaleString("en", {
          maximumFractionDigits: 0,
        }),
        sub: "Across every ranked player",
      },
      {
        label: "Average level",
        value: average((u) => u.level ?? 0).toLocaleString("en", {
          maximumFractionDigits: 0,
        }),
        sub: "Across every ranked player",
      },
    );
  }

  if (showThresholds && topThreshold) {
    tiles.push({
      label: `${topThreshold.league} cutoff`,
      value: topThreshold.minScore.toLocaleString("en"),
      sub: `Minimum ${scoreLabel.toLowerCase()} for the top league`,
    });
  }

  return (
    <div className="flex flex-col gap-10">
      <StatTiles tiles={tiles} />

      <PanelSection
        title="League distribution"
        description={`Where the ${scopeLabel} sit.`}
      >
        <AppBarChart
          data={(() => {
            const counts = leagues[leaderboardVersion].map((league) => ({
              Players: users.filter((user) => league === user.league).length,
              name: league,
            }));

            // Skip the empty low leagues so the populated ones get the width
            const first = counts.findIndex((c) => c.Players > 0);

            return first > 0 ? counts.slice(first) : counts;
          })()}
          dataKey="Players"
          barColor={(entry) => leagueColor(String(entry.name))}
          yAxisFormatter={(v) => v.toLocaleString("en")}
          tooltip={({ label, payload }) => {
            const amount = payload?.[0]?.value as number | undefined;

            return (
              <div className="flex flex-col gap-1 border bg-popover p-2 text-sm shadow-lg">
                <div className="flex items-center gap-1.5">
                  {leagues[leaderboardVersion].includes(label as string) && (
                    <LeagueImage league={label as string} size={28} />
                  )}

                  <span className="font-bold">{label}</span>
                </div>

                {typeof amount === "number" && (
                  <span>
                    {amount.toLocaleString("en")} players (
                    {(amount / users.length).toLocaleString("en", {
                      style: "percent",
                      maximumFractionDigits: 1,
                    })}
                    )
                  </span>
                )}
              </div>
            );
          }}
        />
      </PanelSection>

      {showThresholds && (
        <PanelSection
          title="League thresholds"
          description={`The rank and minimum ${scoreLabel.toLowerCase()} needed to reach each league in the ${scopeLabel}.`}
          bare
        >
          <div className="overflow-x-auto border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className={panelTableHeadClass}>League</th>

                  <th
                    className={cn(
                      panelTableHeadClass,
                      "whitespace-nowrap text-right",
                    )}
                  >
                    <span className="max-sm:hidden">Rank cutoff</span>

                    <span className="sm:hidden">Rank</span>
                  </th>

                  <th
                    className={cn(
                      panelTableHeadClass,
                      "whitespace-nowrap text-right",
                    )}
                  >
                    <span className="max-sm:hidden">
                      Min {scoreLabel.toLowerCase()}
                    </span>

                    <span className="sm:hidden">Min score</span>
                  </th>
                </tr>
              </thead>

              <tbody className="[&_tr:last-child_td]:border-b-0">
                {[...leagueThresholds]
                  .reverse()
                  .map(({ league, lowestRank, minScore }) => (
                    <tr key={league}>
                      <td className={cn(panelTableCellClass, "py-2")}>
                        <span className="flex items-center gap-2.5">
                          <span
                            className="h-6 w-1 shrink-0 max-sm:hidden"
                            style={{ backgroundColor: leagueColor(league) }}
                          />

                          <LeagueImage league={league} size={26} />

                          <span className="whitespace-nowrap font-bold">
                            {league}
                          </span>
                        </span>
                      </td>

                      <td className={cn(panelTableCellClass, "text-right")}>
                        #{lowestRank.toLocaleString("en")}
                      </td>

                      <td
                        className={cn(
                          panelTableCellClass,
                          "text-right font-bold",
                        )}
                      >
                        {minScore.toLocaleString("en")}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </PanelSection>
      )}

      {leaderboard.features.includes("statsPanelMovers") && (
        <PanelSection
          title="Top movers"
          description="The biggest rank changes in the last 24 hours."
          bare
        >
          {gainers.length === 0 && decliners.length === 0 ? (
            <p className="border bg-card p-5 text-sm text-muted-foreground">
              No rank changes recorded yet for this leaderboard.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              <MoversList title="Climbing" movers={gainers} type="gainer" />

              <MoversList title="Falling" movers={decliners} type="decliner" />
            </div>
          )}
        </PanelSection>
      )}
    </div>
  );
};

const SponsorPie = ({
  title,
  unit,
  data,
}: {
  title: string;
  unit: string;
  data: { name: string; color: string; value: number }[];
}) => {
  const total = data.reduce((sum, entry) => sum + entry.value, 0);

  return (
    <PanelSection title={title}>
      <ChartContainerWrapper data={data}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            outerRadius="95%"
            isAnimationActive
            animationDuration={500}
            stroke="hsl(var(--card))"
            strokeWidth={2}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>

          <ChartTooltip
            content={({ payload }) => {
              const item = payload?.[0];

              if (!item) return null;

              return (
                <div className="flex flex-col gap-1 border bg-popover p-2 text-left text-sm shadow-lg">
                  <div className="inline-flex items-center gap-2">
                    <SponsorImage
                      sponsor={item.name as string}
                      useIcon
                      size={20}
                    />

                    <span className="font-bold">{item.name}</span>
                  </div>

                  <span>
                    {(item.value as number).toLocaleString("en")} {unit}
                  </span>
                </div>
              );
            }}
          />
        </PieChart>
      </ChartContainerWrapper>

      {/* A legend instead of outside labels, which get cut off on narrow screens */}
      <ul className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2">
        {data.map((entry) => (
          <li key={entry.name} className="flex items-center gap-2 text-sm">
            <span
              className="size-2.5 shrink-0"
              style={{ backgroundColor: entry.color }}
            />

            <span className="font-bold uppercase">{entry.name}</span>

            <span className="tabular-nums text-muted-foreground">
              {total > 0 ? Math.round((entry.value / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </PanelSection>
  );
};

const MoversList = ({
  title,
  movers,
  type,
}: {
  title: string;
  movers: BaseUser[];
  type: "gainer" | "decliner";
}) => (
  <div className="min-w-0 border bg-card">
    <div className="flex items-center gap-2 border-b px-3 py-3 sm:px-4">
      {type === "gainer" ? (
        <ChevronUpIcon className="size-4 text-up" strokeWidth={3} />
      ) : (
        <ChevronDownIcon className="size-4 text-brand-red" strokeWidth={3} />
      )}

      <span className="tf-title text-base">{title}</span>
    </div>

    <ol>
      {movers.map((user) => {
        const [name, tag] = user.name.split("#");

        return (
          <li
            key={user.name}
            className="flex items-center gap-3 border-b px-3 py-2 text-sm last:border-b-0 sm:px-4"
          >
            <span className="w-14 shrink-0 tabular-nums text-muted-foreground">
              #{user.rank.toLocaleString("en")}
            </span>

            <Link
              to="/players/$playerName"
              params={{ playerName: user.name }}
              title={user.name}
              className="flex min-w-0 flex-1 items-baseline gap-0.5 transition-colors hover:text-brand-red"
            >
              {/* The tag gives way before the name on narrow screens */}
              <span className="max-w-full shrink-0 truncate font-bold">
                {name}
              </span>

              {tag && (
                <span className="min-w-0 truncate text-xs text-muted-foreground">
                  #{tag}
                </span>
              )}
            </Link>

            <span
              className={cn(
                "inline-flex shrink-0 items-center font-bold tabular-nums",
                type === "gainer" ? "text-up" : "text-brand-red",
              )}
            >
              {type === "gainer" ? (
                <ChevronUpIcon className="size-3.5" strokeWidth={3} />
              ) : (
                <ChevronDownIcon className="size-3.5" strokeWidth={3} />
              )}

              {Math.abs(user.change).toLocaleString("en")}
            </span>
          </li>
        );
      })}
    </ol>
  </div>
);
