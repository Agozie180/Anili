import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import ffprobe from "@ffprobe-installer/ffprobe";
import ffmpeg from "ffmpeg-static";
import { extractImages, extractText, getDocumentProxy } from "unpdf";
import { cueTime, filmCues, frameRate, timeline, type Episode } from "../src/catalog";
import { readEdition } from "../src/edition";
import { publishingCredits } from "../src/film";

async function verifyCueSheet(stem: string, item: Episode) {
  const cues = filmCues(item);
  const bytesPerFrame = 270 * 480 * 3;
  const select = cues.map(cue => "eq(n," + cue.frame + ")").join("+");
  assert.ok(ffmpeg);
  const frames = execFileSync(ffmpeg, ["-v", "error", "-i", stem + ".mp4", "-map", "0:v:0",
    "-vf", "select='" + select + "',scale=270:480,format=rgb24", "-vsync", "0", "-threads", "1", "-f", "rawvideo", "pipe:1"],
    { maxBuffer: bytesPerFrame * (cues.length + 1) });
  assert.equal(frames.length, bytesPerFrame * cues.length, item.slug + " decoded cue frames");
  const doc = await getDocumentProxy(new Uint8Array(await readFile(stem + "-cue-sheet.pdf")));
  try {
    const { text } = await extractText(doc);
    let seen = 0;
    for (const [index, page] of text.entries()) {
      const images = await extractImages(doc, index + 1);
      // A word such as "earthworms" may print as "earth-" and "worms" on separate lines.
      const words = page.normalize("NFKC").replace(/-\r?\n/g, "").replace(/[-\u00ad]/g, "").replace(/\s+/g, " ");
      let cursor = 0;
      for (const image of images) {
        const cue = cues[seen];
        assert.ok(cue, item.slug + " extra PDF still");
        const heading = cueTime(cue.frame) + " / FRAME " + cue.frame;
        const start = words.indexOf(heading, cursor);
        assert.ok(start >= 0, item.slug + " missing " + heading);
        const line = cue.text.normalize("NFKC").replace(/[-\u00ad]/g, "").replace(/\s+/g, " ").trim();
        const end = words.indexOf(line, start + heading.length);
        assert.ok(end >= 0, item.slug + " missing cue text at frame " + cue.frame);
        cursor = end + line.length;
        assert.deepEqual([image.width, image.height, image.channels], [270, 480, 3]);
        assert.equal(image.data.length, bytesPerFrame);
        let difference = 0;
        const offset = seen * bytesPerFrame;
        for (let i = 0; i < image.data.length; i++) difference += Math.abs(image.data[i] - frames[offset + i]);
        // The PDF contains JPEGs. Allow their compression error against the decoded RGB frames.
        assert.ok(difference / bytesPerFrame < 9, item.slug + " PDF still differs from frame " + cue.frame);
        seen++;
      }
    }
    assert.equal(seen, cues.length, item.slug + " PDF cue count");
    return seen;
  } finally {
    await doc.destroy();
  }
}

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
  assert.ok(page.includes('href="../films/' + item.slug + '-cue-sheet.pdf"'), item.slug + " watch-page PDF link");
  const cueSheetStills = await verifyCueSheet(stem, item);
  rows.push({
    film: item.title, source: sourceSize, frames: Number(picture.nb_frames),
    seconds: +(Number(picture.nb_frames) / frameRate).toFixed(3), bytes: (await stat(file)).size,
    audio: audio?.codec_name ?? "silent", captions: captions?.codec_name ?? "none", transcriptLinks: links.length, cueSheetStills,
  });
}
console.table(rows);
console.log("Verified " + rows.length + " films against " + edition + ".");
