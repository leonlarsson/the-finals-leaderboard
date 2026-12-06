import type { JSXNode } from "satori/jsx";
import type { TClubCard, TPlayerCard } from "./data";

const red = "#d31f3c";
const ink = "#0c0a0e";
const pip = "#f5b400";

// The band's logo pattern from src/index.css, scaled up for a 1200px card
const logoPattern = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 36 30'%3E%3Cdefs%3E%3Cpath id='l' d='M18.523 19.319H24L14.965 6.295c-.626-.904-1.51-1.614-2.847-1.614-1.38 0-2.264.775-2.889 1.614L0 19.319h5.261l3.372-4.759 3.256 4.759h5.478l-5.934-8.712.599-.846 6.491 9.558Z'/%3E%3C/defs%3E%3Cg fill-opacity='.2'%3E%3Cuse href='%23l' transform='translate(1 -1.5) scale(.6667)'/%3E%3Cuse href='%23l' transform='translate(19 13.5) scale(.6667)'/%3E%3C/g%3E%3C/svg%3E")`;

/** Width of the content area: 1200 minus the 56px side padding */
const contentWidth = 1088;

// Advance widths of Saira Black in em, read from the font, so text can be sized to fit before satori lays it out
const glyphWidths: Record<string, number> = {
  "0": 0.658,
  "1": 0.406,
  "2": 0.614,
  "3": 0.611,
  "4": 0.656,
  "5": 0.629,
  "6": 0.665,
  "7": 0.578,
  "8": 0.678,
  "9": 0.665,
  A: 0.697,
  B: 0.66,
  C: 0.567,
  D: 0.67,
  E: 0.603,
  F: 0.569,
  G: 0.662,
  H: 0.697,
  I: 0.336,
  J: 0.438,
  K: 0.696,
  L: 0.533,
  M: 0.903,
  N: 0.705,
  O: 0.695,
  P: 0.636,
  Q: 0.695,
  R: 0.665,
  S: 0.609,
  T: 0.597,
  U: 0.675,
  V: 0.663,
  W: 0.985,
  X: 0.702,
  Y: 0.662,
  Z: 0.62,
  "#": 0.685,
  "[": 0.409,
  "]": 0.409,
  $: 0.539,
  ",": 0.347,
  ".": 0.347,
  "-": 0.381,
  _: 0.406,
  " ": 0.264,
};

/** Uppercase text width in em, with the given letter spacing */
const textEms = (text: string, tracking = 0) =>
  [...text.toUpperCase()].reduce(
    (sum, char) => sum + (glyphWidths[char] ?? 0.7) + tracking,
    0,
  );

const headlineSize = (headline: string, suffix = "") => {
  const ems = textEms(headline, -0.04) + textEms(suffix) * 0.36;

  return Math.floor(Math.min(132, (contentWidth - 16) / Math.max(ems, 1)));
};

const Wordmark = () => (
  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
    <span style={{ fontSize: 30, fontWeight: 900, textTransform: "uppercase" }}>
      The Finals
    </span>

    <div
      style={{
        display: "flex",
        background: ink,
        padding: "4px 12px 3px",
        transform: "skewX(-14deg)",
      }}
    >
      <span
        style={{ fontSize: 22, fontWeight: 800, textTransform: "uppercase" }}
      >
        Leaderboard
      </span>
    </div>
  </div>
);

const Tag = ({ tag, official }: { tag: string; official: boolean }) => (
  <div
    style={{
      display: "flex",
      flexShrink: 0,
      background: official ? pip : "rgba(12, 10, 14, 0.35)",
      color: official ? ink : "#fff",
      padding: "4px 12px",
      fontSize: 28,
      fontWeight: 800,
    }}
  >
    {`[${tag}]`}
  </div>
);

// Long official club and platform names get cut with an ellipsis instead of wrapping or overlapping
const ellipsis = {
  flexShrink: 1,
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
} as const;

