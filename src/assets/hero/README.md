# Hero character assets

The hero scrubs her through these files using the cursor position INSIDE the hero.
Cursor far left -> first frame (she looks LEFT). Centre -> middle frame (front-facing). Far right -> last frame.
A small dead zone around the centre keeps her facing front.

Pick ONE option:

1. Frames (best quality, recommended): frame-000.webp ... frame-NNN.webp, ordered left -> right.
2. One video: look.mp4 (or look.webm) whose timeline goes: looking LEFT -> front -> looking RIGHT.
3. Nothing: the built-in SVG character is shown.

The clip must really contain the head/eye sweep. A clip where she only glances one way cannot be turned into a left/right look.
Up/down is a subtle vertical shift on top of the horizontal animation (add more frames if you want a true look-up/down).

Generate assets from your clip:

  bash scripts/make-hero-assets.sh frames path/to/sweep.mp4     # -> src/assets/hero/frame-*.webp
  bash scripts/make-hero-assets.sh video  path/to/sweep.mp4     # -> src/assets/hero/look.mp4 (all-intra, scrub friendly)

Requires ffmpeg. Remove old files in this folder first if you switch options.
