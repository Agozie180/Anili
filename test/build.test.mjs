import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import ffmpeg from "ffmpeg-static";
import ffprobe from "@ffprobe-installer/ffprobe";

const project = fileURLToPath(new URL("..", import.meta.url));

test("publishes a cut with audio and captions, reuses finished films, and preserves the release after an error", async () => {
  const fixture = await mkdtemp(join(project, ".anili-build-test-"));
  try {
    for (const file of ["src", "public", "package.json", "package-lock.json", "tsconfig.json", "episodes.json", "LICENSE"]) {
      await cp(join(project, file), join(fixture, file), { recursive: true });
    }
    const build = () => spawnSync(process.execPath, ["--import", "tsx", "src/build.tsx", "edition.json"], { cwd: fixture, encoding: "utf8" });
    const values = JSON.parse(await readFile(join(fixture, "episodes.json"), "utf8"));
    const media = join(fixture, "public", "assets");
    const clip = spawnSync(ffmpeg, ["-v","error","-f","lavfi","-i","color=black:s=320x180:r=24:d=3",
      "-f","lavfi","-i","sine=frequency=440:duration=3","-c:v","libx264","-c:a","aac","-shortest", join(media,"fixture.mp4")], {encoding:"utf8"});
    assert.equal(clip.status, 0, clip.stderr);
    const music = spawnSync(ffmpeg, ["-v","error","-f","lavfi","-i","sine=frequency=880:duration=0.35",join(media,"music.wav")], {encoding:"utf8"});
    assert.equal(music.status, 0, music.stderr);
    await writeFile(join(media, "fixture.vtt"), "WEBVTT\n\n00:00.100 --> 00:01.100\nOpening words\n\n00:02.100 --> 00:02.900\nClosing words\n");
    // The creator owns this test film. The build extracts a poster and reuses the footage credit.
    values.originalMediaOwner = "Test studio";
    values.featured = {
      slug:"fixture", title:"A quick look", species:"Test animal", scientificName:"Example", habitat:"On land",
      hook:"A short test film.", duration:3, video:"assets/fixture.mp4", captionFile:"assets/fixture.vtt",
      soundtrack: { file:"assets/music.wav", title:"Intro cue", artist:"Test studio", license:"CC0", licenseUrl:"https://creativecommons.org/publicdomain/zero/1.0/" },
      edit:{start:0.5,end:2.5,focusX:45,endFocusX:60},
      comedyCues:[{at:0,text:"I"},{at:0.501,text:"This phrase reaches across the frame."}],
      fact:"This is a test field note.", factSource:"https://example.org/field-note",
    };
    const legacy = {
      ...values.featured, slug: "legacy-short", title: "Second film", duration: 2,
      clipCredit: "Test studio", clipSource: "https://example.org/clip",
      clipLicense: "CC0", clipLicenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    };
    delete legacy.edit;
    delete legacy.comedyCues;
    delete legacy.captionFile;
    delete legacy.soundtrack;
    values.episodes = [legacy];
    const save = () => writeFile(join(fixture, "edition.json"), JSON.stringify(values));
    // Windows editors can save an otherwise identical UTF-8 edition with a byte-order mark.
    await writeFile(join(fixture, "edition.json"), "\uFEFF" + JSON.stringify(values));
    const first = build();
    assert.equal(first.status, 0, first.stderr);
    const out = join(fixture, "dist");
    const master = join(out, "films", "fixture.mp4");
    const encoded = spawnSync(ffprobe.path, ["-v","error","-show_streams","-show_format","-of","json",master], {encoding:"utf8"});
    assert.equal(encoded.status, 0, encoded.stderr);
    const {streams, format} = JSON.parse(encoded.stdout);
    assert.deepEqual(streams.map(s => s.codec_name), ["h264","aac","mov_text"]);
    assert.equal(streams[0].width, 1080);
    assert.equal(streams[0].height, 1920);
    assert.ok(Math.abs(Number(format.duration) - 6) < 0.1);
    assert.match(format.tags.comment, /Footage by Test studio/);
    assert.match(format.tags.comment, /Music: Intro cue by Test studio/);
    // The long line enters a previously dark region. Inspect decoded pixels on either side of the cue.
    const crop = spawnSync(ffmpeg, ["-v","error","-i",master,"-vf","crop=600:140:280:1300,scale=60:14:flags=area,format=gray",
      "-frames:v","15","-threads","1","-f","rawvideo","pipe:1"]);
    assert.equal(crop.status, 0, crop.stderr.toString());
    const brightArea = frame => crop.stdout.subarray(frame * 840, (frame + 1) * 840).filter(value => value > 85).length;
    assert.ok(brightArea(12) < 12, "frame 12 precedes the line requested at 0.501 seconds");
    assert.ok(brightArea(13) > 75, "frame 13 contains the authored line");
    // The score begins at film time zero, even when the original shot starts half a second in.
    const pcm = spawnSync(ffmpeg, ["-v","error","-i",master,"-map","0:a:0","-t","1","-ac","1","-ar","8000","-f","s16le","pipe:1"]);
    assert.equal(pcm.status, 0, pcm.stderr.toString());
    const peak = (start, end) => {
      let highest = 0;
      for (let i = start * 2; i < end * 2; i += 2) highest = Math.max(highest, Math.abs(pcm.stdout.readInt16LE(i)));
      return highest;
    };
    assert.ok(peak(300, 2000) > 500, "the music plays at the start of the edit");
    assert.ok(peak(5000, 7500) < 30, "the soundtrack replaces the source audio and tails into silence");
    const originalAudio = spawnSync(ffprobe.path, ["-v","error","-select_streams","a","-show_entries","stream=codec_name","-of","csv=p=0",join(out,"films","legacy-short.mp4")], {encoding:"utf8"});
    assert.equal(originalAudio.stdout.trim(), "aac", "editions without a soundtrack retain the source audio");
    await assert.rejects(stat(join(out,"assets","fixture.mp4")), { code:"ENOENT" });
    const captions = await readFile(join(out,"films","fixture.vtt"),"utf8");
    assert.match(captions, /00:00:00.100 --> 00:00:01.100/);
    assert.match(captions, /00:00:02.100 --> 00:00:02.900/, "replacement audio can have captions over the end card");
    await stat(join(out,"films","fixture-still.jpg"));
    const page = await readFile(join(out,"watch","fixture.html"),"utf8");
    assert.match(page, /src="\.\.\/films\/fixture\.mp4"/);
    const embedded = page.match(/<track kind="captions"[^>]+data:text\/vtt;base64,([^"]+)"/);
    assert.ok(embedded, "the watch page can load its captions directly from disk");
    assert.equal(Buffer.from(embedded[1], "base64").toString("utf8"), captions);
    assert.match(page, /href="\.\.\/films\/fixture\.vtt"/);
    assert.match(page, /legacy-short\.html\?play=1/);
    assert.match(page, /data-seek="0\.562500"/, "the transcript seeks inside frame 13");
    assert.match(await readFile(join(out,"index.html"),"utf8"), /watch\/fixture\.html/);

    values.episodes = [];
    await save();
    const rebuilt = build();
    assert.equal(rebuilt.status, 0, rebuilt.stderr);
    assert.doesNotMatch(rebuilt.stdout, /Rendering portrait film/);
    await assert.rejects(stat(join(out,"watch","legacy-short.html")), { code:"ENOENT" });
    await assert.rejects(stat(join(out,"films","legacy-short.mp4")), { code:"ENOENT" });
    const lastPage = await readFile(join(out,"watch","fixture.html"),"utf8");
    assert.doesNotMatch(lastPage, /id="next"/);
    const lastFilm = await readFile(master);

    values.featured.comedyCues.push({at:0.504,text:"This would erase the preceding line."});
    await save();
    const collision = build();
    assert.notEqual(collision.status, 0);
    assert.match(collision.stderr, /shares frame 13/);
    assert.deepEqual(await readFile(master), lastFilm);
    assert.equal(await readFile(join(out,"watch","fixture.html"),"utf8"), lastPage);
    values.featured.comedyCues.pop();

    values.featured.comedyCues.reverse();
    await save();
    const invalid = build();
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /fixture: timed comedy lines must be in increasing order/);
    values.featured.comedyCues.reverse();
    values.featured.video = "assets/missing.mp4";
    await mkdir(join(fixture,"public",values.featured.video));
    await save();
    const missing = build();
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, /Missing or empty file in public/);
    assert.equal(await readFile(join(out,"watch","fixture.html"),"utf8"), lastPage);
    assert.deepEqual(await readFile(master), lastFilm);
  } finally {
    await rm(fixture, {recursive:true,force:true});
  }
});
