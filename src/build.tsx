import { cp, mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { formatDiagnostics, render } from "@hyper-elements/react";
import { Anili } from "./anili";

const project = fileURLToPath(new URL("..", import.meta.url));
const source = join(project, "public");
const output = join(project, "dist");
const valuesPath = resolve(process.argv[2] ?? join(project, "episodes.json"));
const input: unknown = JSON.parse(await readFile(valuesPath, "utf8"));
const result = Anili.check(input);

if (!result.valid || !result.values) {
  throw new Error("Invalid Anili values in " + valuesPath + "\n" + formatDiagnostics(result.diagnostics));
}

const values = result.values;
const episodes = [values.featured, ...values.episodes];
const files = new Set([
  "anili.css",
  "player.js",
  "assets/instrument-sans.woff2",
  "assets/instrument-serif.woff2",
  "assets/instrument-serif-italic.woff2",
  "assets/instrumentsans-OFL.txt",
  "assets/instrumentserif-OFL.txt",
]);
const slugs = new Set<string>();
for (const episode of episodes) {
  if (slugs.has(episode.slug)) throw new Error("Duplicate episode slug: " + episode.slug);
  slugs.add(episode.slug);
  files.add(episode.poster);
  files.add(episode.video);
  if (episode.captionFile) files.add(episode.captionFile);
}

const { html, diagnostics } = await render(<Anili {...values} />, { pretty: true });
if (diagnostics.length) console.warn(formatDiagnostics(diagnostics));
if (diagnostics.some((entry) => entry.severity === "error")) {
  throw new Error("Hyper Elements could not render Anili.");
}

const withAssets = html
  .replace("</head>", '  <link rel="stylesheet" href="anili.css">\n</head>')
  .replace("</body>", '  <script src="player.js" defer></script>\n</body>');

// Assemble the release before touching the current preview.
const staging = await mkdtemp(join(project, ".anili-build-"));
const next = join(staging, "next");
const previous = join(staging, "previous");
let hasPrevious = false;
let preservePrevious = false;
try {
  await mkdir(next);
  for (const file of files) {
    const asset = join(source, file);
    const info = await stat(asset).catch(() => undefined);
    if (!info?.isFile() || info.size === 0) {
      throw new Error("Missing or empty file in public/: " + file);
    }
    await cp(asset, join(next, file));
  }
  await writeFile(join(next, "index.html"), withAssets);

  try {
    await rename(output, previous);
    hasPrevious = true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  try {
    await rename(next, output);
  } catch (error) {
    if (hasPrevious) {
      preservePrevious = true;
      await rename(previous, output);
      preservePrevious = false;
    }
    throw error;
  }
} finally {
  if (!preservePrevious) await rm(staging, { recursive: true, force: true });
}

console.log("Rendered " + episodes.length + " episodes to dist/index.html using " + valuesPath + ".");
