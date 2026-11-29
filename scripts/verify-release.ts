import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import ffprobe from "@ffprobe-installer/ffprobe";
import { filmCues, frameRate, timeline } from "../src/catalog";
import { readEdition } from "../src/edition";
import { publishingCredits } from "../src/film";

const [edition = "episodes.json", folder = "dist"] = process.argv.slice(2);
const series = await readEdition(resolve(edition));
const rows = [];
for (const item of [series.featured, ...series.episodes]) {
  const stem = join(resolve(folder), "films", item.slug);
  const file = stem + ".mp4";
  const sourceSize = execFileSync(ffprobe.path, ["-v","error","-select_streams","v:0","-show_entries","stream=width,height",
    "-of","csv=s=x:p=0",resolve("public", item.video)], { encoding: "utf8" }).trim();
  const media = JSON.parse(execFileSync(ffprobe.path, ["-v","error","-show_streams","-show_format","-of","json",file], { encoding: "utf8" }));
  const streams = media.streams as { codec_type: string; codec_name: string; nb_frames: string; width: number; height: number; avg_frame_rate: string }[];
  const picture = streams.find(s => s.codec_type === "video");
  const audio = streams.find(s => s.codec_type === "audio");
  const captions = streams.find(s => s.codec_type === "subtitle");
  assert.ok(picture, item.slug + " has a video stream");
  assert.deepEqual([picture.codec_name, picture.width, picture.height, picture.avg_frame_rate], ["h264", 1080, 1920, frameRate + "/1"]);
  assert.equal(Number(picture.nb_frames), Math.round(timeline(item).total * frameRate), item.slug + " frame count");
  if (item.soundtrack) assert.equal(audio?.codec_name, "aac", item.slug + " soundtrack");
  if (item.captionFile) {
    const track = await readFile(stem + ".vtt", "utf8");
    if (/^[\d:.]+\s+-->/m.test(track)) assert.equal(captions?.codec_name, "mov_text", item.slug + " captions");
  }
  const credits = publishingCredits(series, item);
  assert.equal((await readFile(stem + "-credits.txt", "utf8")).replaceAll("\r\n","\n"), credits);
  assert.equal(media.format.tags.comment.replaceAll("\r\n","\n"), credits, item.slug + " embedded credits");
  const page = await readFile(join(folder, "watch", item.slug + ".html"), "utf8");
  const links = Array.from(page.matchAll(/data-seek="([\d.]+)"/g), match => Math.floor(Number(match[1]) * frameRate));
  assert.deepEqual(links, filmCues(item).map(cue => cue.frame), item.slug + " transcript frames");
  rows.push({
    film: item.title, source: sourceSize, frames: Number(picture.nb_frames),
    seconds: +(Number(picture.nb_frames) / frameRate).toFixed(3), bytes: (await stat(file)).size,
    audio: audio?.codec_name ?? "silent", captions: captions?.codec_name ?? "none", transcriptLinks: links.length,
  });
}
console.table(rows);
console.log("Verified " + rows.length + " films against " + edition + ".");
