import {
  Application,
  Assets,
  UPDATE_PRIORITY,
  type Texture,
  type Ticker,
} from 'pixi.js';
import './style.css';
import {
  FIXED_STEP,
  MAX_FRAME_DELTA,
  MAX_STEPS_PER_FRAME,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './game/constants';
import { createInitialState, snapshotGame, stepGame } from './game/engine';
import { LEVEL } from './game/level';
import { InputController } from './input';
import { createGameScene } from './render/scene';
import { applyPageTheme } from './themes/page';
import { DEFAULT_THEME_ID, getTheme } from './themes/registry';
import type { ThemeAssets, ThemeDefinition } from './themes/types';

async function loadThemeAssets(theme: ThemeDefinition): Promise<ThemeAssets> {
  const entries = await Promise.all(
    Object.entries(theme.assets).map(async ([name, src]) => {
      const texture = await Assets.load<Texture>({
        src,
        data: { resolution: 2 },
      });
      return [name, texture] as const;
    })
  );
  return Object.fromEntries(entries);
}

async function main(): Promise<void> {
  const canvas = document.getElementById('gameCanvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Could not find #gameCanvas');
  }

  const theme = getTheme(DEFAULT_THEME_ID);
  applyPageTheme(theme.palette.page);
  const assets = await loadThemeAssets(theme);

  const app = new Application();
  await app.init({
    canvas,
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    background: theme.palette.canvasClear,
    antialias: true,
    autoDensity: true,
  });

  const scene = createGameScene(theme, assets, LEVEL);
  app.stage.addChild(scene.root);

  const state = createInitialState(LEVEL);
  const input = new InputController(window);
  let accumulator = 0;

  const update = (ticker: Ticker): void => {
    accumulator += Math.min(ticker.deltaMS / 1000, MAX_FRAME_DELTA);

    let steps = 0;
    while (accumulator >= FIXED_STEP && steps < MAX_STEPS_PER_FRAME) {
      stepGame(state, input.read(), LEVEL, FIXED_STEP);
      accumulator -= FIXED_STEP;
      steps += 1;
    }
    if (steps === MAX_STEPS_PER_FRAME) {
      accumulator = 0;
    }

    scene.sync(state);
  };

  app.ticker.add(update, undefined, UPDATE_PRIORITY.HIGH);
  scene.sync(state);
  window.__ghostGame = { getSnapshot: () => snapshotGame(state, LEVEL) };

  const cleanup = (): void => {
    app.ticker.remove(update);
    input.destroy();
  };
  window.addEventListener('pagehide', cleanup, { once: true });
}

void main();
