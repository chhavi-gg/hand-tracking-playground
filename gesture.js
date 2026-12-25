// Landmark numbers come from the MediaPipe hand model.
export const WRIST = 0, THUMB_TIP = 4, INDEX_TIP = 8, MIDDLE_BASE = 9;

const distance = (a, b, aspect) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);

// Pinch size is measured against the palm, so it works near and far from the camera.
// Starting needs a tighter pinch than continuing, which stops the line from flickering.
export function isPinching(hand, wasPinching, aspect = 4 / 3) {
  const palm = distance(hand[WRIST], hand[MIDDLE_BASE], aspect);
  if (!palm) return false;
  const gap = distance(hand[THUMB_TIP], hand[INDEX_TIP], aspect) / palm;
  return gap < (wasPinching ? 0.4 : 0.28);
}

export function pinchPoint(hand) {
  return { x: (hand[THUMB_TIP].x + hand[INDEX_TIP].x) / 2, y: (hand[THUMB_TIP].y + hand[INDEX_TIP].y) / 2 };
}
