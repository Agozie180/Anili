import { access, cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { formatDiagnostics, render } from "@hyper-elements/react";
import { Anili } from "./anili";

const valuesPath = process.argv[2] ?? "episodes.json";
const input: unknown = JSON.parse(await readFile(valuesPath, "utf8"));
const result = Anili.check(input);

if (!result.valid || !result.values) {
  throw new Error("Invalid Anili values in " + valuesPath + "\n" + formatDiagnostics(result.diagnostics));
}

const values = result.values;
const episodes = [values.featured, ...values.episodes];
const slugs = new Set<string>();
for (const episode of episodes) {
  if (slugs.has(episode.slug)) throw new Error("Duplicate episode slug: " + episode.slug);
  slugs.add(episode.slug);
  for (const file of [episode.poster, episode.video]) {
    await access(resolve("public", file)).catch(() => {
      throw new Error("Missing media in public/: " + file);
    });
  }
}

const { html, diagnostics } = await render(<Anili {...values} />, { pretty: true });
if (diagnostics.length) console.warn(formatDiagnostics(diagnostics));
if (diagnostics.some((entry) => entry.severity === "error")) {
  throw new Error("Hyper Elements could not render Anili.");
}

const withAssets = html
  .replace("</head>", '  <link rel="stylesheet" href="anili.css">\n</head>')
  .replace("</body>", '  <script src="player.js" defer></script>\n</body>');

await mkdir("dist", { recursive: true });
await cp("public", "dist", { recursive: true });
await writeFile("dist/index.html", withAssets);
console.log("Rendered " + episodes.length + " episodes to dist/index.html using " + valuesPath + ".");
