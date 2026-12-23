import { hex } from '../pixel.js';

export const EYE = hex('#2b1d2e');
export const WHITE = hex('#ffffff');
export const BLUSH = hex('#ff8fb1');
export const MOUTH = hex('#7a2940');
export const TONGUE = hex('#ff7c98');

function drawEye(p, x, y, frame, side, big) {
  const h = big ? 4 : 3;
  if (frame === 'blink') {
    p.rect(x, y + h - 2, 2, 1, EYE);
    return;
  }
  if (frame === 'happy') {
    p.dot(x - 0.5, y + 1, EYE);
    p.dot(x + 0.5, y, EYE);
    p.dot(x + 1.5, y + 1, EYE);
    return;
  }
  if (frame === 'ouch') {
    const [a, b] = side === 'left' ? [x, x + 1] : [x + 1, x];
    p.dot(a, y, EYE);
    p.dot(b, y + 1, EYE);
    p.dot(a, y + 2, EYE);
    return;
  }
  p.rect(x, y, 2, h, EYE);
  if (big) p.rect(x - 0.5, y + 0.5, 3, h - 1, EYE);
  p.dot(x, y, WHITE);
  p.dot(x + 1, y + h - 1, mixHighlight());
}

const mixHighlight = () => hex('#6d5a8a');

function drawMouth(p, cx, y, style, frame) {
  if (frame === 'ouch') {
    p.rect(cx - 1, y, 2, 2, MOUTH);
    return;
  }
  switch (style) {
    case 'cat':
      p.dot(cx - 2, y, MOUTH);
      p.dot(cx - 1, y + 1, MOUTH);
      p.dot(cx, y, MOUTH);
      p.dot(cx + 1, y + 1, MOUTH);
      p.dot(cx + 2, y, MOUTH);
      break;
    case 'open':
      p.rect(cx - 1, y, 2, 2, MOUTH);
      p.dot(cx - 1, y + 1, TONGUE);
      p.dot(cx, y + 1, TONGUE);
      break;
    case 'wide':
      p.line(cx - 4, y, cx - 2, y + 1, MOUTH);
      p.line(cx - 2, y + 1, cx + 2, y + 1, MOUTH);
      p.line(cx + 2, y + 1, cx + 4, y, MOUTH);
      break;
    case 'none':
      break;
    default:
      p.dot(cx - 1, y, MOUTH);
      p.dot(cx, y + 1, MOUTH);
      p.dot(cx + 1, y, MOUTH);
  }
}

export function drawFace(p, { cx, eyeY, gap = 5, mouthY, mouth = 'smile', frame = 'idle', blush = true, bigEyes = false }) {
  drawEye(p, cx - gap, eyeY, frame, 'left', bigEyes);
  drawEye(p, cx + gap - 2, eyeY, frame, 'right', bigEyes);
  if (blush) {
    p.rect(cx - gap - 2, eyeY + (bigEyes ? 4 : 3), 2, 1, BLUSH);
    p.rect(cx + gap, eyeY + (bigEyes ? 4 : 3), 2, 1, BLUSH);
  }
  drawMouth(p, Math.floor(cx), mouthY ?? eyeY + 4, mouth, frame);
}
