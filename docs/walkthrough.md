# Anili walkthrough

[Watch the film](walkthrough.mp4) · [Open the same series offline](screening-room.zip)

| Time | Picture and sound |
| --- | --- |
| 0:00 | An American woodcock rocks beside a leaf. A watch chimes and an upright bass shuffles. Three lines appear in the finished film. “My watch just buzzed.” “Ten thousand steps.” “I started at that leaf.” The closing card names Audubon as the source for the note about its bill. |
| 0:15 | A Chrome recording opens the woodcock episode, expands **Transcript and credits** and selects **0:07.33**. The video pauses on the first frame of “I started at that leaf.” |
| 0:30 | Two rendered editions of the same otter recording play side by side. In *Leaving quietly* the otter asks who drew the arrow in the water. In *The wake test*, a director asks for a straight line and gets a V. The coastal script schedules its reply at 5.2 seconds. |
| 0:45 | A bassoon accompanies *The cliff inspector*. The puffin steps off the edge as its assessment falls apart. The graphics for the title, each joke and the sourced field note come from Hyper Elements Canvas. FFmpeg composites those graphics over the recorded action. |
| 0:58 | A copy of the coastal edition adds “Give this line its own frame” at 5.201 seconds. Both that line and the preceding one would start on frame 125 in the 24 fps film. |
| 1:05 | The real build exits with status 1 and identifies the conflicting frame. The SHA-256 digest of the published otter film starts with `b80d421ba09d7da2b4f0d98d` before and after the rejected edit. The watch page also retains its digest. |
| 1:13 | The fox listens for lunch while piano and bass trade phrases. Run `npm ci` and `npm start` to build your own series. The example editions supply the footage, music and writing. |

## Reproduce the timing check

1. Run `npm run build -- examples/shoreline.json` after installing the dependencies. Play `dist/films/sea-otter.mp4`.
2. Copy `examples/shoreline.json` to `examples/timing-check.json`. At the end of the featured otter's `comedyCues` array, add the object below after the existing 5.2-second line.
3. Run `npm run build -- examples/timing-check.json`. The error identifies frame 125. The previously built coastal film still plays. The automated regression uses a short test film, decodes the pixels on frames 12 and 13, and checks that a rejected edit preserves the file. [Test](../test/build.test.mjs)

~~~json
{ "at": 5.201, "speaker": "Director", "text": "Give this line its own frame." }
~~~

## Credits

Anili edited this walkthrough from the finished films, a Chrome screen recording and the captured result of the rejected build. The demonstration uses the original series scores and adds music under the screen recording. Text and pictures from the episodes have been reframed for the landscape edit. The walkthrough is distributed under CC BY-SA 4.0. The MP4 also contains the detailed source credits. [Walkthrough license](https://creativecommons.org/licenses/by-sa/4.0/)

| Work used | Credit record |
| --- | --- |
| Woodcock footage and still by Rhododendrites. Music by Anili. | [Ten thousand steps](ten-thousand-steps-credits.txt) |
| Puffin footage by Grantus4504. Still by Charles J. Sharp. Music by Anili. | [The cliff inspector](the-cliff-inspector-credits.txt) |
| Fox footage by J Tee. Still by Ray Hennessy. Music by Anili. | [Table for one](table-for-one-credits.txt) |
| Otter footage by Gail’s Pictures. The original edition uses a U.S. Fish and Wildlife Service still and Anili's score. The coastal edition uses a still extracted from Gail’s Pictures' recording under CC BY 2.0. | [Leaving quietly](leaving-quietly-credits.txt) · [Coastal edition and field-note source](../examples/shoreline.json) |