const Band = ({
  board,
  headline,
  suffix,
  children,
}: {
  board?: string;
  headline: string;
  suffix?: string;
  children?: JSXNode;
}) => {
  const size = headlineSize(headline, suffix);

  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        flexDirection: "column",
        justifyContent: "space-between",
        height: 380,
        padding: "40px 56px 44px",
        background: red,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: 1200,
          height: 380,
          backgroundImage: logoPattern,
          backgroundSize: "54px 45px",
          backgroundRepeat: "repeat",
          maskImage: "linear-gradient(100deg, transparent 30%, black 95%)",
        }}
      />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Wordmark />

        {board && (
          <span
            style={{
              fontSize: 26,
              fontWeight: 800,
              textTransform: "uppercase",
              color: "rgba(255, 255, 255, 0.85)",
            }}
          >
            {board}
          </span>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ display: "flex", alignItems: "flex-end" }}>
          <span
            style={{
              fontSize: size,
              fontWeight: 900,
              lineHeight: 0.86,
              letterSpacing: "-0.04em",
              textTransform: "uppercase",
              whiteSpace: "nowrap",
            }}
          >
            {headline}
          </span>

          {suffix && (
            <span
              style={{
                fontSize: Math.round(size * 0.36),
                fontWeight: 800,
                marginLeft: 8,
                color: "rgba(255, 255, 255, 0.75)",
              }}
            >
              {suffix}
            </span>
          )}
        </div>

        {children}
      </div>
    </div>
  );
};

type TStat = {
  label: string;
  value: string;
  rank?: number;
  badge?: string;
};

const statGap = 72;
const labelSize = 28;
const hashSize = (size: number) => Math.round(size * 0.52);

const statWidth = (stat: TStat, size: number) => {
  const prefix =
    (stat.rank !== undefined ? textEms("#") * hashSize(size) + 4 : 0) +
    (stat.badge ? size + 18 : 0);

  return Math.max(
    textEms(stat.label) * labelSize,
    prefix + textEms(stat.value, -0.04) * size,
  );
};

/** The biggest number size that fits every stat on one row */
const statSize = (stats: TStat[]) => {
  let size = 84;

  while (size > 40) {
    const total = stats.reduce((sum, stat) => sum + statWidth(stat, size), 0);
    if (total + statGap * (stats.length - 1) <= contentWidth) break;

    size -= 4;
  }

  return size;
};

const Stat = ({ stat, size }: { stat: TStat; size: number }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
    <span
      style={{
        fontSize: labelSize,
        fontWeight: 800,
        textTransform: "uppercase",
        color: "rgba(255, 255, 255, 0.55)",
      }}
    >
      {stat.label}
    </span>

    <div style={{ display: "flex", alignItems: "center", gap: 18, height: 84 }}>
      {stat.badge && <img src={stat.badge} width={size} height={size} alt="" />}

      <div style={{ display: "flex", alignItems: "flex-end" }}>
        {stat.rank !== undefined && (
          <span
            style={{
              fontSize: hashSize(size),
              fontWeight: 900,
              fontStyle: "italic",
              marginRight: 4,
              marginBottom: size * 0.07,
              color: "rgba(255, 255, 255, 0.55)",
            }}
          >
            #
          </span>
        )}

        <span
          style={{
            fontSize: size,
            fontWeight: 900,
            fontStyle: "italic",
            lineHeight: 0.9,
            letterSpacing: "-0.04em",
            textTransform: "uppercase",
            color: stat.rank !== undefined && stat.rank <= 3 ? red : undefined,
          }}
        >
          {stat.value}
        </span>
      </div>
    </div>
  </div>
);

const Stats = ({ stats }: { stats: TStat[] }) => {
  const size = statSize(stats);

  return (
    <div
      style={{
        display: "flex",
        flex: 1,
        position: "relative",
        alignItems: "flex-start",
        gap: statGap,
        padding: "36px 56px 0",
      }}
    >
      {stats.map((stat) => (
        <Stat stat={stat} size={size} />
      ))}

      <span
        style={{
          position: "absolute",
          right: 56,
          bottom: 28,
          fontSize: 20,
          fontWeight: 600,
          color: "rgba(255, 255, 255, 0.45)",
        }}
      >
        the-finals-leaderboard.com
      </span>
    </div>
  );
};

const Frame = ({ children }: { children: JSXNode }) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      width: 1200,
      height: 630,
      background: ink,
      color: "#fff",
      fontFamily: "Saira",
    }}
  >
    {children}
  </div>
);

const rankStat = (label: string, rank: number): TStat => ({
  label,
  value: rank.toLocaleString("en"),
  rank,
});

