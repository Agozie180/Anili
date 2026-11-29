import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ffmpeg from "ffmpeg-static";
import ffprobe from "@ffprobe-installer/ffprobe";
import { Canvas, Column, Heading, Text } from "@hyper-elements/react";
import { layoutImage, renderImage, type ImageFont } from "@hyper-elements/react/image";
import { creditFor, filmCues, frameRate, timeline, type Episode, type FilmCue, type Series } from "./catalog";

const run = promisify(execFile);
export const fontDir = fileURLToPath(new URL("./fonts/", import.meta.url));
const serif = "Instrument Serif", sans = "Instrument Sans";
const width = 1080, height = 1920, copyY = 1190, headerHeight = 320;
const small = { fontFamily: sans, fontSize: 30, fontWeight: 600, letterSpacing: 1.5, lineHeight: 1.1 } as const;
const titleFit = { sizes: [100, 88, 76, 66, 56, 48], maxLines: 2 };
export async function filmFonts(): Promise<ImageFont[]> {
  return [
    { family: sans, weight: 600, src: await readFile(join(fontDir, "instrument-sans.woff")) },
    { family: serif, weight: 400, src: await readFile(join(fontDir, "instrument-serif.woff")) },
  ];
}

function FilmFrame({ series, item, beat }: { series: Series; item: Episode; beat: FilmCue }) {
  const light = beat.note;
  const foreground = light ? "#1b211d" : "#fbf4e8";
  const accent = light ? "#92502f" : "#ffac75";
  const credit = creditFor(item, series.originalMediaOwner, light ? "photo" : "clip");
  return <Canvas width={width} height={height} style={{ backgroundColor: "transparent", color: foreground, fontFamily: sans, fontWeight: 600, gap: 0 }}>
    <Column style={{ height: headerHeight, flex: "none", padding: [86, 112, 16, 70], gap: 12, justifyContent: "center" }}>
      {!light && <>
        <Text style={{ ...small, color: "#ffbd8f" }}>{series.brand.toUpperCase()}  /  {item.habitat.toUpperCase()}</Text>
        <Heading level={1} fit={titleFit} style={{ color: "#fff7e9", fontFamily: serif, fontWeight: 400, lineHeight: 0.98 }}>{item.title}</Heading>
      </>}
    </Column>
    <Column style={{ height: copyY - headerHeight, flex: "none" }} />
    <Column style={{ height: height - copyY, flex: "none", backgroundColor: light ? "#f3eee1" : "transparent", padding: [62, 130, 60, 70], gap: 23 }}>
      <Text style={{ ...small, color: accent }}>{light ? "FIELD NOTE  /  " + item.species.toUpperCase() : (beat.speaker || item.species).toUpperCase()}</Text>
      <Heading id="cue-line" level={2} fit={{ sizes: light ? [64, 58, 52, 46, 40, 34] : [90, 79, 70, 60, 50], maxLines: light ? 7 : 4 }}
        style={{ fontFamily: serif, fontWeight: 400, lineHeight: 1.03 }}>{beat.text || "\u00a0"}</Heading>
      <Text fit={{ sizes: [29, 26, 23], maxLines: 3 }} style={{ fontFamily: sans, fontWeight: 600, lineHeight: 1.15 }}>
        {light ? "Source · " + (item.factSourceLabel || new URL(item.factSource).hostname) + "    /    Image" : "Footage"} · {credit.author}
      </Text>
    </Column>
  </Canvas>;
}

export async function measureCue(series: Series, item: Episode, beat: FilmCue, fonts: ImageFont[]) {
  const layout = await layoutImage(<FilmFrame series={series} item={item} beat={beat} />, { fonts });
  const line = layout.nodes.find(node => node.id === "cue-line");
  const fit = layout.fits.find(result => result.path === line?.path);
  if (!line?.fontSize || !line.lines || !fit) throw new Error(item.slug + ": missing cue measurements at frame " + beat.frame);
  return { fontSize: line.fontSize, lines: line.lines, fits: fit.chosen !== null };
}

export function publishingCredits(series: Series, item: Episode) {
  const lines = [item.title + " | " + series.brand, item.hook, "", item.species + " (" + item.scientificName + ")", item.fact, item.factSource, ""];
  for (const medium of ["clip", "photo"] as const) {
    const credit = creditFor(item, series.originalMediaOwner, medium);
    lines.push((medium === "clip" ? "Footage" : "Field-note image") + " by " + credit.author, credit.license);
    if (credit.source) lines.push(credit.source);
    if (credit.href) lines.push(credit.href);
    if (credit.edits) lines.push(credit.edits);
    lines.push("");
  }
  if (item.soundtrack) {
    const music = item.soundtrack;
    lines.push("Music: " + music.title + " by " + music.artist, music.license, music.licenseUrl);
    if (music.note) lines.push(music.note);
    if (music.source) lines.push(music.source);
    lines.push("");
  }
  lines.push("Portrait edition by " + series.brand + ". The source footage was reframed, edited, and paired with on-screen text and a field-note image.");
  if (item.filmLicense) lines.push("Finished film: " + item.filmLicense.name, item.filmLicense.url);
  return lines.join("\n") + "\n";
}

