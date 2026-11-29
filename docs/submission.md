# [Challenge Submission] Anili · Wildlife comedy, timed to the frame

## Which challenge are you entering?

Hyper Elements Template Challenge (November 2026)

## Project name

Anili

## Project description

Anili is a reusable template for cutting real animal footage into short comedies. A woodcock's step counter congratulates it for rocking beside the same leaf. A puffin's safety inspection goes downhill with its bassoon accompaniment. Each film closes with a wildlife fact and the name of its source.

A creator edits one JSON file to change the shot, crop, music and timing. Anili builds a portrait MP4, a watch page with a transcript that jumps to each line, and publication credits. The second edition recuts the same sea otter footage into a different joke. [Walkthrough](https://github.com/Agozie180/Anili/blob/series-studio/docs/walkthrough.mp4?raw=true) · [Download the screening room](https://github.com/Agozie180/Anili/blob/series-studio/docs/screening-room.zip?raw=true)

## Public GitHub repository URL

https://github.com/Agozie180/Anili/tree/series-studio

## How did you use Hyper Elements?

Hyper Elements typed properties describe the editable episode. Each comedy beat and final field note is a Hyper Elements Canvas rendered with `renderImage()`. FFmpeg composites those graphics onto the original footage. The same frame timeline feeds the Hyper Elements Page template, so a timecode in the transcript links to the frame where its line begins. A regression test decodes the MP4 and checks the actual pixels across that boundary.

## Live preview URL (optional)

Leave this field empty unless a public site has been deployed and tested.

## Submission confirmation

The form asks the entrant to confirm the official repository star, public visibility of the complete source and README, and compliance with the selected challenge. Check the live repository visibility when submitting. The deadline is November 29, 2026 at 23:59 UTC. [Entry form](https://github.com/hyper-elements/hyper-elements/discussions/new?category=challenge-submissions) · [Official FAQ](https://unlayer.notion.site/Hyper-Elements-Template-Challenge-FAQ-4170ceb4c8e180ddb512d69e3792585d)
