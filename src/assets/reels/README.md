# Reels

Each reel appears as a floating card in the hero. A reel can be:

- a video, e.g. `reel-1.mp4` (plays muted, looping, no sound), and/or
- an image, e.g. `reel-1.jpg` (used as the poster while the video loads, or on its own).

Rules:

- Use the same base name for a video and its poster.
- Cards are ordered alphabetically. With more than 4 reels they rotate automatically.
- Keep each video short (5-10s) and small (under 3 MB). Portrait 540 px wide works best.
- To make a card open the original reel, add its link in `src/media.js` under `REEL_LINKS`.
- To set a card title, use `REEL_TITLES` in `src/media.js`.

Compress with ffmpeg (removes audio too):

```
ffmpeg -i in.mp4 -t 8 -vf scale=540:-2 -an -c:v libx264 -crf 28 -preset slow -movflags +faststart src/assets/reels/reel-1.mp4
ffmpeg -i in.mp4 -frames:v 1 -vf scale=540:-2 src/assets/reels/reel-1.jpg
```
