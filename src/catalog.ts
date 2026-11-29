import { prop, type FieldValue, type FieldValues } from "@hyper-elements/react";

const nonEmpty = "^.*\\S.*$";
const localPath = "^(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+";
const copy = (label: string, maxLength: number) => prop.text({ label, required: true, pattern: nonEmpty, maxLength });
const optionalCopy = (label: string, maxLength: number) => prop.text({ label, pattern: nonEmpty, maxLength });
const url = (label: string) => prop.text({ label, pattern: "^https://[^\\s]+$" });
const percent = (label: string) => prop.number({ label, min: 0, max: 100, required: true });
const point = prop.object({ x: percent("Horizontal position"), y: percent("Vertical position") }, { label: "Featured photo crop" });
const cue = prop.object({
  at: prop.number({ label: "Seconds into the cut", required: true, min: 0, max: 90 }),
  text: copy("On-screen line", 80),
  speaker: optionalCopy("Speaker", 32),
}, { label: "Comedy beat" });

const episode = prop.object({
  slug: prop.text({ label: "Episode URL slug", required: true, pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$", maxLength: 40 }),
  title: copy("Episode title", 55), species: copy("Common name", 40), scientificName: copy("Scientific name", 60),
  habitat: copy("Habitat", 28), hook: copy("Teaser", 125),
  duration: prop.number({ label: "Source runtime in seconds", required: true, min: 1, max: 90, integer: true }),
  edit: prop.object({
    start: prop.number({ label: "Source in-point, seconds", required: true, min: 0, max: 90 }),
    end: prop.number({ label: "Source out-point, seconds", required: true, min: 0, max: 90 }),
    focusX: percent("Horizontal video crop"),
    endFocusX: prop.number({ label: "Horizontal crop at the end of the shot", min: 0, max: 100 }),
    framing: prop.choice(["portrait", "square", "wide"], { label: "Video framing", default: "portrait" }),
  }, { label: "Portrait edit" }),
  comedyCues: prop.list(cue, { label: "Timed comedy lines", max: 12 }),
  videoDescription: optionalCopy("Description of the action", 320),
  video: prop.text({ label: "Local source MP4", required: true, pattern: localPath + "[.]mp4$" }),
  soundtrack: prop.object({
    file: prop.text({ label: "Local music or mixed audio file", required: true, pattern: localPath + "[.](?:m4a|mp3|wav|flac|ogg)$" }),
    title: copy("Track title", 80), artist: copy("Music creator", 100),
    license: copy("Music license", 50),
    licenseUrl: prop.text({ label: "Music license URL", required: true, pattern: "^https://[^\\s]+$" }),
    note: optionalCopy("Recording or sample credit", 180), source: url("Music or sample source URL"),
  }, { label: "Replacement soundtrack, beginning at the start of the film" }),
  captionFile: prop.text({ label: "English WebVTT for the selected audio", pattern: localPath + "[.]vtt$" }),
  poster: prop.text({ label: "Local poster", pattern: localPath + "[.](?:jpg|jpeg|png|webp)$" }),
  posterFocus: point,
  posterAlt: optionalCopy("Poster description", 160),
  fact: copy("Field note", 260), factSourceLabel: optionalCopy("Field-note publisher", 65),
  factSource: prop.text({ label: "Field note source", required: true, pattern: "^https://[^\\s]+$" }),
  clipCredit: optionalCopy("Footage creator", 100), clipSource: url("Footage source"),
  clipLicense: optionalCopy("Footage license", 50), clipLicenseUrl: url("Footage license URL"),
  photoCredit: optionalCopy("Poster creator", 100), photoSource: url("Poster source"),
  photoLicense: optionalCopy("Poster license", 50), photoLicenseUrl: url("Poster license URL"),
  clipEdits: optionalCopy("Changes to source footage", 100), photoEdits: optionalCopy("Changes to source image", 100),
  filmLicense: prop.object({
    name: copy("Finished film license", 60),
    url: prop.text({ label: "Finished film license URL", required: true, pattern: "^https://[^\\s]+$" }),
  }, { label: "License for the finished adaptation" }),
}, { label: "Episode", required: true });

export const seriesFields = {
  brand: copy("Series name", 20), headline: copy("Headline, first line", 24), accent: copy("Headline, second line", 24),
  intro: copy("Series introduction", 160), posterFocus: point,
  originalMediaOwner: optionalCopy("Creator of original media with no separate attribution", 100),
  featured: episode, episodes: prop.list(episode, { label: "Other episodes" }),
};
export type Series = FieldValues<typeof seriesFields>;
export type Episode = FieldValue<typeof episode>;

export const frameRate = 24;
export function cueTime(frame: number) {
  const seconds = frame / frameRate;
  return Math.floor(seconds / 60) + ":" + (seconds % 60).toFixed(2).padStart(5, "0");
}
export function firstFrameAt(seconds: number) {
  return Math.max(0, Math.ceil(seconds * frameRate - 1e-9));
}

export function timeline(episode: Episode) {
  const start = episode.edit?.start ?? 0;
  const end = episode.edit?.end ?? episode.duration;
  const action = Number((end - start).toFixed(3));
  const note = Math.max(4, Math.ceil(episode.fact.split(/\s+/).length / 3.5));
  const noteFrame = firstFrameAt(action);
  return { start, end, action, noteFrame, note, total: noteFrame / frameRate + note };
}
export type FilmCue = { frame: number; text: string; speaker?: string; note?: boolean };
export function filmCues(episode: Episode): FilmCue[] {
  const lines = episode.comedyCues.length ? episode.comedyCues : [{ at: 0, text: episode.hook }];
  return [
    ...lines.map(({ at, ...line }) => ({ ...line, frame: firstFrameAt(at) })),
    { frame: timeline(episode).noteFrame, text: episode.fact, note: true },
  ];
}
export function runtime(seconds: number) {
  const whole = Math.round(seconds);
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}
export function posterPath(episode: Episode) {
  return episode.poster || "films/" + episode.slug + "-still.jpg";
}
export function creditFor(episode: Episode, owner: string | undefined, medium: "clip" | "photo") {
  if (medium === "photo" && !episode.poster) medium = "clip";
  const author = medium === "clip" ? episode.clipCredit : episode.photoCredit;
  const source = medium === "clip" ? episode.clipSource : episode.photoSource;
  const license = medium === "clip" ? episode.clipLicense : episode.photoLicense;
  const href = medium === "clip" ? episode.clipLicenseUrl : episode.photoLicenseUrl;
  const edits = medium === "clip" ? episode.clipEdits : episode.photoEdits;
  if (author && source && license && href) return { author, source, license, href, edits };
  if (owner && !author && !source && !license && !href) return { author: owner, license: "Original work", edits };
  throw new Error(episode.slug + ": supply the " + medium + " creator, source, license and license URL, or declare originalMediaOwner for your own material.");
}
export function checkEdits(series: Series) {
  const slugs = new Set<string>();
  for (const episode of [series.featured, ...series.episodes]) {
    if (slugs.has(episode.slug)) throw new Error("Duplicate episode slug: " + episode.slug);
    slugs.add(episode.slug);
    const { action, end, noteFrame } = timeline(episode);
    if (action <= 0 || end > episode.duration) throw new Error(episode.slug + ": edit must lie within the source runtime and have a positive length.");
    let previous = -1;
    let previousFrame = -1;
    for (const cue of episode.comedyCues) {
      if (cue.at <= previous || cue.at >= action)
        throw new Error(episode.slug + ": timed comedy lines must be in increasing order and start before the cut ends.");
      const frame = firstFrameAt(cue.at);
      if (frame === previousFrame || frame >= noteFrame)
        throw new Error(episode.slug + ": the line at " + cue.at + "s shares frame " + frame + " with the next or previous cue. Give each line its own frame at " + frameRate + " fps.");
      previous = cue.at;
      previousFrame = frame;
    }
    creditFor(episode, series.originalMediaOwner, "clip");
    creditFor(episode, series.originalMediaOwner, "photo");
  }
}
