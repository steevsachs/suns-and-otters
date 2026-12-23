export const TRANSPARENT = -1;

export const hex = (value) => parseInt(value.replace('#', ''), 16);

const channels = (color) => [(color >> 16) & 255, (color >> 8) & 255, color & 255];
const pack = (r, g, b) => (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);

export function mixColor(a, b, t) {
  const [ar, ag, ab] = channels(a);
  const [br, bg, bb] = channels(b);
  return pack(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

function toHsl(color) {
  const [r, g, b] = channels(color).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return [h, s, l];
}

function fromHsl(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return pack(f(0) * 255, f(8) * 255, f(4) * 255);
}

function rotateHueToward(hue, target, maxDegrees) {
  const delta = ((target - hue + 540) % 360) - 180;
  return (hue + Math.sign(delta) * Math.min(Math.abs(delta), maxDegrees) + 360) % 360;
}

const SHADOW_HUE = 265;
const LIGHT_HUE = 55;

export function darken(color, amount) {
  const [h, s, l] = toHsl(color);
  if (s < 0.08) return mixColor(color, 0x2a1838, amount);
  return fromHsl(rotateHueToward(h, SHADOW_HUE, 40 * amount), Math.min(1, s * (1 + amount * 0.3)), l * (1 - amount));
}

export function lighten(color, amount) {
  const [h, s, l] = toHsl(color);
  if (s < 0.08) return mixColor(color, 0xffffff, amount);
  return fromHsl(rotateHueToward(h, LIGHT_HUE, 25 * amount), s, l + (1 - l) * amount);
}

export const toCss = (color) => `#${color.toString(16).padStart(6, '0')}`;

export class PixelBuffer {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = new Int32Array(width * height).fill(TRANSPARENT);
  }

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  get(x, y) {
    return this.inBounds(x, y) ? this.data[y * this.width + x] : TRANSPARENT;
  }

  set(x, y, color) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (this.inBounds(x, y)) this.data[y * this.width + x] = color;
  }

  fillRect(x, y, w, h, color) {
    for (let yy = Math.floor(y); yy < Math.floor(y + h); yy++) {
      for (let xx = Math.floor(x); xx < Math.floor(x + w); xx++) this.set(xx, yy, color);
    }
  }

  forEllipse(cx, cy, rx, ry, fn) {
    if (rx <= 0 || ry <= 0) return;
    const x0 = Math.floor(cx - rx - 1);
    const x1 = Math.ceil(cx + rx + 1);
    const y0 = Math.floor(cy - ry - 1);
    const y1 = Math.ceil(cy + ry + 1);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) fn(x, y, nx, ny);
      }
    }
  }

  fillEllipse(cx, cy, rx, ry, color) {
    this.forEllipse(cx, cy, rx, ry, (x, y) => this.set(x, y, color));
  }

  fillCircle(cx, cy, r, color) {
    this.fillEllipse(cx, cy, r, r, color);
  }

  shadedEllipse(cx, cy, rx, ry, base, { shade = darken(base, 0.22), light = lighten(base, 0.45), shadeAt = 0.35, lightAt = -0.55 } = {}) {
    this.forEllipse(cx, cy, rx, ry, (x, y, nx, ny) => {
      const facing = nx * 0.55 + ny * 0.85;
      let color = base;
      if (facing > shadeAt && nx * nx + ny * ny > 0.25) color = shade;
      else if (nx * 0.7 + ny * 0.7 < lightAt && nx * nx + ny * ny > 0.2 && nx * nx + ny * ny < 0.75) color = light;
      this.set(x, y, color);
    });
  }

  fillPolygon(points, color) {
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
        if (pointInPolygon(x + 0.5, y + 0.5, points)) this.set(x, y, color);
      }
    }
  }

  line(x0, y0, x1, y1, color) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let error = dx + dy;
    for (;;) {
      this.set(x0, y0, color);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * error;
      if (e2 >= dy) {
        error += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        error += dx;
        y0 += sy;
      }
    }
  }

  outline(colorFor = (neighbor) => darken(neighbor, 0.55)) {
    const source = this.data.slice();
    const read = (x, y) => (this.inBounds(x, y) ? source[y * this.width + x] : TRANSPARENT);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (read(x, y) !== TRANSPARENT) continue;
        const neighbor = [read(x - 1, y), read(x + 1, y), read(x, y - 1), read(x, y + 1)].find((c) => c !== TRANSPARENT);
        if (neighbor !== undefined) this.data[y * this.width + x] = typeof colorFor === 'function' ? colorFor(neighbor) : colorFor;
      }
    }
    return this;
  }

  map(fn) {
    for (let i = 0; i < this.data.length; i++) if (this.data[i] !== TRANSPARENT) this.data[i] = fn(this.data[i]);
    return this;
  }

  clone() {
    const copy = new PixelBuffer(this.width, this.height);
    copy.data.set(this.data);
    return copy;
  }

  flipX() {
    const copy = new PixelBuffer(this.width, this.height);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) copy.data[y * this.width + x] = this.data[y * this.width + (this.width - 1 - x)];
    }
    return copy;
  }

  rotated(angle) {
    const size = Math.ceil(Math.hypot(this.width, this.height));
    const copy = new PixelBuffer(size, size);
    const cos = Math.cos(-angle);
    const sin = Math.sin(-angle);
    const cx = this.width / 2;
    const cy = this.height / 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x + 0.5 - size / 2;
        const dy = y + 0.5 - size / 2;
        const sx = Math.floor(dx * cos - dy * sin + cx);
        const sy = Math.floor(dx * sin + dy * cos + cy);
        copy.data[y * size + x] = this.get(sx, sy);
      }
    }
    return copy;
  }

  stamp(other, ox, oy) {
    for (let y = 0; y < other.height; y++) {
      for (let x = 0; x < other.width; x++) {
        const color = other.data[y * other.width + x];
        if (color !== TRANSPARENT) this.set(ox + x, oy + y, color);
      }
    }
    return this;
  }

  countOpaque() {
    let count = 0;
    for (const value of this.data) if (value !== TRANSPARENT) count++;
    return count;
  }
}

