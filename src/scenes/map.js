import { drawText } from '../render/text.js';
import { Button, ButtonGroup, PANEL_THEMES, drawPanel } from '../render/ui.js';
import { glowSprite } from '../render/canvas.js';
import { MapBackground } from '../render/mapBackground.js';
import { Effects } from '../render/fx.js';
import { STAGES } from '../logic/stages.js';
import { STAGE_COUNT } from '../logic/config.js';
import { characterById, wearsCrown } from '../logic/characters.js';
import { clamp } from '../logic/geometry.js';
import { MapWalker, createMapLayout, nodeAt } from '../logic/worldMap.js';
import { bossMet } from '../logic/storage.js';

const TOP_BAR = 22;
const PANEL_HEIGHT = 86;
const DRAG_THRESHOLD = 6;
const NODE_RADIUS = 11;
const AUTO_WALK_DELAY = 0.7;

let sharedMap = null;

function mapResources(app) {
  if (!sharedMap) {
    const layout = createMapLayout(STAGE_COUNT, app.width);
    sharedMap = { layout, background: new MapBackground(layout, STAGES.map((stage) => stage.theme)) };
  }
  return sharedMap;
}

function drawLock(ctx, x, y) {
  ctx.fillStyle = '#4a3a5a';
  ctx.fillRect(x - 3, y - 5, 6, 2);
  ctx.fillRect(x - 4, y - 4, 2, 4);
  ctx.fillRect(x + 2, y - 4, 2, 4);
  ctx.fillRect(x - 5, y - 1, 10, 7);
  ctx.fillStyle = '#ffd34a';
  ctx.fillRect(x - 4, y, 8, 5);
  ctx.fillStyle = '#4a3a5a';
  ctx.fillRect(x - 1, y + 1, 2, 3);
}

