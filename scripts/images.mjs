// Turns the league and sponsor PNGs into the WebP files the site loads: name.webp and a half-size name-sm.webp
// Usage: pnpm run images (only PNGs without up-to-date WebPs), pnpm run images --force (all)
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.join(import.meta.dirname, "../public/images");
const force = process.argv.includes("--force");

/** Width of the full-size WebP. The small one is half of this. */
const fullWidth = (folder, file) => {
  if (folder === "leagues") return 192;

  return file.endsWith("-icon.png") ? 128 : 320;
};

const toWebp = (input, output, width) =>
  sharp(input)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 90, alphaQuality: 100, effort: 6 })
    .toFile(output);

let written = 0;

for (const folder of ["leagues", "sponsors"]) {
  const dir = path.join(root, folder);
  const pngs = fs.readdirSync(dir).filter((file) => file.endsWith(".png"));

  for (const file of pngs) {
    const input = path.join(dir, file);
    const full = input.replace(/\.png$/, ".webp");
    const small = input.replace(/\.png$/, "-sm.webp");
    const pngTime = fs.statSync(input).mtimeMs;

    const upToDate = [full, small].every(
      (output) =>
        fs.existsSync(output) && fs.statSync(output).mtimeMs >= pngTime,
    );
    if (upToDate && !force) continue;

    const width = fullWidth(folder, file);

    await toWebp(input, full, width);
    await toWebp(input, small, width / 2);

    console.log(`${folder}/${file} -> .webp, -sm.webp`);
    written++;
  }
}

console.log(
  written ? `Wrote WebPs for ${written} images` : "All WebPs are up to date",
);
