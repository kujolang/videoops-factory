# Interactive VideoOps Factory tour

Follow a Software Factory campaign from brief to review. The 38-second film zooms into the real Factory Floor, shows its landscape and portrait candidates, and explains why both await review.

[Open the interactive player](tour/index.html) from a checkout in your browser. Choose a chapter or click a timestamp in the transcript to jump to it. Turn on English captions with **Captions**. The player works offline.

[Download the 1080p MP4](tour/videoops-factory-tour.mp4) for linear playback.

## Production notes

The film and player use [shared brand tokens](tour/film/assets/brand.css) for Departure Mono and the paper, ink, and neutral grays of the [kujolang.ai light theme](https://kujolang.ai/).

The film uses recorded Factory Floor screens and stills from the [landscape](examples/software-factory-launch/draft.mp4) and [portrait](examples/software-factory-social/draft.mp4) candidates. The review screen shows the [first portrait run](examples/software-factory-social-first-attempt/run.json). Both portrait runs await playback review.

The narration is the existing ElevenLabs Siren v4 take from the [narrated demo](MEDIA-PROVENANCE.md). Its transcript appears in the player. Caption timings were set against the reused recording. The original score and transition effects were synthesized locally with [score.py](tour/score.py).

The canonical VideoOps Production workflow initialized the tour workspace. VideoOps Factory coordinated and rendered a technically checked silent scaffold using the same recorded Factory Floor screens. The voiced edit and interactive player use the separate HyperFrames composition below.

## Edit and render

The [HyperFrames composition](tour/film/index.html) uses Motion 14.14.0 easing in a paused GSAP timeline. The player uses the pre-rendered MP4 so viewers can seek without running the authoring tools. To rebuild after an edit, run these commands from the checkout.

```sh
npm ci
npx hyperframes preview docs/tour/film
npx hyperframes check docs/tour/film --json
npx hyperframes render docs/tour/film --output docs/tour/videoops-factory-tour.mp4 --fps 30 --quality high --keyframe-interval 1 --strict
```

The Motion easing bundle includes its [MIT license](tour/film/assets/Motion-LICENSE.md). GSAP 3.14.2 retains its upstream standard license notice.

## Verification

The 1080p candidate contains 1,140 frames at 30 fps and six chapters. HyperFrames passed its browser, layout and contrast checks. The light-theme render resumed from seven validated segments after a storage interruption. Its audio matches the earlier tour byte for byte. The delivered MP4 passed full decode. Chrome playback, chapter seeking, transcript seeking, and captions passed at desktop and phone viewport widths.

An independent critic inspected 14 frames across all six chapters and key transitions. Full-motion and listening review remain pending. The candidate SHA-256 is `417629f6aa0a0921d76326127b0127248b5a1d076fd3bbe56d1e2125d8452898`.
