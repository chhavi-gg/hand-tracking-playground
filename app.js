import { isPinching, pinchPoint } from './gesture.js';
import { drawPiece, redraw, smooth } from './strokes.js';

const PACKAGE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const COLORS = { Coral: '#ff5a36', Amber: '#ffb703', Green: '#1fa971', Blue: '#2f6bff', Pink: '#e0409a', Eraser: null };

const $ = (id) => document.getElementById(id);
const stage = $('stage'), video = $('video'), status = $('status');
const pen = $('drawing').getContext('2d'), overlay = $('hands').getContext('2d');
const strokes = [];
const hands = new Map(); // one entry per hand on camera: { stroke, point, pinching, missed }
let color = COLORS.Coral;

// ---- Drawing. The mouse and the hands both use these. ----

function begin(point) {
  const stroke = { color, size: +$('size').value, copies: +$('copies').value, points: [point] };
  strokes.push(stroke);
  stage.classList.add('used');
  drawPiece(pen, stroke);
  return stroke;
}

function extend(stroke, point) {
  stroke.points.push(point);
  drawPiece(pen, stroke);
}

function resize(aspect) {
  stage.style.aspectRatio = aspect;
  for (const canvas of [pen.canvas, overlay.canvas]) {
    canvas.width = 1280;
    canvas.height = Math.round(1280 / aspect);
  }
  redraw(pen, strokes);
}

// ---- Buttons ----

for (const [name, value] of Object.entries(COLORS)) {
  const button = document.createElement('button');
  button.title = name;
  button.setAttribute('aria-label', name);
  button.setAttribute('aria-pressed', value === color);
  button.style.setProperty('--c', value);
  if (!value) button.className = 'eraser';
  button.onclick = () => {
    color = value;
    for (const other of $('tools').children) other.setAttribute('aria-pressed', other === button);
  };
  $('tools').append(button);
}

// Undo and clear also let go of any line still being drawn.
function edit(change) {
  for (const hand of hands.values()) hand.stroke = null;
  mouseStroke = null;
  change();
  stage.classList.toggle('used', strokes.length > 0);
  redraw(pen, strokes);
}
$('undo').onclick = () => edit(() => strokes.pop());
$('clear').onclick = () => edit(() => { strokes.length = 0; });

$('save').onclick = () => {
  const picture = document.createElement('canvas');
  picture.width = pen.canvas.width;
  picture.height = pen.canvas.height;
  const ink = picture.getContext('2d');
  ink.fillStyle = '#fffdf8';
  ink.fillRect(0, 0, picture.width, picture.height);
  ink.drawImage(pen.canvas, 0, 0);
  picture.toBlob((blob) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'air-drawing.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
};

// ---- Mouse, pen or finger ----

let mouseStroke = null;
const fromMouse = (event) => {
  const box = pen.canvas.getBoundingClientRect();
  return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
};
pen.canvas.onpointerdown = (event) => {
  if (!event.isPrimary) return;
  pen.canvas.setPointerCapture(event.pointerId);
  mouseStroke = begin(fromMouse(event));
};
pen.canvas.onpointermove = (event) => {
  if (mouseStroke && event.isPrimary) extend(mouseStroke, fromMouse(event));
};
pen.canvas.onpointerup = pen.canvas.onpointercancel = () => { mouseStroke = null; };

// ---- Hands ----

$('start').onclick = async () => {
  $('start').disabled = true;
  try {
    status.textContent = 'Asking for the camera…';
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
    await video.play();
    status.textContent = 'Loading the hand model (about 8 MB)…';
    const { FilesetResolver, HandLandmarker } = await import(`${PACKAGE}/vision_bundle.mjs`);
    const tracker = await HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(`${PACKAGE}/wasm`), {
      baseOptions: { modelAssetPath: MODEL },
      runningMode: 'VIDEO',
      numHands: 2
    });
    resize(video.videoWidth / video.videoHeight);
    stage.classList.add('camera');
    $('start').hidden = true;
    $('pointsLabel').hidden = false;
    watch(tracker, HandLandmarker.HAND_CONNECTIONS);
  } catch (error) {
    console.error(error);
    video.srcObject?.getTracks().forEach((track) => track.stop());
    status.textContent = {
      NotAllowedError: 'Camera access was blocked. Allow it in your browser settings and try again. You can still draw with a mouse or finger.',
      NotFoundError: 'No camera found. You can still draw with a mouse or finger.'
    }[error.name] ?? `Could not start: ${error.message}`;
    $('start').disabled = false;
  }
};