function timestamp(seconds: number) {
  return new Date(Math.round(seconds * 1000)).toISOString().slice(11, 23);
}
function seconds(time: string) {
  return time.split(":").reduce((value, part) => value * 60 + Number(part), 0);
}
export function trimCaptions(vtt: string, start: number, end: number) {
  const blocks = vtt.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim().split(/\n[ \t]*\n/);
  if (!/^WEBVTT(?:[ \t\n]|$)/.test(blocks[0])) throw new Error("Captions must start with WEBVTT.");
  const output = [blocks[0]];
  let cueCount = 0;
  for (const block of blocks.slice(1)) {
    if (/^(NOTE(?:[ \t\n]|$)|STYLE(?:\n|$)|REGION(?:\n|$))/.test(block)) { output.push(block); continue; }
    const lines = block.split("\n");
    const index = lines.findIndex(line => line.includes("-->"));
    const times = /^((?:\d{2,}:)?\d{2}:\d{2}\.\d{3})[ \t]+-->[ \t]+((?:\d{2,}:)?\d{2}:\d{2}\.\d{3})(.*)$/.exec(lines[index] ?? "");
    if (!times || seconds(times[2]) <= seconds(times[1])) throw new Error("Invalid WebVTT cue timing.");
    const from = Math.max(start, seconds(times[1])), to = Math.min(end, seconds(times[2]));
    if (from >= to) continue;
    lines[index] = timestamp(from - start) + " --> " + timestamp(to - start) + times[3];
    output.push(lines.join("\n"));
    cueCount++;
  }
  return { text: output.join("\n\n") + "\n\n", cueCount };
}

export async function transcode(args: string[], cwd: string) {
  if (!ffmpeg) throw new Error("No FFmpeg binary for this platform. Set FFMPEG_BIN before installing ffmpeg-static.");
  await run(ffmpeg, ["-hide_banner", "-loglevel", "error", "-nostdin", "-y", ...args], { cwd, windowsHide: true });
}

// One RGBA pixel per scanline. FFmpeg stretches this static scrim over the picture.
// It leaves the middle clear and gives both text areas a consistent dark backing.
async function writeScrim(path: string) {
  const pixels = Buffer.alloc(height * 4);
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, 1 - y / 680) * 0.92;
    const bottom = Math.min(1, Math.max(0, (y - 860) / 450)) * 0.88;
    pixels.set([16, 23, 18, Math.round(255 * Math.max(top, bottom))], y * 4);
  }
  const header = Buffer.from("P7\nWIDTH 1\nHEIGHT " + height + "\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n");
  await writeFile(path, Buffer.concat([header, pixels]));
}

