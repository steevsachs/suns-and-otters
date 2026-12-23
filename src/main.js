import { App } from './app.js';
import { createTitleScene } from './scenes/title.js';
import { createMapScene } from './scenes/map.js';
import { createCharactersScene } from './scenes/characters.js';
import { createSettingsScene } from './scenes/settings.js';
import { createGameScene } from './scenes/game.js';
import { createResultsScene } from './scenes/results.js';
import { createGameOverScene } from './scenes/gameover.js';
import { createEndingScene } from './scenes/ending.js';
import { createGalleryScene } from './scenes/gallery.js';
import { createSavesScene } from './scenes/saves.js';
import { createAboutScene } from './scenes/about.js';
import { installDebugPanel, parseParams, scenarioFromParams, seedProgressFromParams } from './debug.js';

const scenes = {
  title: createTitleScene,
  map: createMapScene,
  characters: createCharactersScene,
  settings: createSettingsScene,
  game: createGameScene,
  results: createResultsScene,
  gameover: createGameOverScene,
  ending: createEndingScene,
  gallery: createGalleryScene,
  saves: createSavesScene,
  about: createAboutScene,
};

const params = parseParams(location.search);
const scenario = scenarioFromParams(params);
const app = new App(document.getElementById('screen'), { scenes, params });
seedProgressFromParams(app.store, params);
const scene = app.go(scenario.scene, scenario.options);
if (scenario.fastForward > 0) {
  if (scene.fastForward) scene.fastForward(scenario.fastForward);
  else for (let t = 0; t < scenario.fastForward; t += 1 / 60) scene.update(1 / 60);
}
app.frozen = scenario.freeze;
if (scenario.debugPanel) installDebugPanel(app);
app.start();

window.SO = {
  app,
  go: (name, options) => app.go(name, options),
  get scene() {
    return app.scene;
  },
  get session() {
    return app.scene?.session;
  },
  scenario,
};
