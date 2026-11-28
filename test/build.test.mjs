import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const project = fileURLToPath(new URL("..", import.meta.url));

test("a rebuild removes unused media and a failed build preserves the last preview", async () => {
  const fixture = await mkdtemp(join(project, ".anili-build-test-"));
  try {
    for (const file of ["src", "public", "package.json", "tsconfig.json", "episodes.json"]) {
      await cp(join(project, file), join(fixture, file), { recursive: true });
    }

    const build = (...args) => spawnSync(process.execPath, ["--import", "tsx", "src/build.tsx", ...args], {
      cwd: fixture,
      encoding: "utf8",
    });
    const initial = build();
    assert.equal(initial.status, 0, initial.stderr);

    const values = JSON.parse(await readFile(join(fixture, "episodes.json"), "utf8"));
    values.episodes = [values.episodes[1]];
    delete values.featured.videoDescription;
    values.featured.captionFile = "assets/captions.vtt";
    await writeFile(join(fixture, "public", values.featured.captionFile), "WEBVTT\n");
    const alternate = join(fixture, "alternate.json");
    await writeFile(alternate, JSON.stringify(values));
    const rebuilt = build(alternate);
    assert.equal(rebuilt.status, 0, rebuilt.stderr);
    const output = join(fixture, "dist");
    const page = await readFile(join(output, "index.html"), "utf8");
    assert.match(page, /<track kind="captions"[^>]+assets\/captions\.vtt/);
    await stat(join(output, values.featured.captionFile));
    await assert.rejects(stat(join(output, "assets", "sea-otter.mp4")), { code: "ENOENT" });

    values.featured.video = "assets/not-a-file.mp4";
    await mkdir(join(fixture, "public", values.featured.video));
    await writeFile(alternate, JSON.stringify(values));
    const failed = build(alternate);
    assert.notEqual(failed.status, 0);
    assert.match(failed.stderr, /Missing or empty file in public\//);
    assert.equal(await readFile(join(output, "index.html"), "utf8"), page);
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});