export async function renderFilm(series: Series, item: Episode, sourceDir: string, directory: string, work: string) {
  const { start, end, action, noteFrame, total } = timeline(item);
  const source = resolve(sourceDir, item.video);
  const probe = await run(ffprobe.path, ["-v","error","-show_entries","format=duration:stream=codec_type,duration","-of","json",source], { windowsHide: true });
  const media = JSON.parse(probe.stdout) as { format: { duration?: string }; streams: {codec_type: string; duration?: string}[] };
  const picture = media.streams.find(stream => stream.codec_type === "video");
  const actual = Number(picture?.duration ?? media.format.duration);
  if (!picture || !Number.isFinite(actual) || start >= actual || end > actual + 0.51)
    throw new Error(item.slug + ": the selected cut exceeds the video stream (" + actual + " seconds).");
  const sound = media.streams.some(stream => stream.codec_type === "audio");
  const stem = join(directory, item.slug);
  const photo = item.poster ? join(sourceDir, item.poster) : stem + "-still.jpg";
  if (!item.poster) {
    await transcode(["-ss", String(start), "-i", source, "-frames:v","1","-q:v","2",photo], work);
  }
  const fonts = await filmFonts();
  const beats = filmCues(item);
  if (beats[0].frame > 0) beats.unshift({ frame: 0, text: "" });
  const listing = ["ffconcat version 1.0"];
  const endFrame = Math.round(total * frameRate);
  for (const [i, beat] of beats.entries()) {
    const frame = await renderImage(<FilmFrame series={series} item={item} beat={beat} />, { fonts });
    if (frame.diagnostics.some(d => d.severity === "error")) throw new Error(item.slug + ": invalid film typography");
    const filename = "plate-" + i + ".png";
    await writeFile(join(work, filename), frame.image);
    const frames = (beats[i + 1]?.frame ?? endFrame) - beat.frame;
    listing.push("file '" + filename + "'", "option framerate " + frameRate, "duration " + (frames / frameRate).toFixed(9));
  }
  listing.push("file 'plate-" + (beats.length - 1) + ".png'", "option framerate " + frameRate);
  await writeFile(join(work, "timeline.txt"), listing.join("\n") + "\n");
  const credits = publishingCredits(series, item);
  await writeFile(stem + "-credits.txt", credits);
  let subtitles = false;
  if (item.captionFile) {
    const track = await readFile(join(sourceDir, item.captionFile), "utf8");
    const captions = item.soundtrack ? trimCaptions(track, 0, total) : trimCaptions(track, start, end);
    await writeFile(stem + ".vtt", captions.text);
    subtitles = captions.cueCount > 0;
  }
  await writeScrim(join(work, "scrim.pam"));
  const crop = (h: number, focus: string, vertical = 0.5) => "scale=" + width + ":" + h + ":force_original_aspect_ratio=increase,crop=" + width + ":" + h + ":'(iw-ow)*(" + focus + ")':(ih-oh)*" + vertical + ",setsar=1";
  const from = (item.edit?.focusX ?? 50) / 100;
  const to = (item.edit?.endFocusX ?? item.edit?.focusX ?? 50) / 100;
  const focus = from + "+(" + (to - from) + ")*min(t/" + action + ",1)";
  const filters = ["[0:v]trim=start=" + start + ":end=" + end + ",setpts=PTS-STARTPTS,fps=" + frameRate + "[cut]"];
  const framing = item.edit?.framing ?? "portrait";
  if (framing !== "portrait") {
    const window = framing === "wide" ? "scale=1080:1040:force_original_aspect_ratio=decrease,setsar=1" : crop(width, focus);
    filters.push("[cut]split[scene][backdrop]",
      "[backdrop]scale=180:320:force_original_aspect_ratio=increase,crop=180:320,boxblur=12:2,scale=1080:1920,setsar=1,eq=brightness=-0.14[blur]",
      "[scene]" + window + "[window]",
      "[blur][window]overlay=(W-w)/2:(1250-h)/2+110[framed]");
  } else {
    filters.push("[cut]" + crop(height, focus) + "[framed]");
  }
  filters.push(
    // Give padded frames the same 24 fps clock as the plates, including the first held frame.
    "[framed]tpad=stop_mode=clone:stop_duration=" + (total - action + 0.6) + ",settb=1/" + frameRate + ",setpts=N[action]",
    "[1:v]fps=" + frameRate + ",format=rgba,setsar=1[plates]",
    "[2:v]" + crop(copyY, String((item.posterFocus?.x ?? 50) / 100), (item.posterFocus?.y ?? 50) / 100) + "[photo]",
    "[action][photo]overlay=0:0:enable='gte(n," + noteFrame + ")'[picture]",
    "[3:v]scale=" + width + ":" + height + ":flags=neighbor,format=rgba,setsar=1[scrim]",
    "[picture][scrim]overlay=enable='lt(n," + noteFrame + ")'[underlay];[underlay][plates]overlay,format=yuv420p[film]",
  );
  const music = item.soundtrack;
  if (music) {
    const index = subtitles ? 5 : 4;
    filters.push("[" + index + ":a:0]atrim=duration=" + total + ",asetpts=PTS-STARTPTS,apad[audio]");
  } else if (sound) {
    filters.push("[0:a:0]atrim=start=" + start + ":end=" + end + ",asetpts=PTS-STARTPTS,apad[audio]");
  }
  await transcode([
    "-filter_complex_threads","2","-i",source,"-f","concat","-safe","0","-i","timeline.txt","-i",photo,"-i","scrim.pam",
    ...(subtitles ? ["-i",stem + ".vtt"] : []),
    ...(music ? ["-i",join(sourceDir, music.file)] : []),
    "-filter_complex",filters.join(";"),"-map","[film]",
    ...(music || sound ? ["-map","[audio]","-c:a","aac","-b:a","160k"] : []),
    ...(subtitles ? ["-map","4:s:0","-c:s","mov_text","-metadata:s:s:0","language=eng"] : []),
    "-t",String(total),"-r",String(frameRate),"-c:v","libx264","-threads","3","-preset","veryfast","-crf","22",
    "-metadata","title=" + item.title,"-metadata","artist=" + series.brand,"-metadata","comment=" + credits,
    "-movflags","+faststart",stem + ".mp4",
  ], work);
  await transcode(["-i", stem + ".mp4", "-frames:v","1","-vf","scale=540:960","-q:v","2",stem + "-cover.jpg"], work);
}

export function filmFiles(item: Episode) {
  const base = item.slug;
  return [base + ".mp4", base + "-cover.jpg", base + "-credits.txt", ...(item.captionFile ? [base + ".vtt"] : []), ...(item.poster ? [] : [base + "-still.jpg"])];
}