/** "Best rank · S9" on all-seasons cards, so it's clear which season the rank is from */
const bestLabel = (label: string, season?: string) =>
  season ? `${label} · ${season.replace(/^Season /, "S")}` : label;

const seasonsStat = (seasons: number): TStat => ({
  label: "Seasons",
  value: String(seasons),
});

export const PlayerCardImage = ({
  card,
  leagueImage,
}: {
  card: TPlayerCard;
  leagueImage?: string;
}) => {
  const show = (field: TPlayerCard["fields"][number]) =>
    card.fields.includes(field);
  const club = show("club") && card.clubTag;
  const platforms = show("platforms") && card.platforms.length > 0;

  const isAllSeasons = card.seasons !== undefined;
  const stats: TStat[] = [];

  if (show("rank") && card.rank !== undefined) {
    stats.push(
      rankStat(
        isAllSeasons ? bestLabel("Best rank", card.bestSeason) : "Rank",
        card.rank,
      ),
    );
  }

  if (show("league") && card.league) {
    stats.push({
      label: isAllSeasons ? "Peak league" : "League",
      value: card.league,
      badge: leagueImage,
    });
  }

  if (show("score") && card.value) {
    stats.push({ label: card.value.label, value: card.value.amount });
  }

  if (show("seasons") && card.seasons !== undefined) {
    stats.push(seasonsStat(card.seasons));
  }

  return (
    <Frame>
      <Band
        board={card.board}
        headline={card.name}
        suffix={card.discriminator ? `#${card.discriminator}` : undefined}
      >
        {(club || platforms) && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              width: contentWidth,
            }}
          >
            {club && (
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <Tag tag={card.clubTag!} official={!!card.officialClubName} />

                {card.officialClubName && (
                  <span style={{ fontSize: 28, fontWeight: 600, ...ellipsis }}>
                    {card.officialClubName}
                  </span>
                )}
              </div>
            )}

            {platforms && (
              <div style={{ display: "flex", gap: 32 }}>
                {card.platforms.map((platform) => (
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      flexShrink: 1,
                      minWidth: 0,
                      fontSize: 26,
                    }}
                  >
                    <span
                      style={{
                        flexShrink: 0,
                        fontWeight: 800,
                        color: "rgba(255, 255, 255, 0.7)",
                      }}
                    >
                      {platform.label}
                    </span>

                    <span style={{ fontWeight: 600, ...ellipsis }}>
                      {platform.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Band>

      <Stats stats={stats} />
    </Frame>
  );
};

/** Shown when there's no card, so the image matches the 1200×630 size the page tags announce */
export const FallbackCardImage = () => (
  <Frame>
    <Band headline="Enhanced Leaderboard">
      <span
        style={{
          fontSize: 32,
          fontWeight: 600,
          color: "rgba(255, 255, 255, 0.85)",
        }}
      >
        Player and club stats for THE FINALS
      </span>
    </Band>

    <Stats stats={[]} />
  </Frame>
);

export const ClubCardImage = ({ card }: { card: TClubCard }) => {
  const show = (field: TClubCard["fields"][number]) =>
    card.fields.includes(field);

  const isAllSeasons = card.seasons !== undefined;
  const stats: TStat[] = [];

  if (show("rank") && card.rank !== undefined) {
    stats.push(
      rankStat(
        isAllSeasons
          ? bestLabel("Best club rank", card.bestSeason)
          : "Club rank",
        card.rank,
      ),
    );
  }

  if (show("score") && card.value) {
    stats.push({ label: card.value.label, value: card.value.amount });
  }

  if (show("members") && card.members !== undefined) {
    stats.push({
      label: isAllSeasons ? "Members all-time" : "Members in top 10K",
      value: card.members.toLocaleString("en"),
    });
  }

  if (show("seasons") && card.seasons !== undefined) {
    stats.push(seasonsStat(card.seasons));
  }

  return (
    <Frame>
      <Band board={card.board} headline={card.officialName ?? `[${card.tag}]`}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {card.officialName && <Tag tag={card.tag} official />}

          <div
            style={{
              display: "flex",
              background: ink,
              padding: "4px 12px",
              fontSize: 28,
              fontWeight: 800,
              textTransform: "uppercase",
            }}
          >
            {card.officialName ? "Official club" : "Club"}
          </div>
        </div>
      </Band>

      <Stats stats={stats} />
    </Frame>
  );
};