export function createMapScene(app, options = {}) {
  const { layout, background } = mapResources(app);
  let world = app.store.loadWorld();
  const startNode = clamp(options.from ?? options.focus ?? world.node, 0, world.unlocked);
  const walker = new MapWalker(layout, startNode);
  const effects = new Effects(app.atlas, app.width, app.height);
  const viewHeight = app.height - TOP_BAR - PANEL_HEIGHT;
  const cameraFor = (y) => clamp(y - TOP_BAR - viewHeight * 0.55, 0, layout.height - viewHeight - TOP_BAR);
  let cameraY = cameraFor(layout.nodes[startNode].y);
  let followHero = true;
  let drag = null;
  let pendingWalk = options.walkTo !== undefined && options.walkTo <= world.unlocked ? { node: options.walkTo, delay: AUTO_WALK_DELAY } : null;
  let showScores = false;
  let time = 0;

  const panelY = app.height - PANEL_HEIGHT;
  const playButton = new Button({ id: 'play', label: 'PLAY!', x: app.width - 92, y: panelY + 52, w: 80, h: 24, theme: 'pink', textStyle: 'pink', scale: 2 });
  const scoresButton = new Button({ id: 'scores', label: 'SCORES', x: 12, y: panelY + 61, w: 64, h: 16, theme: 'sky' });
  const topButtons = new ButtonGroup([
    new Button({ id: 'title', label: '<', x: 3, y: 3, w: 18, h: 16, theme: 'sun' }),
    new Button({ id: 'settings', label: 'OPTIONS', x: 26, y: 3, w: 56, h: 16, theme: 'mint' }),
    new Button({ id: 'characters', label: 'FRIENDS', x: app.width - 92, y: 3, w: 66, h: 16, theme: 'pink', textStyle: 'pink' }),
  ]);
  const panelButtons = new ButtonGroup([playButton, scoresButton]);
  const closeScores = new ButtonGroup([new Button({ id: 'close', label: 'CLOSE', x: app.width / 2 - 40, y: 0, w: 80, h: 20, theme: 'sun' })]);

  const isUnlocked = (index) => index <= world.unlocked;
  const selectedNode = () => walker.node;
  const syncButtons = () => {
    playButton.enabled = !walker.walking;
  };

  const arriveAt = (node) => {
    world = app.store.updateWorld({ node });
    effects.ring(layout.nodes[node].x, layout.nodes[node].y - cameraY + TOP_BAR, 18, '#ffffff', 0.5);
  };

  const walkTo = (node) => {
    if (!isUnlocked(node) || node === walker.target) return;
    walker.walkTo(node);
    followHero = true;
    showScores = false;
  };

  const toScreen = (point) => ({ x: point.x, y: point.y - cameraY + TOP_BAR });
  const toWorld = (point) => ({ x: point.x, y: point.y + cameraY - TOP_BAR });

  const drawNode = (ctx, node) => {
    const { x, y } = toScreen(node);
    if (y < TOP_BAR - 40 || y > panelY + 40) return;
    const index = node.index;
    const unlocked = isUnlocked(index);
    const cleared = world.cleared.includes(index);
    const perfect = world.perfect.includes(index);
    const selected = index === selectedNode() && !walker.walking;
    const bossKind = STAGES[index].boss.kind;
    const boss = app.atlas.enemies[bossKind][Math.floor(time * 2 + index) % 2 ? 'idle' : 'bob'];
    const side = x > app.width / 2 ? -1 : 1;
    const bossX = x + side * 34;
    if (bossMet(world, index)) ctx.drawImage(boss, Math.round(bossX - boss.width / 2), Math.round(y - boss.height / 2 - 2));
    else drawText(ctx, '?', bossX, y - 8, { style: unlocked ? 'gold' : 'soft', scale: 2 });
    if (selected) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5 + 0.2 * Math.sin(time * 4);
      ctx.drawImage(glowSprite('#fff2a0', 64), x - 26, y - 26, 52, 52);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.fillStyle = 'rgba(30,15,40,0.35)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 3, NODE_RADIUS + 1, NODE_RADIUS * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    const rim = !unlocked ? '#6a5a7a' : perfect ? '#e0a020' : cleared ? '#5aa04a' : '#c0507a';
    const face = !unlocked ? '#b8aac4' : perfect ? '#ffe680' : cleared ? '#b8f0a0' : '#ffd0e4';
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.ellipse(x, y, NODE_RADIUS, NODE_RADIUS * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.ellipse(x, y - 1, NODE_RADIUS - 2, NODE_RADIUS * 0.8 - 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (unlocked) drawText(ctx, String(index + 1), x, y - 4, { style: 'dark' });
    else drawLock(ctx, x, y - 1);
    if (cleared) {
      const star = app.atlas.items.star;
      ctx.drawImage(star, Math.round(x - side * 12 - star.width / 2), Math.round(y - 14 - star.height / 2));
    }
    if (perfect) {
      const crown = app.atlas.items.crown;
      ctx.drawImage(crown, Math.round(x - crown.width / 2), Math.round(y - 20));
    }
  };

  const heroFrames = () => app.atlas.hero(characterById(world.character).kind, wearsCrown(world.character, world));

  const drawHero = (ctx) => {
    const frames = heroFrames();
    const position = toScreen(walker.position);
    const hop = walker.walking ? Math.abs(Math.sin(time * 14)) * 4 : Math.abs(Math.sin(time * 3)) * 1.5;
    const frame = walker.walking ? (Math.floor(time * 8) % 2 ? 'bob' : 'happy') : time % 3.2 < 0.13 ? 'blink' : Math.floor(time * 2) % 2 ? 'idle' : 'bob';
    const sprite = frames[frame];
    ctx.fillStyle = 'rgba(30,15,40,0.3)';
    ctx.beginPath();
    ctx.ellipse(position.x + 1, position.y + 1, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    const flip = walker.walking && layout.nodes[walker.target].x < position.x;
    ctx.save();
    ctx.translate(Math.round(position.x), Math.round(position.y - sprite.height / 2 - 4 - hop));
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(sprite, -Math.round(sprite.width / 2), -Math.round(sprite.height / 2));
    ctx.restore();
  };

  const drawLockedFog = (ctx) => {
    const frontier = layout.nodes[Math.min(STAGE_COUNT - 1, world.unlocked)];
    const fogBottom = frontier.y - 40 - cameraY + TOP_BAR;
    if (fogBottom <= TOP_BAR || world.unlocked >= STAGE_COUNT - 1) return;
    const gradient = ctx.createLinearGradient(0, fogBottom - 50, 0, fogBottom);
    gradient.addColorStop(0, 'rgba(60,40,90,0.55)');
    gradient.addColorStop(1, 'rgba(60,40,90,0)');
    ctx.fillStyle = 'rgba(60,40,90,0.55)';
    ctx.fillRect(0, TOP_BAR, app.width, Math.max(0, fogBottom - 50 - TOP_BAR));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, Math.max(TOP_BAR, fogBottom - 50), app.width, Math.min(50, fogBottom - TOP_BAR));
  };

  const drawTopBar = (ctx) => {
    ctx.fillStyle = '#3b2f5a';
    ctx.fillRect(0, 0, app.width, TOP_BAR);
    ctx.fillStyle = '#5a4a80';
    ctx.fillRect(0, TOP_BAR - 2, app.width, 2);
    topButtons.draw(ctx);
    const icon = heroFrames().idle;
    ctx.drawImage(icon, app.width - 24, 1, 20, Math.round((20 * icon.height) / icon.width));
    ctx.drawImage(app.atlas.items.coin, 86, 7);
    drawText(ctx, String(world.coins), 96, 8, { style: 'gold', align: 'left' });
    drawText(ctx, `${world.cleared.length}/${STAGE_COUNT}`, 146, 8, { style: 'plain', align: 'right' });
  };

  const drawPanelInfo = (ctx) => {
    const index = selectedNode();
    const stage = STAGES[index];
    drawPanel(ctx, 4, panelY + 2, app.width - 8, PANEL_HEIGHT - 6, PANEL_THEMES.sun);
    drawText(ctx, `STAGE ${index + 1}`, 12, panelY + 8, { style: 'gold', align: 'left' });
    drawText(ctx, stage.name, 12, panelY + 18, { style: 'dark', align: 'left' });
    const best = app.store.bestScore(index);
    drawText(ctx, best > 0 ? `BEST ${best}` : 'NO SCORE YET', 12, panelY + 28, { style: 'dark', align: 'left', alpha: 0.8 });
    const perfect = world.perfect.includes(index);
    const met = bossMet(world, index);
    const bossName = met ? stage.boss.name : '???';
    const hint = perfect ? 'CROWNED FRIEND:' : world.owned.includes(stage.boss.kind) ? 'ALL PERFECT, NO HURT = CROWN' : 'ALL PERFECT, NO HURT TO BEFRIEND';
    drawText(ctx, hint, 12, panelY + 39, { style: 'dark', align: 'left', alpha: 0.65 });
    drawText(ctx, bossName, 12, panelY + 49, { style: perfect ? 'green' : 'pink', align: 'left' });
    const boss = app.atlas.enemies[stage.boss.kind][Math.floor(time * 3) % 2 ? 'happy' : 'idle'];
    const bx = app.width - 52;
    const by = panelY + 26;
    if (met) ctx.drawImage(boss, Math.round(bx - boss.width / 2), Math.round(by - boss.height / 2));
    else drawText(ctx, '?', bx, by - 14, { style: 'soft', scale: 4 });
    if (perfect) ctx.drawImage(app.atlas.items.crown, Math.round(bx - 7), Math.round(by - boss.height / 2 - 7));
    panelButtons.draw(ctx);
  };

  const drawScoresOverlay = (ctx) => {
    const index = selectedNode();
    const scores = app.store.stageScores(index);
    ctx.fillStyle = 'rgba(30,10,40,0.6)';
    ctx.fillRect(0, 0, app.width, app.height);
    const h = 40 + Math.max(1, scores.length) * 18 + 28;
    const y = Math.round((app.height - h) / 2);
    drawPanel(ctx, 16, y, app.width - 32, h, PANEL_THEMES.sky);
    drawText(ctx, `STAGE ${index + 1} SCORES`, app.width / 2, y + 8, { style: 'blue', scale: 1 });
    drawText(ctx, STAGES[index].name, app.width / 2, y + 20, { style: 'dark', alpha: 0.7 });
    if (scores.length === 0) drawText(ctx, 'NO SCORES YET!', app.width / 2, y + 40, { style: 'dark' });
    scores.forEach((entry, i) => {
      const rowY = y + 38 + i * 18;
      const style = i === 0 ? 'gold' : 'dark';
      const icon = app.atlas.hero(characterById(entry.character).kind).idle;
      ctx.drawImage(icon, 24, rowY - 6, 16, Math.round((16 * icon.height) / icon.width));
      drawText(ctx, `${i + 1}.`, 56, rowY, { style, align: 'right' });
      drawText(ctx, String(entry.score).padStart(7, '0'), 62, rowY, { style, align: 'left' });
      drawText(ctx, entry.perfect ? 'PERFECT' : entry.cleared ? 'CLEAR' : 'TRIED', app.width - 26, rowY, { style: entry.perfect ? 'green' : style, align: 'right' });
    });
    closeScores.buttons[0].y = y + h - 26;
    closeScores.draw(ctx);
  };

  syncButtons();

  return {
    walker,
    get world() {
      return world;
    },
    enter() {
      world = app.store.updateWorld({});
      app.music('title', 5150 + world.unlocked);
      app.audio.setIntensity(0);
      if (pendingWalk) effects.sparkles(layout.nodes[pendingWalk.node].x, layout.nodes[pendingWalk.node].y - cameraY + TOP_BAR, 20, { colors: ['#fff6a0', '#ffffff', '#ff9fd0'], speed: 60, gravity: 0 });
    },
    onAudioUnlocked() {
      if (!app.audio.song) app.music('title', 5150 + world.unlocked);
    },
    update(dt) {
      time += dt;
      effects.update(dt);
      if (pendingWalk) {
        pendingWalk.delay -= dt;
        if (pendingWalk.delay <= 0) {
          walkTo(pendingWalk.node);
          app.sfx('unlock');
          pendingWalk = null;
        }
      }
      const { arrived, stepped } = walker.update(dt);
      if (stepped) app.sfx('step');
      if (arrived) arriveAt(walker.node);
      if (followHero && !drag) cameraY += (cameraFor(walker.position.y) - cameraY) * Math.min(1, dt * 5);
      syncButtons();
    },
    draw(ctx) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, TOP_BAR, app.width, viewHeight);
      ctx.clip();
      ctx.translate(0, TOP_BAR);
      background.draw(ctx, cameraY, viewHeight);
      ctx.translate(0, -TOP_BAR);
      drawLockedFog(ctx);
      for (const node of layout.nodes) drawNode(ctx, node);
      drawHero(ctx);
      effects.drawWorld(ctx);
      ctx.restore();
      drawTopBar(ctx);
      drawPanelInfo(ctx);
      effects.drawOverlay(ctx);
      if (showScores) drawScoresOverlay(ctx);
    },
    pointerDown(p) {
      if (showScores) {
        closeScores.pointerDown(p);
        return;
      }
      if (topButtons.pointerDown(p) || panelButtons.pointerDown(p)) return;
      if (p.y > TOP_BAR && p.y < panelY) drag = { startY: p.y, startCamera: cameraY, moved: false, start: p };
    },
    pointerMove(p) {
      if (showScores) {
        closeScores.pointerMove(p);
        return;
      }
      topButtons.pointerMove(p);
      panelButtons.pointerMove(p);
      if (!drag) return;
      if (Math.abs(p.y - drag.startY) > DRAG_THRESHOLD) {
        drag.moved = true;
        followHero = false;
      }
      if (drag.moved) cameraY = clamp(drag.startCamera - (p.y - drag.startY), 0, layout.height - viewHeight - TOP_BAR);
    },
    pointerUp(p) {
      if (showScores) {
        if (closeScores.pointerUp(p)) {
          app.sfx('back');
          showScores = false;
        }
        return;
      }
      const top = topButtons.pointerUp(p);
      if (top) {
        app.sfx('click');
        if (top.id === 'title') app.go('title');
        if (top.id === 'settings') app.go('settings', { returnTo: 'map' });
        if (top.id === 'characters') app.go('characters');
        return;
      }
      const panel = panelButtons.pointerUp(p);
      if (panel) {
        app.sfx('click');
        if (panel.id === 'play') app.go('game', { stageIndex: selectedNode(), character: world.character });
        if (panel.id === 'scores') showScores = true;
        return;
      }
      const tap = drag && !drag.moved ? drag.start : null;
      drag = null;
      if (!tap) return;
      const node = nodeAt(layout, toWorld(tap));
      if (!node) return;
      if (!isUnlocked(node.index)) {
        app.sfx('wrong');
        effects.floatText('LOCKED!', node.x, node.y - cameraY + TOP_BAR - 16, { style: 'danger', life: 0.8 });
        return;
      }
      app.sfx('tap');
      walkTo(node.index);
    },
  };
}