export function pointInPolygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export class Painter {
  constructor(buffer, unit = 1, offsetX = 0, offsetY = 0) {
    this.buffer = buffer;
    this.u = unit;
    this.ox = offsetX;
    this.oy = offsetY;
  }

  px(x) {
    return (x + this.ox) * this.u;
  }

  py(y) {
    return (y + this.oy) * this.u;
  }

  ellipse(cx, cy, rx, ry, color) {
    this.buffer.fillEllipse(this.px(cx), this.py(cy), rx * this.u, ry * this.u, color);
  }

  circle(cx, cy, r, color) {
    this.ellipse(cx, cy, r, r, color);
  }

  shaded(cx, cy, rx, ry, color, options) {
    this.buffer.shadedEllipse(this.px(cx), this.py(cy), rx * this.u, ry * this.u, color, options);
  }

  rect(x, y, w, h, color) {
    this.buffer.fillRect(
      Math.round(this.px(x)),
      Math.round(this.py(y)),
      Math.max(1, Math.round(w * this.u)),
      Math.max(1, Math.round(h * this.u)),
      color,
    );
  }

  polygon(points, color) {
    this.buffer.fillPolygon(points.map(([x, y]) => [this.px(x), this.py(y)]), color);
  }

  line(x0, y0, x1, y1, color) {
    if (this.u === 1) {
      this.buffer.line(this.px(x0), this.py(y0), this.px(x1), this.py(y1), color);
      return;
    }
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      this.rect(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 1, 1, color);
    }
  }

  dot(x, y, color) {
    this.rect(x, y, 1, 1, color);
  }
}
