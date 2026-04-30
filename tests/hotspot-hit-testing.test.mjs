import test from 'node:test';
import assert from 'node:assert/strict';

import {
  toRelativePoint,
  findHotspotAtRelativePoint,
  findNearestHotspotInPixels,
} from '../components/Interaction/hit-testing.mjs';

const rect = {
  left: 100,
  top: 50,
  width: 1000,
  height: 800,
};

const hotspots = [
  {
    id: 'path_a',
    type: 'choice_a',
    x: 0.25,
    y: 0.4,
    width: 0.2,
    height: 0.3,
  },
  {
    id: 'path_b',
    type: 'choice_b',
    x: 0.6,
    y: 0.35,
    width: 0.18,
    height: 0.25,
  },
];

test('pixel clicks are normalized before hotspot hit testing', () => {
  const point = toRelativePoint(360, 430, rect);
  const hotspot = findHotspotAtRelativePoint(point.x, point.y, hotspots);

  assert.equal(hotspot?.id, 'path_a');
});

test('distant clicks do not trigger the nearest hotspot gap path', () => {
  const hotspot = findNearestHotspotInPixels(30, 30, hotspots, rect, 50);

  assert.equal(hotspot, null);
});
