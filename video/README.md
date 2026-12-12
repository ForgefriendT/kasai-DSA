# Explainer video (source)

The narrated explainer video is generated from code, so it always matches the project:

| File | What it is |
|---|---|
| `scenes.js` | The narration (what is said) and the animation of every chapter |
| `draw.js` | Small canvas drawing toolkit (tiles, arrows, subtitles) |
| `engine.html` | Draws any moment of the video. Open it in a browser for a silent preview (`engine.html?t=300` jumps to 5:00) |
| `render.js` | Speaks the narration with Piper (offline text-to-speech), renders 24 frames per second and encodes the MP4 plus one file per chapter |

All arrays shown in the video are computed live by `web/js/algorithms.js`, the same code the web demo uses.

Rebuild (needs Playwright, ffmpeg and [Piper](https://github.com/rhasspy/piper) with the `en-us-lessac-medium` voice):

```bash
PIPER=/path/to/piper VOICE=/path/to/en-us-lessac-medium.onnx node video/render.js video/out
```
