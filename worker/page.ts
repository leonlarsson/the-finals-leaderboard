import {
  getClubCard,
  getPlayerCard,
  type TClubCard,
  type TPlayerCard,
} from "./data";
import { cardImageUrl } from "./og";

type TPageMeta = {
  title: string;
  ogTitle: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
};

const siteTitle = "Enhanced Leaderboard – THE FINALS";

const playerMeta = (url: URL, card: TPlayerCard): TPageMeta => {
  const name = card.discriminator
    ? `${card.name}#${card.discriminator}`
    : card.name;
  const show = (field: TPlayerCard["fields"][number]) =>
    card.fields.includes(field);

  const parts = [
    show("rank") && card.rank !== undefined && card.board
      ? `#${card.rank.toLocaleString("en")} on ${card.board}`
      : card.board,
    show("league") && card.league,
    show("score") &&
      card.value &&
      `${card.value.amount} ${card.value.label.toLowerCase()}`,
    show("club") &&
      card.clubTag &&
      [`[${card.clubTag}]`, card.officialClubName].filter(Boolean).join(" "),
  ].filter(Boolean);

  return {
    title: `${name} · ${siteTitle}`,
    ogTitle: name,
    description: parts.length
      ? `${parts.join(" · ")}`
      : `${name} on THE FINALS leaderboards.`,
    imageUrl: cardImageUrl(url, "player", name),
    imageAlt: `${name}'s leaderboard card`,
  };
};

const clubMeta = (url: URL, card: TClubCard): TPageMeta => {
  const name = card.officialName
    ? `${card.officialName} [${card.tag}]`
    : `[${card.tag}]`;
  const show = (field: TClubCard["fields"][number]) =>
    card.fields.includes(field);

  const parts = [
    show("rank") && card.rank !== undefined && card.board
      ? `#${card.rank.toLocaleString("en")} club on ${card.board}`
      : card.board,
    show("score") &&
      card.value &&
      `${card.value.amount} ${card.value.label.toLowerCase()}`,
    show("members") &&
      card.members !== undefined &&
      `${card.members.toLocaleString("en")} ${card.members === 1 ? "member" : "members"} in the top 10K`,
  ].filter(Boolean);

  return {
    title: `${name} · ${siteTitle}`,
    ogTitle: name,
    description: parts.length
      ? parts.join(" · ")
      : `${name} on THE FINALS leaderboards.`,
    imageUrl: cardImageUrl(url, "club", card.tag),
    imageAlt: `${name} club card`,
  };
};

const getMeta = async (url: URL, kind: string, id: string) => {
  const signal = AbortSignal.timeout(3000);

  if (kind === "players") {
    const card = await getPlayerCard(id, url.searchParams, signal);

    return card && playerMeta(url, card);
  }

  const card = await getClubCard(id, url.searchParams, signal);

  return card && clubMeta(url, card);
};

const setContent = (content: string) => ({
  element: (element: Element) => {
    element.setAttribute("content", content);
  },
});

/** Serves the SPA with the player's or club's own title and link preview tags */
export const handlePage = async (request: Request, env: Env) => {
  const url = new URL(request.url);

  // Behind a tunnel (wrangler dev --tunnel) the Worker sees http, but links must use the public https URL
  if (request.headers.get("x-forwarded-proto") === "https") {
    url.protocol = "https:";
  }

  const match = url.pathname.match(/^\/(players|clubs)\/([^/]+)\/?$/);
  if (request.method !== "GET" || !match) return env.ASSETS.fetch(request);

  let id: string;
  try {
    id = decodeURIComponent(match[2]);
  } catch {
    return env.ASSETS.fetch(request);
  }

  const [page, meta] = await Promise.all([
    env.ASSETS.fetch(new URL("/", url)),
    getMeta(url, match[1], id).catch((error) => {
      console.error("Link preview data failed", url.pathname, error);

      return null;
    }),
  ]);

  if (!meta || !page.ok) return page;

  const headers = new Headers(page.headers);
  headers.delete("ETag");

  const response = new Response(page.body, { status: page.status, headers });

  return new HTMLRewriter()
    .on("title", {
      element: (element) => {
        element.setInnerContent(meta.title);
      },
    })
    .on('meta[name="description"]', setContent(meta.description))
    .on('meta[property="og:title"]', setContent(meta.ogTitle))
    .on('meta[name="twitter:title"]', setContent(meta.ogTitle))
    .on('meta[property="og:description"]', setContent(meta.description))
    .on('meta[name="twitter:description"]', setContent(meta.description))
    .on('meta[property="og:url"]', setContent(url.toString()))
    .on('meta[property="og:image"]', {
      element: (element) => {
        element.setAttribute("content", meta.imageUrl);
        element.after(
          [
            '<meta property="og:image:width" content="1200" />',
            '<meta property="og:image:height" content="630" />',
          ].join(""),
          { html: true },
        );
      },
    })
    .on('meta[name="twitter:image"]', setContent(meta.imageUrl))
    .transform(response);
};
