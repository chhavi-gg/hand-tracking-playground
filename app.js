import { FilesetResolver, HandLandmarker, DrawingUtils } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
import { isPinching, pinchPoint } from './gesture.js';

const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';

const $ = (id) => document.getElementById(id);
const video = $('video'), drawing = $('drawing'), handLayer = $('hand'), status = $('status');
const pen = drawing.getContext('2d'), overlay = handLayer.getContext('2d');
let tracker, last = null, lastTime = -1;

$('clear').onclick = () => pen.clearRect(0, 0, drawing.width, drawing.height);

$('start').onclick = async () => {
  $('start').disabled = true;
  try {
    status.textContent = 'Asking for the camera…';
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
    await video.play();
    status.textContent = 'Loading the hand model (about 8 MB)…';
    const files = await FilesetResolver.forVisionTasks(WASM);
    tracker = await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL },
      runningMode: 'VIDEO',
      numHands: 1
    });
    for (const c of [drawing, handLayer]) { c.width = video.videoWidth; c.height = video.videoHeight; }
    $('start').hidden = true;
    loop();
  } catch (error) {
    console.error(error);
    video.srcObject?.getTracks().forEach((track) => track.stop());
    status.textContent = error.name === 'NotAllowedError'
      ? 'Camera access was blocked. Allow it in your browser settings and try again.'
      : `Could not start: ${error.message}`;
    $('start').disabled = false;
  }
};

function loop() {
  if (video.currentTime !== lastTime) {
    lastTime = video.currentTime;
    update(tracker.detectForVideo(video, performance.now()).landmarks[0]);
  }
  requestAnimationFrame(loop);
}

function update(hand) {
  overlay.clearRect(0, 0, handLayer.width, handLayer.height);
  if (!hand) {
    last = null;
    status.textContent = 'Show one hand to the camera.';
    return;
  }
  if ($('bones').checked) {
    const draw = new DrawingUtils(overlay);
    draw.drawConnectors(hand, HandLandmarker.HAND_CONNECTIONS, { color: '#ffffff', lineWidth: 2 });
    draw.drawLandmarks(hand, { color: '#ff6b6b', radius: 3 });
  }
  if (!isPinching(hand, last !== null, video.videoWidth / video.videoHeight)) {
    last = null;
    status.textContent = 'Hand found. Pinch to draw.';
    return;
  }
  const p = pinchPoint(hand);
  const point = { x: p.x * drawing.width, y: p.y * drawing.height };
  const from = last ?? point;
  pen.strokeStyle = '#ffd43b';
  pen.lineWidth = 6;
  pen.lineCap = 'round';
  pen.beginPath();
  pen.moveTo(from.x, from.y);
  pen.lineTo(point.x, point.y);
  pen.stroke();
  last = point;
  status.textContent = 'Drawing.';
}
