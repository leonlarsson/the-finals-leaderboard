import { ClubCardImage, FallbackCardImage, PlayerCardImage } from "./card";
import { getClubCard, getPlayerCard } from "./data";
import { assetDataUrl, renderPng } from "./render";

const imageMaxAge = 60 * 60;

/** Card image URL for a page, keeping the page's `card` and `show` and changing every hour so chat apps fetch fresh data */
export const cardImageUrl = (
  pageUrl: URL,
  kind: "player" | "club",
  id: string,
) => {
  const url = new URL(
    `/og/${kind}/${encodeURIComponent(id)}.png`,
    pageUrl.origin,
  );

  for (const key of ["card", "show"]) {
    const value = pageUrl.searchParams.get(key);
    if (value !== null) url.searchParams.set(key, value);
  }

  url.searchParams.set(
    "v",
    String(Math.floor(Date.now() / (imageMaxAge * 1000))),
  );

  return url.toString();
};

let fallbackPng: Promise<Uint8Array> | undefined;

const fallbackImage = async (env: Env, origin: string) => {
  const headers = {
    "Content-Type": "image/png",
    "Cache-Control": "public, max-age=300",
  };

  try {
    fallbackPng ??= renderPng(<FallbackCardImage />);

    return new Response(await fallbackPng, { headers });
  } catch (error) {
    console.error("Fallback card render failed", error);
    fallbackPng = undefined;

    const res = await env.ASSETS.fetch(new URL("/og-image.png", origin));

    return new Response(res.body, { status: res.ok ? 200 : 404, headers });
  }
};

const renderCard = async (env: Env, url: URL, kind: string, id: string) => {
  const signal = AbortSignal.timeout(8000);

  if (kind === "player") {
    const card = await getPlayerCard(id, url.searchParams, signal);
    if (!card) return null;

    const leagueImage =
      card.league && card.fields.includes("league")
        ? await assetDataUrl(
            env,
            url.origin,
            `/images/leagues/${card.league.toLowerCase().replace(" ", "-")}.png`,
          )
        : undefined;

    return renderPng(<PlayerCardImage card={card} leagueImage={leagueImage} />);
  }

  const card = await getClubCard(id, url.searchParams, signal);
  if (!card) return null;

  return renderPng(<ClubCardImage card={card} />);
};

export const handleCardImage = async (
  request: Request,
  env: Env,
  ctx: ExecutionContext,
) => {
  const url = new URL(request.url);
  const match = url.pathname.match(/^\/og\/(player|club)\/([^/]+)\.png$/);
  if (!match) return new Response("Not found", { status: 404 });

  const cacheUrl = new URL(url);
  cacheUrl.searchParams.set("version", env.CF_VERSION_METADATA.id);
  const cacheKey = new Request(cacheUrl);

  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  let id: string;
  try {
    id = decodeURIComponent(match[2]);
  } catch {
    return new Response("Not found", { status: 404 });
  }

  let png: Uint8Array | null;
  try {
    png = await renderCard(env, url, match[1], id);
  } catch (error) {
    console.error("Card render failed", url.pathname, error);

    return fallbackImage(env, url.origin);
  }

  if (!png) return fallbackImage(env, url.origin);

  const response = new Response(png, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": `public, max-age=${imageMaxAge}`,
    },
  });
  ctx.waitUntil(cache.put(cacheKey, response.clone()));

  return response;
};
