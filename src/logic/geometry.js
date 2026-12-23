export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function distToSegment(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSq = dx * dx + dy * dy;
  if (lengthSq === 0) return dist(p, a);
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq, 0, 1);
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

export function polylineLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += dist(points[i - 1], points[i]);
  return total;
}

export function resampleByArcLength(points, count) {
  if (count < 2) return [points[0]];
  const total = polylineLength(points);
  const step = total / (count - 1);
  const result = [{ ...points[0] }];
  let segment = 1;
  let travelled = 0;
  for (let i = 1; i < count - 1; i++) {
    const wanted = step * i;
    while (segment < points.length) {
      const length = dist(points[segment - 1], points[segment]);
      if (travelled + length >= wanted) {
        const t = length === 0 ? 0 : (wanted - travelled) / length;
        result.push({
          x: lerp(points[segment - 1].x, points[segment].x, t),
          y: lerp(points[segment - 1].y, points[segment].y, t),
        });
        break;
      }
      travelled += length;
      segment++;
    }
  }
  result.push({ ...points[points.length - 1] });
  return result;
}

export function moveToward(current, target, maxStep) {
  const dx = target.x - current.x;
  const dy = target.y - current.y;
  const length = Math.hypot(dx, dy);
  if (length <= maxStep || length === 0) return { x: target.x, y: target.y };
  return { x: current.x + (dx / length) * maxStep, y: current.y + (dy / length) * maxStep };
}
