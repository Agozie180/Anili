import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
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
    await page.locator("#start").click();
    await page.waitForFunction(() => document.querySelector("video").currentTime > 0.1);
    const video = page.locator("video");
    assert.deepEqual(await video.evaluate(v => [v.videoWidth, v.videoHeight]), [1080, 1920]);
    await video.evaluate(v => { v.currentTime = v.duration - 0.3; });
    await page.locator("#end-screen").waitFor({ state: "visible" });
    await page.locator("#replay").click();
    await page.waitForFunction(() => {
      const v = document.querySelector("video");
      return !v.paused && v.currentTime < 2;
    });
    const next = page.locator("#next");
    if (await next.count()) {
      const destination = await next.evaluate(a => a.href);
      await page.locator("#auto-next").check();
      await video.evaluate(v => { v.currentTime = v.duration - 0.3; });
      await page.waitForURL(destination);
    }
    await page.close();
    console.log("Episode playback and navigation passed at " + width + " px.");
  }
} finally {
  lines.close();
  if (browser) await browser.close();
  server.kill();
}
