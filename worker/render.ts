import semiBold from "@fontsource/saira/files/saira-latin-600-normal.woff";
import extraBold from "@fontsource/saira/files/saira-latin-800-normal.woff";
import blackItalic from "@fontsource/saira/files/saira-latin-900-italic.woff";
import black from "@fontsource/saira/files/saira-latin-900-normal.woff";
import extSemiBold from "@fontsource/saira/files/saira-latin-ext-600-normal.woff";
import extExtraBold from "@fontsource/saira/files/saira-latin-ext-800-normal.woff";
import extBlackItalic from "@fontsource/saira/files/saira-latin-ext-900-italic.woff";
import extBlack from "@fontsource/saira/files/saira-latin-ext-900-normal.woff";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import resvgWasm from "@resvg/resvg-wasm/index_bg.wasm";
import satori, { init as initSatori } from "satori/standalone";
import yogaWasm from "satori/yoga.wasm";

// Satori can't read woff2, so these are the static woff files, latin first so it's tried first
const fonts = (
  [
    [black, 900, "normal"],
    [blackItalic, 900, "italic"],
    [extraBold, 800, "normal"],
    [semiBold, 600, "normal"],
    [extBlack, 900, "normal"],
    [extBlackItalic, 900, "italic"],
    [extExtraBold, 800, "normal"],
    [extSemiBold, 600, "normal"],
  ] as const
).map(([data, weight, style]) => ({ name: "Saira", data, weight, style }));

let ready: Promise<unknown> | undefined;

const init = () => {
  ready ??= Promise.all([initSatori(yogaWasm), initWasm(resvgWasm)]).catch(
    (error) => {
      ready = undefined;
      throw error;
    },
  );

  return ready;
};

export const renderPng = async (element: unknown) => {
  await init();

  const svg = await satori(element as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: [...fonts],
  });
  const image = new Resvg(svg).render();
  const png = image.asPng();
  image.free();

  return png;
};

/** An asset as a data URL, since satori can't load images by itself */
export const assetDataUrl = async (
  env: Env,
  origin: string,
  path: string,
): Promise<string | undefined> => {
  const res = await env.ASSETS.fetch(new URL(path, origin));
  if (!res.ok) return undefined;

  const bytes = new Uint8Array(await res.arrayBuffer());
  let binary = "";

  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }

  return `data:${res.headers.get("content-type") ?? "image/png"};base64,${btoa(binary)}`;
};
