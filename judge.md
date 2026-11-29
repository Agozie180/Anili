# Judge Anili

A puffin inspects a cliff and falls off halfway through its report. The whole film runs 13 seconds. [Watch *The cliff inspector*](docs/the-cliff-inspector.mp4) · [Open its cue sheet](docs/the-cliff-inspector-cue-sheet.pdf)

## Open the screening room

1. [Download the screening room ZIP](https://github.com/Agozie180/Anili/raw/refs/heads/series-studio/docs/screening-room.zip). Extract it and open `index.html` in Chrome. The films, transcripts and PDFs work offline.
2. Under **The shorts**, choose **The cliff inspector**. Open **Transcript and credits** and click **0:07.08**. The film pauses on the first frame that reads “I’ll finish the report downstairs.”
3. Open **Editor’s cue sheet (PDF)** on that watch page. **FRAME 170** shows the same moment. The picture comes from the finished MP4. Beside it, you can see how Hyper Elements fitted the line into the film at 90 px across two lines. **FRAME 215** is the first frame of the closing field note.

## Build it yourself

Use Git and Node.js 20.19 or later. The first install downloads FFmpeg and the renderer. All four source clips, scores and fonts are in the repository.

```sh
git clone --branch series-studio https://github.com/Agozie180/Anili.git
cd Anili
npm ci
npm start
```

Open the address the terminal prints. It usually uses [port 4173](http://127.0.0.1:4173/) and picks a free port if that one is busy. Press Ctrl+C to stop the server.

To check the result, run `npm run verify`. It reads the finished films and PDFs, checks the transcript frame numbers, and compares each printed still with the corresponding decoded video frame.

## Try the template on a different cut

The coastal edition puts the sea otter first and gives a director the lines. It uses the same footage as *Leaving quietly*. To build it, run these commands from the repository.

```sh
npm run build -- examples/shoreline.json
npm run verify -- examples/shoreline.json
node src/serve.mjs
```

Open **The wake test** at the address the server prints. Its transcript and PDF now follow the director’s two lines and a different field note. Run `npm start` after stopping the server to return to the four-film edition.

## Where Hyper Elements does the work

- Typed properties describe the edit and its timed lines. A Hyper Elements `Page` turns those values into the watch page and transcript. [Episode schema](src/catalog.ts) · [Web template](src/anili.tsx)
- A `Canvas` lays out the writing over the footage. `renderImage()` draws each plate, and FFmpeg combines it with the shot and score. [Film renderer](src/film.tsx)
- `layoutImage()` measures the lettering on that same Canvas. A Hyper Elements `Document` pairs those measurements with stills decoded from the finished film. `renderPdf()` produces the printable cue sheet. [Cue-sheet renderer](src/cue-sheet.tsx)
