# Hand Tracking Playground

Draw in the air with your hands. A small AI model finds 21 points on each hand through the webcam. Pinch your thumb and first finger to draw, and pinch a colour to pick it up.

**[Open the live demo](https://chhavi-gg.github.io/hand-tracking-playground/)**. No camera? Draw with a mouse or finger instead.

![A flower drawn with the twelve-way pattern](docs/page.jpg)

| Before you start | |
| --- | --- |
| **Who it's for** | Anyone with a webcam. Good for a class or a workshop |
| **Know first** | Nothing to try it. JavaScript to change it |
| **Why it matters** | Your hands are the controller, so there is nothing to hold and little to explain |
| **At the end** | You understand how a computer finds a hand and knows that you are pinching |
| **Time and cost** | 2 minutes to try, an evening to change. Free |

## What you can do

| Do this | And this happens |
| --- | --- |
| Pinch and move | Draws a line. Both hands work at once |
| Pinch on a colour or the eraser | Picks it, without touching the screen |
| Choose a pattern | Repeats every line as a mirror image, or six or twelve times around the centre |
| Undo, Clear, Save picture | Save gives you a PNG of the drawing, without the camera picture |

The camera picture is processed on your device and is not uploaded.

## Three ideas to try

- **Easy:** Add a colour to the `COLORS` list in `app.js`.
- **Medium:** Make lines thicker when your hand is closer to the camera.
- **Harder:** Erase with an open palm, or move a 3D object instead of drawing.

## Where this is used at work

Touch-free screens, sign-language research and headset apps all start with finding the hand.

## Next step

See the 25 points a headset finds in [WebXR Lessons](https://github.com/chhavi-gg/webxr-lessons), lesson 4, or see the whole route in [the AR/VR path](https://github.com/chhavi-gg/xr-developer-roadmap).

## How it works

![Camera, 21 points, check for a pinch, then draw](docs/how.jpg)

![The 21 points on a hand, and how a pinch is measured](docs/hand-points.svg)

1. The browser opens your camera.
2. [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) returns 21 points for each frame.
3. `gesture.js` compares the gap between two fingertips with the size of your palm.
4. A small gap counts as a pinch. If it starts on a colour, that colour is picked. Anywhere else, it starts a line.
5. `strokes.js` smooths the line, then repeats it for the pattern you chose.

**Why divide by the palm?** A pinch 60 cm away looks smaller than one at 30 cm. Dividing by the size of your palm cancels the distance.

**Why two limits?** With a single limit, a hand resting near it would flicker between drawing and not drawing. Starting is strict and stopping is loose, so lines stay whole.

**What if the camera loses your hand?** It often does for a frame or two. The line is kept for five missing frames before it ends.

## The files

| File | What it does |
| --- | --- |
| [gesture.js](gesture.js) | Decides what a pinch is. Start reading here |
| [strokes.js](strokes.js) | Smooths, repeats and draws the lines |
| [app.js](app.js) | Camera, model, mouse and buttons |
| [index.html](index.html), [style.css](style.css) | The page |
| [test/](test/drawing.test.mjs) | Checks for the pinch and the patterns. Run `node --test` |

## Run it on your laptop

```bash
git clone https://github.com/chhavi-gg/hand-tracking-playground.git
cd hand-tracking-playground
python -m http.server 8000
```

Open `http://localhost:8000`. There is nothing to install, but you need the internet the first time to load the model.

## When it does not work

| Problem | Try |
| --- | --- |
| The camera does not start | Allow it in the browser, and use `localhost` or `https` |
| It loses your hand | Face a light and keep your whole hand in view |
| The line breaks while drawing | Raise `0.4` a little in `gesture.js` |

## Licence

MIT. See [LICENSE](LICENSE).