function watch(tracker, connections) {
  let lastTime = -1;
  (function frame() {
    if (video.currentTime !== lastTime) {
      lastTime = video.currentTime;
      const found = tracker.detectForVideo(video, performance.now());
      overlay.clearRect(0, 0, overlay.canvas.width, overlay.canvas.height);
      const seen = new Set();
      found.landmarks.forEach((points, i) => {
        // "Left" or "Right" tells us which hand it was in the last frame.
        let name = found.handednesses[i][0].categoryName;
        if (seen.has(name)) name += ' 2';
        seen.add(name);
        // The video is mirrored on screen, so mirror the points to match.
        follow(name, points.map((p) => ({ x: 1 - p.x, y: p.y })), connections);
      });
      for (const [name, hand] of hands) {
        // A hand can vanish for a frame or two. Only let go after five.
        if (!seen.has(name) && ++hand.missed > 5) hands.delete(name);
      }
      const drawing = [...hands.values()].some((hand) => hand.stroke);
      status.textContent = !hands.size ? 'Show your hands to the camera.'
        : drawing ? 'Drawing. Open your fingers to stop.'
        : 'Pinch to draw. Pinch a colour to pick it.';
    }
    requestAnimationFrame(frame);
  })();
}

function follow(name, points, connections) {
  const hand = hands.get(name) ?? { stroke: null, point: null, pinching: false };
  hands.set(name, hand);
  hand.missed = 0;
  hand.point = smooth(hand.point, pinchPoint(points));
  const pinching = isPinching(points, hand.pinching, overlay.canvas.width / overlay.canvas.height);

  if (pinching && !hand.pinching) {
    const button = buttonAt(hand.point);
    if (button) button.click();
    else hand.stroke = begin(hand.point);
  } else if (pinching && hand.stroke) {
    extend(hand.stroke, hand.point);
  } else if (!pinching) {
    hand.stroke = null;
  }
  hand.pinching = pinching;
  if ($('points').checked) drawHand(points, connections);
  drawCursor(hand);
}

// The colour button under a pinch, if there is one.
function buttonAt(point) {
  const box = stage.getBoundingClientRect();
  const x = box.left + point.x * box.width, y = box.top + point.y * box.height;
  return [...$('tools').children].find((button) => {
    const b = button.getBoundingClientRect();
    return x > b.left - 8 && x < b.right + 8 && y > b.top - 5 && y < b.bottom + 5;
  });
}

function drawHand(points, connections) {
  const { width, height } = overlay.canvas;
  overlay.strokeStyle = '#ffffffb0';
  overlay.lineWidth = 3;
  overlay.beginPath();
  for (const { start, end } of connections) {
    overlay.moveTo(points[start].x * width, points[start].y * height);
    overlay.lineTo(points[end].x * width, points[end].y * height);
  }
  overlay.stroke();
  overlay.fillStyle = '#fff';
  for (const p of points) {
    overlay.beginPath();
    overlay.arc(p.x * width, p.y * height, 5, 0, 7);
    overlay.fill();
  }
}

// A ring where the line will start. It fills in while you pinch.
function drawCursor({ point, pinching }) {
  overlay.beginPath();
  overlay.arc(point.x * overlay.canvas.width, point.y * overlay.canvas.height, Math.max(12, $('size').value * (color ? 0.8 : 1.5)), 0, 7);
  overlay.lineWidth = 4;
  overlay.strokeStyle = '#fff';
  overlay.fillStyle = color ?? '#ffffff80';
  if (pinching) overlay.fill();
  overlay.stroke();
}

resize(innerWidth < innerHeight ? 3 / 4 : 4 / 3);
