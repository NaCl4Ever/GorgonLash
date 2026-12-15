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
  choosePerk,
  chooseReward,
  createInitialState,
  endRound,
  getPresentation,
  grantPerk,
  snapshotGame,
  stepGame,
  toggleWardrobe,
  unequipSlot,
} from './game/engine';
import { getStageLevel } from './game/stages';
import { equipWardrobeItem, isWardrobeItemIdEligible } from './game/wardrobe';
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

    const state = createInitialState(getStageLevel(1));
    const scene = createGameScene(preloaded.theme, preloaded.assets, {
      onSelectReward: (itemId): void => {
        chooseReward(state, itemId);
      },
      onContinue: (): void => {
        advanceRound(state);
      },
      onSelectPerk: (perkId): void => {
        choosePerk(state, perkId);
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
        stepGame(state, input.read(), getStageLevel(state.stage), FIXED_STEP);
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
      getSnapshot: () => snapshotGame(state, getStageLevel(state.stage)),
      equipItem: (itemId: string): boolean => {
        if (!isWardrobeItemIdEligible(itemId, getPresentation(state))) {
          return false;
        }
        state.outfit = equipWardrobeItem(state.outfit, itemId);
        scene.sync(state);
        return true;
      },
      grantPerk: (perkId: string): boolean => {
        if (!grantPerk(state, perkId)) {
          return false;
        }
        scene.sync(state);
        return true;
      },
      endRound: (result): void => {
        endRound(state, result);
        scene.sync(state);
      },
      choosePerk: (perkId: string): boolean => {
        if (!choosePerk(state, perkId)) {
          return false;
        }
        scene.sync(state);
        return true;
      },
      chooseReward: (itemId: string): boolean => {
        if (!chooseReward(state, itemId)) {
          return false;
        }
        scene.sync(state);
        return true;
      },
      continueRound: (): boolean => {
        if (!advanceRound(state)) {
          return false;
        }
        scene.sync(state);
        return true;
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
