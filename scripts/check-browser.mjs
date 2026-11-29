import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const server = spawn(process.execPath, ["src/serve.mjs"], {
  env: { ...process.env, PORT: "0" },
  stdio: ["ignore", "pipe", "inherit"],
});
const lines = createInterface({ input: server.stdout });
let browser;
try {
  const [message] = await Promise.race([
    once(lines, "line"),
    once(server, "exit").then(() => { throw new Error("The local preview could not start."); }),
  ]);
  const base = String(message).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
  assert.ok(base, "preview reported its listening address");
  browser = await chromium.launch({ channel: "chrome" });
  for (const width of [320, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(base);
    const card = page.locator("#episode-grid a").first();
    // A visible icon is insufficient when its absolutely positioned link has collapsed.
    const box = await card.boundingBox();
    assert.ok(box && box.width >= 44 && box.height >= 44, "the episode card has a usable hit area");
    await card.click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await page.waitForFunction(() => document.querySelector("video").currentTime > 0.1);
    const video = page.locator("video");
    const sheetUrl = await page.getByRole("link", { name: "Editor’s cue sheet (PDF)" }).evaluate(a => a.href);
    const sheet = await page.request.get(sheetUrl);
    assert.equal(sheet.status(), 200);
    assert.equal(sheet.headers()["content-type"], "application/pdf");
    assert.equal((await sheet.body()).subarray(0, 5).toString(), "%PDF-");
    assert.deepEqual(await video.evaluate(v => [v.videoWidth, v.videoHeight]), [1080, 1920]);
    await page.locator("summary").click();
    const cue = page.locator(".cue-time").last();
    const seconds = Number(await cue.getAttribute("data-seek"));
    assert.ok((await cue.boundingBox()).height >= 44, "the entire transcript line is a tap target");
    await cue.locator("span").click();
    await page.waitForFunction(target => {
      const v = document.querySelector("video");
      return v.paused && !v.seeking && Math.abs(v.currentTime - target) < 0.01;
    }, seconds);
    await page.waitForFunction(() => document.querySelector(".film-notes li:last-child a").getAttribute("aria-current") === "time");
    const notePixel = await video.evaluate(v => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d");
      context.drawImage(v, 1040, 1820, 16, 16, 0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
    });
    assert.ok(Math.min(...notePixel) > 200, "seeking to the field note displays its light text panel");
    await video.evaluate(v => v.play());
    await video.evaluate(v => { v.currentTime = v.duration - 0.3; });
    await page.locator("#end-screen").waitFor({ state: "visible" });
    await page.locator("#replay").click();
    await page.waitForFunction(() => {
      const v = document.querySelector("video");
      return !v.paused && v.currentTime < 2;
    });
    await page.locator(".cue-time").first().press("Enter");
    await page.waitForFunction(() => document.querySelector(".cue-time").getAttribute("aria-current") === "time");
    assert.equal(await page.locator('.cue-time[aria-current="time"]').count(), 1);
    const next = page.locator("#next");
    if (await next.count()) {
      const destination = await next.evaluate(a => a.href);
      await page.locator("#auto-next").check();
      await video.evaluate(v => v.play());
      await video.evaluate(v => { v.currentTime = v.duration - 0.3; });
      await page.waitForURL(destination);
    }
    await page.close();
    console.log("Episode playback and navigation passed at " + width + " px.");
  }
  const offline = await browser.newPage({ offline: true });
  await offline.goto(pathToFileURL(resolve("dist/index.html")).href);
  const direct = new URL(await offline.locator("#episode-grid a").first().getAttribute("href"), offline.url());
  direct.search = "";
  await offline.goto(direct.href);
  const sheet = await offline.getByRole("link", { name: "Editor’s cue sheet (PDF)" }).evaluate(a => a.href);
  assert.equal((await readFile(new URL(sheet))).subarray(0, 5).toString(), "%PDF-");
  assert.ok(await offline.locator("video").evaluate(v => v.paused), "a direct watch link waits for the viewer");
  await offline.locator("#start").press("Enter");
  await offline.waitForFunction(() => document.querySelector("video").currentTime > 0.1);
  assert.equal(await offline.evaluate(() => document.activeElement.id), "film");
  const track = offline.locator("video track");
  if (await track.count()) {
    await track.evaluate(el => { el.track.mode = "showing"; });
    await offline.waitForFunction(() => document.querySelector("track").readyState === 2);
  }
  await offline.close();
  console.log("Extracted site plays from disk with the network disabled.");
} finally {
  lines.close();
  if (browser) await browser.close();
  server.kill();
}
