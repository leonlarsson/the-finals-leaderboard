import { cardImageUrl } from "./og";

type TPageMeta = {
  title: string;
  ogTitle: string;
  description: string;
  imageUrl: string;
};

const siteTitle = "Enhanced Leaderboard – THE FINALS";
const brandRed = "#d31f3c";

// Only the URL is used, so the page goes out without waiting on the API. The card image fetches the data
const pageMeta = (url: URL, kind: string, id: string): TPageMeta => {
  const name = kind === "players" ? id : `[${id}]`;

  return {
    title: `${name} · ${siteTitle}`,
    ogTitle: name,
    description: `${name} on THE FINALS leaderboards.`,
    imageUrl: cardImageUrl(url, kind === "players" ? "player" : "club", id),
  };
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
    id = decodeURIComponent(match[2]).trim();
  } catch {
    return env.ASSETS.fetch(request);
  }

  const page = await env.ASSETS.fetch(new URL("/", url));
  if (!id || !page.ok) return page;

  const meta = pageMeta(url, match[1], id);

  const headers = new Headers(page.headers);
  headers.delete("ETag");

  const response = new Response(page.body, { status: page.status, headers });

  const rewriter = new HTMLRewriter()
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
    .on('meta[name="twitter:image"]', setContent(meta.imageUrl));

  // Discord colours the embed's side bar with theme-color, which for visitors is the browser toolbar colour
  if (request.headers.get("User-Agent")?.includes("Discordbot")) {
    rewriter.on('meta[name="theme-color"]', setContent(brandRed));
  }

  return rewriter.transform(response);
};
