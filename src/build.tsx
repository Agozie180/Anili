import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { formatDiagnostics, render } from "@hyper-elements/react";
import { Anili } from "./anili";
import { checkEdits } from "./catalog";
import { filmFiles, fontDir, renderFilm } from "./film";

const project = fileURLToPath(new URL("..", import.meta.url));
const source = join(project, "public"), output = join(project, "dist");
const valuesPath = resolve(process.argv[2] ?? join(project, "episodes.json"));
const input: unknown = JSON.parse(await readFile(valuesPath, "utf8"));
const checked = Anili.check(input);
if (!checked.valid || !checked.values) throw new Error("Invalid Anili values in " + valuesPath + "\n" + formatDiagnostics(checked.diagnostics));
const series = checked.values;
checkEdits(series);
const films = [series.featured, ...series.episodes];
const webFiles = new Set(["anili.css", "player.js", "assets/instrument-sans.woff2", "assets/instrument-serif.woff2",
  "assets/instrument-serif-italic.woff2", "assets/instrumentsans-OFL.txt", "assets/instrumentserif-OFL.txt"]);
const inputs = new Set<string>();
for (const item of films) {
  inputs.add(item.video);
  if (item.poster) webFiles.add(item.poster);
  if (item.captionFile) inputs.add(item.captionFile);
  if (item.soundtrack) inputs.add(item.soundtrack.file);
}

async function page(slug?: string) {
  const { html, diagnostics } = await render(<Anili {...series} watchSlug={slug} />, { pretty: true });
  if (diagnostics.some(d => d.severity === "error")) throw new Error(formatDiagnostics(diagnostics));
  const base = slug ? "../" : "";
  return html.replace("</head>", '<link rel="stylesheet" href="' + base + 'anili.css">\n</head>')
    .replace("</body>", (slug ? '<script defer src="../player.js"></script>\n' : "") + "</body>");
}

// Include the renderer and its fonts in the fingerprint so editing a plate invalidates finished films.
const renderer = createHash("sha256");
for (const path of [join(project,"src/film.tsx"), join(project,"src/catalog.ts"), join(project,"package-lock.json"),
  join(fontDir,"instrument-serif.woff"), join(fontDir,"instrument-sans.woff")]) renderer.update(await readFile(path));
const recipe = renderer.digest("hex");
const previousHashes: Record<string,string> = await readFile(join(output, ".film-hashes.json"), "utf8").then(JSON.parse).catch(() => ({}));
const hashes: Record<string,string> = Object.create(null);

const staging = await mkdtemp(join(project, ".anili-build-"));
const next = join(staging, "next"), previous = join(staging, "previous");
let saved = false, keepBackup = false;
try {
  const destination = join(next, "films");
  await mkdir(destination, { recursive: true });
  await mkdir(join(next, "watch"));
  await cp(join(project, "LICENSE"), join(next, "LICENSE"));
  for (const file of new Set([...webFiles, ...inputs])) {
    const asset = join(source, file);
    const info = await stat(asset).catch(() => undefined);
    if (!info?.isFile() || !info.size) throw new Error("Missing or empty file in public/: " + file);
    if (webFiles.has(file)) await cp(asset, join(next, file));
  }
  for (const item of films) {
    const digest = createHash("sha256").update(recipe).update(JSON.stringify([series.brand,series.originalMediaOwner,item]));
    for (const file of [item.video, item.poster, item.captionFile, item.soundtrack?.file]) {
      if (file) digest.update(await readFile(join(source, file)));
    }
    const key = digest.digest("hex");
    hashes[item.slug] = key;
    let reused = false;
    if (Object.hasOwn(previousHashes, item.slug) && previousHashes[item.slug] === key) {
      try {
        for (const file of filmFiles(item)) {
          const path = join(output, "films", file);
          if (!(await stat(path)).size) throw new Error("empty cached export");
          await cp(path, join(destination, file));
        }
        reused = true;
      } catch { /* Re-render an incomplete previous export. */ }
    }
    if (!reused) {
      console.log("Rendering portrait film: " + item.title);
      const work = await mkdtemp(join(staging, "encode-"));
      await renderFilm(series, item, source, destination, work);
    }
    await writeFile(join(next, "watch", item.slug + ".html"), await page(item.slug));
  }
  await writeFile(join(next, "index.html"), await page());
  await writeFile(join(next, ".film-hashes.json"), JSON.stringify(hashes));
  try { await rename(output, previous); saved = true; }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  try { await rename(next, output); }
  catch (error) {
    if (saved) { keepBackup = true; await rename(previous, output); keepBackup = false; }
    throw error;
  }
} finally {
  if (!keepBackup) await rm(staging, { recursive: true, force: true });
}

console.log("Built " + films.length + " portrait films, watch pages and publishing credits in dist/.");
