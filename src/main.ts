import { Application, UPDATE_PRIORITY, type Ticker } from 'pixi.js';
import './style.css';
import {
  FIXED_STEP,
  MAX_FRAME_DELTA,
  MAX_STEPS_PER_FRAME,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './game/constants';
import {
  advanceRound,
  chooseReward,
  createInitialState,
  endRound,
  snapshotGame,
  stepGame,
  toggleWardrobe,
  unequipSlot,
} from './game/engine';
import { LEVEL } from './game/level';
import { equipWardrobeItem } from './game/wardrobe';
import { InputController } from './input';
import { createGameScene } from './render/scene';
import { applyPageTheme } from './themes/page';
import { preloadTheme, type PreloadedTheme } from './themes/preload';
import { getRequestedThemeId } from './themes/selection';

function showBootError(element: HTMLElement, error: unknown): void {
  element.hidden = false;
  element.dataset.state = 'error';
  element.setAttribute('role', 'alert');
  element.setAttribute('aria-live', 'assertive');
  element.textContent =
    error instanceof Error ? error.message : 'Could not start the game.';
}

async function main(): Promise<void> {
  const canvas = document.getElementById('gameCanvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Could not find #gameCanvas');
  }
  const bootMessage = document.getElementById('bootMessage');
  if (!(bootMessage instanceof HTMLElement)) {
    throw new Error('Could not find #bootMessage');
  }

  bootMessage.textContent = 'Loading theme…';
  bootMessage.dataset.state = 'loading';
  bootMessage.setAttribute('role', 'status');

  const themeId = getRequestedThemeId(window.location.search);
  let preloaded: PreloadedTheme | undefined;
  let app: Application | undefined;
  let activeInput: InputController | undefined;
  let removeGameLoop: (() => void) | undefined;

  try {
    preloaded = await preloadTheme(themeId);
    applyPageTheme(preloaded.theme.palette.page);

    const nextApp = new Application();
    await nextApp.init({
      canvas,
      width: WORLD_WIDTH,
      height: WORLD_HEIGHT,
      background: preloaded.theme.palette.canvasClear,
      antialias: true,
      autoDensity: true,
    });
    app = nextApp;

    const state = createInitialState(LEVEL);
    const scene = createGameScene(preloaded.theme, preloaded.assets, LEVEL, {
      onSelectReward: (itemId): void => {
        chooseReward(state, itemId);
      },
      onContinue: (): void => {
        advanceRound(state, LEVEL);
      },
      onToggleWardrobe: (): void => {
        toggleWardrobe(state);
      },
      onUnequip: (slot): void => {
        unequipSlot(state, slot);
      },
      onCloseWardrobe: (): void => {
        state.wardrobeOpen = false;
      },
    });
    nextApp.stage.addChild(scene.root);
    scene.sync(state);

    const input = new InputController(window);
    activeInput = input;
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

    nextApp.ticker.add(update, undefined, UPDATE_PRIORITY.HIGH);
    removeGameLoop = (): void => {
      nextApp.ticker.remove(update);
    };

    window.__gameDebug = {
      activeThemeId: preloaded.id,
      getSnapshot: () => snapshotGame(state, LEVEL),
      equipItem: (itemId: string): void => {
        state.outfit = equipWardrobeItem(state.outfit, itemId);
        scene.sync(state);
      },
      endRound: (result): void => {
        endRound(state, result);
        scene.sync(state);
      },
    };

    bootMessage.hidden = true;
    canvas.hidden = false;

    const cleanup = (): void => {
      removeGameLoop?.();
      input.destroy();
    };
    window.addEventListener('pagehide', cleanup, { once: true });
  } catch (error) {
    removeGameLoop?.();
    activeInput?.destroy();
    app?.ticker.stop();
    window.__gameDebug = undefined;

    if (preloaded) {
      try {
        await preloaded.unload();
      } catch {
        // The startup error below is the actionable failure.
      }
    }

    canvas.hidden = true;
    showBootError(bootMessage, error);
  }
}

void main();
