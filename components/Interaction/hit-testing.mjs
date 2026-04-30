/**
 * Normalize a viewport click/move position into the interaction layer's 0..1 coordinate space.
 *
 * @param {number} clientX
 * @param {number} clientY
 * @param {{ left: number; top: number; width: number; height: number }} rect
 */
export function toRelativePoint(clientX, clientY, rect) {
  if (!rect.width || !rect.height) {
    return { x: 0, y: 0 };
  }

  return {
    x: (clientX - rect.left) / rect.width,
    y: (clientY - rect.top) / rect.height,
  };
}

/**
 * @param {number} pointX
 * @param {number} pointY
 * @param {{ x: number; y: number; width: number; height: number }} hotspot
 */
export function isPointInHotspot(pointX, pointY, hotspot) {
  return (
    pointX >= hotspot.x &&
    pointX <= hotspot.x + hotspot.width &&
    pointY >= hotspot.y &&
    pointY <= hotspot.y + hotspot.height
  );
}

/**
 * @param {number} pointX
 * @param {number} pointY
 * @param {Array<{ id: string; x: number; y: number; width: number; height: number }>} hotspots
 */
export function findHotspotAtRelativePoint(pointX, pointY, hotspots) {
  for (let index = hotspots.length - 1; index >= 0; index -= 1) {
    if (isPointInHotspot(pointX, pointY, hotspots[index])) {
      return hotspots[index];
    }
  }

  return null;
}

/**
 * @param {number} pointX
 * @param {number} pointY
 * @param {Array<{ id: string; x: number; y: number; width: number; height: number }>} hotspots
 * @param {{ width: number; height: number }} rect
 * @param {number} maxDistancePx
 */
export function findNearestHotspotInPixels(pointX, pointY, hotspots, rect, maxDistancePx = 50) {
  let nearest = null;
  let minDistance = Infinity;

  hotspots.forEach((hotspot) => {
    const centerX = (hotspot.x + hotspot.width / 2) * rect.width;
    const centerY = (hotspot.y + hotspot.height / 2) * rect.height;
    const distance = Math.hypot(pointX - centerX, pointY - centerY);

    if (distance < minDistance) {
      minDistance = distance;
      nearest = hotspot;
    }
  });

  return minDistance < maxDistancePx ? nearest : null;
}
