# Anili

Anili makes short wildlife comedies from real footage. An American woodcock gets a step-count notification. It rocks back and forth to a plucked bass, then looks down at the leaf where it started. Each film pairs an animal's movement with an original score and ends with a sourced field note.

| Watch or download the finished MP4 | Run time | Publishing credits |
| --- | --- | --- |
| [Ten thousand steps](docs/ten-thousand-steps.mp4) · American woodcock | 0:15 | [Credits](docs/ten-thousand-steps-credits.txt) |
| [The cliff inspector](docs/the-cliff-inspector.mp4) · Atlantic puffin | 0:13 | [Credits](docs/the-cliff-inspector-credits.txt) |
| [Table for one](docs/table-for-one.mp4) · Red fox | 0:16 | [Credits](docs/table-for-one-credits.txt) |
| [Leaving quietly](docs/leaving-quietly.mp4) · Sea otter | 0:14 | [Credits](docs/leaving-quietly-credits.txt) |

![Anili series page with the featured American woodcock and the short-film catalog](docs/preview.webp)

## Run the series

Use Node.js 20.19 or newer. The install fetches the platform media binaries.

```sh
npm ci
npm start
```

Open [the local series](http://127.0.0.1:4173/). The first build encodes the films. Subsequent builds reuse matching exports. To publish, run `npm run build` and upload the contents of `dist/` to a static host. Episode links also work under a site subdirectory.

## What you get

| Output | Use |
| --- | --- |
| `dist/films/<slug>.mp4` | A 1080 × 1920, 24 fps H.264 film with the on-screen writing, the original audio or chosen score, and a closing field note that names its source. |
| `dist/films/<slug>-credits.txt` | Copy for a post, including footage and image attribution, licenses, edits and the field-note source. Credits also appear in the MP4 metadata. |
| `dist/watch/<slug>.html` | A direct episode link with native playback, transcript, source links, film download and the next episode. Viewers can opt into continuous play. |
| `dist/index.html` | The series cover, film catalog and field notes. |

## Make an episode

1. Copy [the series file](episodes.json) or [the two-film coastal edition](examples/shoreline.json). Place your MP4 in `public/assets/`.
2. Set the series name and introduction. Put the lead episode in `featured`. Use `episodes` for the rest in screening order, or an empty array for a single film.
3. Give the episode a unique slug, title, teaser, common and scientific names, habitat, source runtime in whole seconds, wildlife fact and source URL. Set `video` to its path relative to `public/`. Use `factSourceLabel` for the publisher's name on the end card and `videoDescription` for the transcript.
4. Set the in-point, out-point and lines. In-points and out-points use **source seconds**. Cue times use **seconds from the start of the cut**. A source can run up to 90 seconds. The renderer adds time after the action to read the field note.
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

## How Hyper Elements makes the film

The [episode schema](src/catalog.ts) defines the series, edit points, crop, cues, field note and credits with typed Hyper Elements properties. The [film renderer](src/film.tsx) lays out every beat and field note with Hyper Elements `Canvas`, `Column`, `Heading` and `Text`. It renders these frames to PNG with `renderImage()`. FFmpeg composites them onto the real footage at the authored times and creates the finished MP4.

The [web template](src/anili.tsx) uses `template()` and `render()` to generate the series and episode pages from the same records. The build checks the media and timings before replacing the previous release. Run `npm run check` and `npm test` to check the types and exercise the publishing workflow. With a built edition and Google Chrome installed, `npm run test:browser` checks card activation, playback and episode navigation at phone and desktop widths.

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
