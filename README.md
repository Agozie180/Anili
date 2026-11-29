# Anili · Wildlife comedy, timed to the frame

**Click a line in the transcript and the film pauses on the first frame carrying that joke.** Anili is a Hyper Elements template for wildlife editors. A woodcock rocks in place while its step counter congratulates it. A puffin inspects a cliff just as the ground gives way. The writing, music and field note travel with the downloadable portrait film.

[Judge’s guide · Screen the puffin film and check its cue sheet](judge.md)

<p align="center">
  <a href="docs/the-cliff-inspector.mp4">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="public/assets/atlantic-puffin.webp">
      <source media="(max-width: 600px)" srcset="docs/the-cliff-inspector-preview-mobile.webp">
      <img src="docs/the-cliff-inspector-preview.gif" alt="Play The cliff inspector. The puffin slips as “I’ll finish the report downstairs” appears, followed by the RSPB field note.">
    </picture>
  </a>
</p>

Built for the November 2026 Hyper Elements Template Challenge, one open competition with five $100 awards and a $500 total pool. [Official brief](https://github.com/hyper-elements/hyper-elements/discussions/209)

[![Check template](https://github.com/Agozie180/Anili/actions/workflows/check.yml/badge.svg?branch=series-studio)](https://github.com/Agozie180/Anili/actions/workflows/check.yml?query=branch%3Aseries-studio)

| Open the project | What to try |
| --- | --- |
| [Watch the 80-second walkthrough](docs/walkthrough.mp4) · [Transcript and credits](docs/walkthrough.md) | Watch the woodcock, jump to its punchline, compare two edits of the same otter shot, and see a rejected edit leave the film intact. |
| [Download the screening room](docs/screening-room.zip) | Extract the ZIP and open `index.html` in Chrome. Choose a film, expand **Transcript and credits**, then click a timecode. It plays from disk with the network off. |
| [Open the coastal edition file](examples/shoreline.json) | See how the same otter footage gets a different in-point, script, on-screen speaker and lead position. |

## Project description

A wildlife creator supplies a clip, the moments that make it funny, the source of the closing fact, and the media credits. Anili exports each finished film alongside a watch page, captions when supplied, and credits ready for publication. These four finished editions include original scores.

| Watch or download the finished MP4 | Run time | Publishing credits |
| --- | --- | --- |
| [Ten thousand steps](docs/ten-thousand-steps.mp4) · American woodcock | 0:15 | [Credits](docs/ten-thousand-steps-credits.txt) |
| [The cliff inspector](docs/the-cliff-inspector.mp4) · Atlantic puffin | 0:13 | [Credits](docs/the-cliff-inspector-credits.txt) |
| [Table for one](docs/table-for-one.mp4) · Red fox | 0:16 | [Credits](docs/table-for-one-credits.txt) |
| [Leaving quietly](docs/leaving-quietly.mp4) · Sea otter | 0:14 | [Credits](docs/leaving-quietly-credits.txt) |

![Anili series page with the featured American woodcock and the short-film catalog](docs/preview.webp)

## Run or reproduce

Use Node.js 20.19 or newer. The install fetches the platform media binaries.

```sh
npm ci
npm start
```

Open the local series at `http://127.0.0.1:4173/`. The first build encodes the films. Subsequent builds reuse matching exports. All footage and scores are bundled. Rendering runs locally without an API key. To publish, upload `dist/` to a static host. To make the downloadable screening room from your own build, run `python scripts/package-preview.py dist screening-room.zip` with Python 3. [Local series](http://127.0.0.1:4173/)

## What you get

| Output | Use |
| --- | --- |
| `dist/films/<slug>.mp4` | A 1080 × 1920, 24 fps H.264 film with the on-screen writing, the original audio or chosen score, and a closing field note that names its source. |
| `dist/films/<slug>-credits.txt` | Copy for a post, including footage and image attribution, licenses, edits and the field-note source. Credits also appear in the MP4 metadata. |
| `dist/films/<slug>-cue-sheet.pdf` | An editor’s printout with the first encoded frame of each line, its timecode and the lettering size and line count measured on the film Canvas. |
| `dist/watch/<slug>.html` | A direct episode link with native playback, transcript, source links, film download and the next episode. Viewers can opt into continuous play. |
| `dist/index.html` | The series cover, film catalog and field notes. |

## Make an episode

1. Copy [the series file](episodes.json) or [the two-film coastal edition](examples/shoreline.json). Place your MP4 in `public/assets/`.
2. Set the series name and introduction. Put the lead episode in `featured`. Use `episodes` for the rest in screening order, or an empty array for a single film.
3. Give the episode a unique slug, title, teaser, common and scientific names, habitat, source runtime in whole seconds, wildlife fact and source URL. Set `video` to its path relative to `public/`. Use `factSourceLabel` for the publisher's name on the end card and `videoDescription` for the transcript.
4. Set the in-point, out-point and lines. In-points and out-points use **source seconds**. Cue times use **seconds from the start of the cut**. Each line starts on the first 24 fps frame at or after its requested time. Give consecutive lines distinct frames. A source can run up to 90 seconds. The renderer adds reading time for the field note.
5. Add the media credits. For your own footage and photos, set `originalMediaOwner` on the series and omit separate attribution fields for those assets. For third-party media, give the creator, source URL, license name and license URL for each asset. A missing poster is extracted from the footage and inherits its credit.
6. Keep the clip audio or set `soundtrack` to a music file or finished mix. It plays from the first frame of the cut and can extend under the field note. Give the track a title, artist, license and license URL. The [woodcock episode](episodes.json) has a complete example. Use the optional `filmLicense` to tell someone how they can redistribute the finished edit.

This excerpt starts five seconds into a clip and delivers its second line at source time 12.05 seconds.

```json
{
  "edit": { "start": 5, "end": 13.95, "focusX": 68, "endFocusX": 74, "framing": "square" },
  "comedyCues": [
    { "at": 0, "speaker": "Cliff inspector", "text": "Health and safety sent me." },
    { "at": 7.05, "speaker": "Cliff inspector", "text": "I’ll finish the report downstairs." }
  ]
}
```

Use `framing: "portrait"` for a full-height shot, `"square"` for a wider view that follows the animal, or `"wide"` to keep the whole source frame. Set `focusX` and optionally `endFocusX` from 0 to 100 to follow an animal horizontally. The series `posterFocus` controls the homepage crop. An episode’s `posterFocus` positions its field-note photo.

For speech or meaningful sounds, supply an English WebVTT in `captionFile`. With the clip's own audio, time captions to the source recording. With a separate soundtrack, time them from the start of the finished film. The build includes the captions on the watch page and in the MP4.

Build and preview the coastal edition with these commands.

```sh
npm run build -- examples/shoreline.json
node src/serve.mjs
```

## How did you use Hyper Elements?

~~~mermaid
flowchart LR
    A[Episode JSON] --> B[Hyper Elements typed properties]
    B --> C[Timed lines and field note]
    C --> D[Hyper Elements Canvas and renderImage]
    D --> E[FFmpeg composite]
    F[Footage and score] --> E
    E --> G[Portrait MP4]
    C --> H[Hyper Elements Page and render]
    H --> I[Watch page and transcript]
    B --> J[Publishing credits]
    J --> E
    D --> K[layoutImage measures the lettering]
    G --> L[Stills at the cue frames]
    K --> M[Hyper Elements Document and renderPdf]
    L --> M
~~~

| Component | Responsibility |
| --- | --- |
| [Episode schema](src/catalog.ts) | Hyper Elements `prop` fields describe the editable record. One frame timeline drives both the writing in the film and the transcript timecodes. |
| [Film renderer](src/film.tsx) | `Canvas`, `Column`, `Heading` and `Text` lay out the title, each line and the field note. `renderImage()` produces the transparent graphics. FFmpeg combines those graphics with the recorded animal and the audio. |
| [Web template](src/anili.tsx) | `template()` and `Page` generate the catalog and screening pages. A transcript link seeks inside the first frame that displays its line. |
| [Cue sheet](src/cue-sheet.tsx) | `layoutImage()` measures each line on the film Canvas. A `Document` pairs the measurements with decoded stills, repeats the title and media credits across pages, and writes a PDF with `renderPdf()`. |
| [Publisher](src/build.tsx) | The build validates edits and stages the series before replacing the previous release. |

## Verify the result

After building the default edition, run `npm run verify`. It probes the finished files, checks their frame counts, reads the embedded credits and matches the web timecodes to the authored lines. These are the measurements for the four included cuts.

| Film | Source pixels | Output frames at 24 fps | Duration in seconds |
| --- | --- | ---: | ---: |
| Ten thousand steps | 1920 × 1080 | 371 | 15.458 |
| The cliff inspector | 528 × 288 | 311 | 12.958 |
| Table for one | 1920 × 1080 | 384 | 16.000 |
| Leaving quietly | 640 × 360 | 344 | 14.333 |

`npm test` decodes the pixels on either side of a cue authored at 0.501 seconds. Frame 12 still shows the previous line and frame 13 shows the new one. It also attempts two lines on frame 13, checks the build error and compares the last good film byte for byte. For the coastal example, run `npm run build -- examples/shoreline.json` followed by `npm run verify -- examples/shoreline.json`.

Run `npm run check` for TypeScript. With Chrome installed, `npm run test:browser` exercises playback, transcript seeking, replay, next episode and playback from disk.

## Limitations and disclosures

Each episode uses one continuous source shot and a closing still. The puffin and otter were recorded at the lower resolutions shown above, so they look softer on a full-screen phone. The export is 1080 × 1920. The template supports one English caption track. The creator writes the jokes, times them against the footage, supplies the source of each fact and clears the media rights. A missing attribution can stop the build, while verifying a license or a wildlife claim still takes editorial judgment.

## Media and licenses

Anili's code is available under the [MIT License](LICENSE). Instrument Sans and Instrument Serif are distributed under the [SIL Open Font License](public/assets). Individual media licenses apply to the bundled files and their adaptations.

| Film | Footage | Field-note image |
| --- | --- | --- |
| Ten thousand steps | [Rhododendrites](https://commons.wikimedia.org/wiki/File:Woodcock_dancing_(36623).webm) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Still from the same footage, same credit and license |
| The cliff inspector | [Grantus4504](https://commons.wikimedia.org/wiki/File:Puffin_falls_off_cliff.ogv) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Charles J. Sharp](https://commons.wikimedia.org/wiki/File:Atlantic_puffin_(Fratercula_arctica_arctica)_Flatey.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Table for one | [J Tee](https://commons.wikimedia.org/wiki/File:Red_fox_catches_a_mouse.webm) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [Ray Hennessy](https://commons.wikimedia.org/wiki/File:Red_fox_gazing_in_the_direction_of_the_setting_sun.jpg) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Leaving quietly | [Gail’s Pictures](https://commons.wikimedia.org/wiki/File:Sea_otter._Enhydra_lutris_video.webm) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | [U.S. Fish and Wildlife Service](https://commons.wikimedia.org/wiki/File:Male_sea_otter_preparing_to_eat_a_green_crab.png) · public domain |

The sample editions excerpt and reframe the footage. Photos were resized, and the fox poster was also mirrored and desaturated. The woodcock and puffin editions are released under CC BY-SA 4.0. The fox and otter editions carry their footage's respective CC BY licenses. Each download's credit sheet lists its adaptation license, source media and edits.

The four original music arrangements use acoustic instrument samples recorded for Versilian Studios Chamber Orchestra 2 Community Edition. The bundled score files are available under the project's MIT License. The instrument samples are CC0. [Scores](public/assets/scores) · [Project license](LICENSE) · [Sample library and credits](https://github.com/sgossner/VSCO-2-CE)
