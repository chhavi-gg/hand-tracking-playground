# Hand Tracking Playground

Draw in the air with your hand. A small AI model finds 21 points on your hand through the webcam, and pinching your thumb and first finger draws a line.

**[Open the live demo](https://chhavi-gg.github.io/hand-tracking-playground/)** and press Start camera. The picture is processed on your device and is not uploaded.

![The page, ready to start the camera](docs/page.jpg)

## How it works

![The 21 points on a hand, and how a pinch is measured](docs/hand-points.svg)

1. The browser opens your camera.
2. [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) returns 21 points for each frame.
3. `gesture.js` compares the gap between two fingertips with the size of your palm.
4. A small gap counts as a pinch, and `app.js` draws from the last point to the new one.

**Why divide by the palm?** A pinch 60 cm away looks smaller than one at 30 cm. Dividing by the size of your palm cancels the distance.

**Why two limits?** With a single limit, a hand resting near it would flicker between drawing and not drawing. Starting is strict and stopping is loose, so lines stay whole.

## The files

| File | What it does |
| --- | --- |
| [gesture.js](gesture.js) | Decides what a pinch is. Start reading here |
| [app.js](app.js) | Camera, model and drawing |
| [index.html](index.html), [style.css](style.css) | The page |

## Run it on your laptop

```bash
git clone https://github.com/chhavi-gg/hand-tracking-playground.git
cd hand-tracking-playground
python -m http.server 8000
```

Open `http://localhost:8000`. There is nothing to install, but you need the internet the first time to load the model.

## Things to try

- **Easy:** change the colour and thickness of the line.
- **Medium:** pick a colour by holding up a different number of fingers.
- **Harder:** erase with an open palm, or move a 3D object instead of drawing.

## When it does not work

| Problem | Try |
| --- | --- |
| The camera does not start | Allow it in the browser, and use `localhost` or `https` |
| It loses your hand | Face a light and keep your whole hand in view |
| The line breaks while drawing | Raise `0.4` a little in `gesture.js` |

## Licence

MIT. See [LICENSE](LICENSE).
