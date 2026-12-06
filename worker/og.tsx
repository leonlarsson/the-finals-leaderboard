import {
  clubCardFields,
  defaultClubCardFields,
  defaultPlayerCardFields,
  parseCardFields,
  parseCardLeaderboard,
  playerCardFields,
} from "@/utils/shareCard";
import { ClubCardImage, FallbackCardImage, PlayerCardImage } from "./card";
import { getClubCard, getPlayerCard } from "./data";
import { assetDataUrl, renderPng } from "./render";

const imageMaxAge = 60 * 60;
/** The site card stands in when there's no card (not found) or drawing it failed (error), which is retried sooner */
const fallbackMaxAge = { "not-found": 5 * 60, error: 60 };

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

const fallbackImage = async (
  env: Env,
  origin: string,
  reason: keyof typeof fallbackMaxAge,
) => {
  // The share panel reads X-Card-Fallback to say why the preview is the site card
  const headers = {
    "Content-Type": "image/png",
    "Cache-Control": `public, max-age=${fallbackMaxAge[reason]}`,
    "X-Card-Fallback": reason,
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

/** Keys the cache on what the card shows, so the hourly `v` or made-up params can't force a new render */
const cardCacheKey = (url: URL, kind: string, id: string, version: string) => {
  const key = new URL(`/og/${kind}/${encodeURIComponent(id)}.png`, url.origin);
  const card = parseCardLeaderboard(url.searchParams.get("card"));
  const fields =
    kind === "player"
      ? parseCardFields(
          url.searchParams.get("show"),
          playerCardFields,
          defaultPlayerCardFields,
        )
      : parseCardFields(
          url.searchParams.get("show"),
          clubCardFields,
          defaultClubCardFields,
        );

  if (card) key.searchParams.set("card", card);
  key.searchParams.set("show", fields.join(","));
  key.searchParams.set("version", version);

  return new Request(key);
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

  let id: string;
  try {
    id = decodeURIComponent(match[2]);
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const cacheKey = cardCacheKey(url, match[1], id, env.CF_VERSION_METADATA.id);

  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  let response: Response;
  try {
    const png = await renderCard(env, url, match[1], id);

    response = png
      ? new Response(png, {
          headers: {
            "Content-Type": "image/png",
            "Cache-Control": `public, max-age=${imageMaxAge}`,
          },
        })
      : await fallbackImage(env, url.origin, "not-found");
  } catch (error) {
    console.error("Card render failed", url.pathname, error);
    response = await fallbackImage(env, url.origin, "error");
  }

  // Fallbacks are cached too, for their shorter max-age, so unknown names can't force a render on every request
  if (response.ok) ctx.waitUntil(cache.put(cacheKey, response.clone()));

  return response;
};
