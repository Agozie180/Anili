# Anili

Anili is a reusable wildlife-comedy web template. Every short pairs a punchline with a sourced fact about the animal. The demo features a red fox, a sea otter, and an Atlantic puffin.

![Anili desktop preview showing the featured red fox and two more wildlife shorts](docs/preview.webp)

## Run locally

Use Node.js 20.19 or newer.

```sh
npm ci
npm start
```

Open `http://127.0.0.1:4173`. The preview includes all three clips, posters, and fonts. Run `npm run build` to generate a static site in `dist/`, `npm run check` to type-check the project, or `npm test` to verify the build and rebuild behavior.

## Make it your own

Edit [episodes.json](episodes.json) to change the series copy, the featured clip, or the episode list. Put MP4s and poster images under `public/` and reference them with paths relative to that directory, such as `assets/my-short.mp4`.

Each episode has a unique slug, a title, animal names, a habitat label, a runtime in seconds, a comedy caption, a fact and source link, and credits for the clip and poster. The catalog accepts one to six additional shorts alongside the featured episode. Add a `videoDescription` to describe the action and, if your clip has speech or meaningful sounds, point `captionFile` to an English WebVTT file in `public/`.

To use a separate values file, run `npm run build -- path/to/values.json`. Each build replaces the generated `dist/` folder and includes only the media referenced by that values file. To preview an alternate build, run `node src/serve.mjs` after building it.

## Hyper Elements implementation

[The template](src/anili.tsx) uses `template()` from `@hyper-elements/react/template` and required, typed fields from `prop`. Its render function builds the masthead, featured story, episode grid, and field notes from `Page`, `Section`, `Row`, `Column`, `Heading`, `Text`, `Image`, and `Button`. The build validates the values and uses Hyper Elements' `render()` to generate the HTML.

The template uses Hyper Elements' `Html` component for a native video dialog, which plays local MP4s. A small browser script adds playback and focus handling. The playback links also open the MP4s directly when JavaScript is disabled.

## License

Anili's source code is available under the [MIT License](LICENSE). The bundled wildlife media and fonts are covered by the licenses listed in Media credits.

## Media credits

The demo footage is presented without audio and re-encoded as MP4. The fox and otter clips are excerpts. The poster images were resized and encoded as WebP, and the fox poster was mirrored and slightly desaturated. Each asset retains its listed license.

| Episode | Footage | Poster |
| --- | --- | --- |
| The pounce | [J Tee](https://commons.wikimedia.org/wiki/File:Red_fox_catches_a_mouse.webm), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [Ray Hennessy](https://commons.wikimedia.org/wiki/File:Red_fox_gazing_in_the_direction_of_the_setting_sun.jpg), [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Going with the float | [Gail’s Pictures](https://commons.wikimedia.org/wiki/File:Sea_otter._Enhydra_lutris_video.webm), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | [U.S. Fish and Wildlife Service](https://commons.wikimedia.org/wiki/File:Male_sea_otter_preparing_to_eat_a_green_crab.png), public domain |
| A graceful exit | [Grantus4504](https://commons.wikimedia.org/wiki/File:Puffin_falls_off_cliff.ogv), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | [Charles J. Sharp](https://commons.wikimedia.org/wiki/File:Atlantic_puffin_(Fratercula_arctica_arctica)_Flatey.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

Instrument Sans and Instrument Serif ship under the SIL Open Font License. The license texts are in [public/assets](public/assets).
