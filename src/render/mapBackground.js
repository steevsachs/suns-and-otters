import { createCanvas } from './canvas.js';
import { paintTile } from './background.js';
import { NODE_SPACING } from '../logic/worldMap.js';

const PAINT_SCALE = 2;
const FEATHER = 26;
const ROAD_EDGE = '#8a6a4a';
const ROAD_FILL = '#f6e6be';
const ROAD_DOTS = '#d8bc88';

export class MapBackground {
  constructor(layout, themes) {
    this.layout = layout;
    this.themes = themes;
    this.regions = new Map();
    this.tiles = new Map();
    this.road = this.paintRoad();
  }

  regionBounds(index) {
    const nodes = this.layout.nodes;
    const node = nodes[index];
    const top = index === nodes.length - 1 ? 0 : node.y - NODE_SPACING / 2;
    const bottom = index === 0 ? this.layout.height : node.y + NODE_SPACING / 2 + FEATHER;
    return { top, bottom, height: bottom - top };
  }

  tile(theme) {
    if (!this.tiles.has(theme)) this.tiles.set(theme, paintTile(theme, 7));
    return this.tiles.get(theme);
  }

  region(index) {
    if (this.regions.has(index)) return this.regions.get(index);
    const { height } = this.regionBounds(index);
    const canvas = createCanvas(this.layout.width * PAINT_SCALE, Math.ceil(height * PAINT_SCALE));
    const ctx = canvas.getContext('2d');
    const tile = this.tile(this.themes[index]);
    for (let y = 0; y < canvas.height; y += tile.height) ctx.drawImage(tile, 0, y);
    if (index > 0) {
      ctx.globalCompositeOperation = 'destination-in';
      const mask = ctx.createLinearGradient(0, canvas.height - FEATHER * PAINT_SCALE, 0, canvas.height);
      mask.addColorStop(0, 'rgba(0,0,0,1)');
      mask.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mask;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    this.regions.set(index, canvas);
    return canvas;
  }

  paintRoad() {
    const { width, height, nodes } = this.layout;
    const canvas = createCanvas(width * PAINT_SCALE, height * PAINT_SCALE);
    const ctx = canvas.getContext('2d');
    ctx.scale(PAINT_SCALE, PAINT_SCALE);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(nodes[0].x, height);
      for (const node of nodes) ctx.lineTo(node.x, node.y);
      ctx.lineTo(nodes[nodes.length - 1].x, 0);
    };
    ctx.strokeStyle = 'rgba(30,15,40,0.25)';
    ctx.lineWidth = 13;
    ctx.save();
    ctx.translate(2, 3);
    trace();
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = ROAD_EDGE;
    ctx.lineWidth = 12;
    trace();
    ctx.stroke();
    ctx.strokeStyle = ROAD_FILL;
    ctx.lineWidth = 9;
    trace();
    ctx.stroke();
    ctx.strokeStyle = ROAD_DOTS;
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 5]);
    trace();
    ctx.stroke();
    return canvas;
  }

  draw(ctx, cameraY, viewHeight) {
    const nodes = this.layout.nodes;
    const viewBottom = cameraY + viewHeight;
    for (let i = 0; i < nodes.length; i++) {
      const bounds = this.regionBounds(i);
      if (bounds.bottom < cameraY || bounds.top > viewBottom) continue;
      ctx.drawImage(this.region(i), 0, Math.round(bounds.top - cameraY), this.layout.width, bounds.height);
    }
    ctx.drawImage(this.road, 0, cameraY * PAINT_SCALE, this.road.width, viewHeight * PAINT_SCALE, 0, 0, this.layout.width, viewHeight);
  }
}
