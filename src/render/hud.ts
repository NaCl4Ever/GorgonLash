import { Container, Graphics, Text } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../game/constants';
import type { GameState } from '../game/types';

const DISPLAY_FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
const TITLE_FONT = 'Georgia, "Times New Roman", serif';
const TOAST_DURATION = 2.6;
const WIN_PANEL_SCALE_MIN = 0.92;
const WIN_FADE_TIME = 0.35;
const WIN_POP_TIME = 0.4;

export interface HudView {
  container: Container;
  update(state: GameState): void;
  showToast(message: string, time: number): void;
  hideToast(): void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function easeOutCubic(value: number): number {
  const inverse = 1 - clamp(value, 0, 1);
  return 1 - inverse * inverse * inverse;
}

function createCandyIcon(): Graphics {
  return new Graphics()
    .poly([-8, -5, -15, -8, -15, 8, -8, 5])
    .fill(0xff7fbf)
    .stroke({ width: 1.5, color: 0x9c2b6b })
    .poly([8, -5, 15, -8, 15, 8, 8, 5])
    .fill(0xff7fbf)
    .stroke({ width: 1.5, color: 0x9c2b6b })
    .circle(0, 0, 7.5)
    .fill(0xff7fbf)
    .stroke({ width: 1.8, color: 0x9c2b6b })
    .roundRect(-2, -6.5, 4, 13, 2)
    .fill({ color: 0xffd3ea, alpha: 0.65 })
    .circle(-2.8, -3, 1.6)
    .fill({ color: 0xffffff, alpha: 0.75 });
}

export function createHudView(totalCandies: number): HudView {
  const container = new Container();

  const title = new Text({
    text: 'GHOSTLIGHT',
    style: {
      fontFamily: TITLE_FONT,
      fontSize: 31,
      fontWeight: 'bold',
      fill: 0xffe9a8,
      letterSpacing: 2.5,
      stroke: { color: 0x22113d, width: 5 },
      dropShadow: {
        color: 0x070312,
        alpha: 0.65,
        blur: 4,
        distance: 3,
        angle: Math.PI / 2,
      },
      padding: 10,
    },
  });
  title.position.set(22, 10);

  const subtitle = new Text({
    text: 'COLLECT THE CANDY · ESCAPE THE GRAVEYARD',
    style: {
      fontFamily: DISPLAY_FONT,
      fontSize: 10.5,
      fontWeight: 'bold',
      fill: 0xd2bff3,
      letterSpacing: 1.8,
    },
  });
  subtitle.position.set(27, 55);
  subtitle.alpha = 0.92;

  const counter = new Container();
  counter.position.set(700, 43);

  const counterBackground = new Graphics()
    .roundRect(-76, -23, 152, 46, 23)
    .fill({ color: 0x170e35, alpha: 0.82 })
    .stroke({ width: 2, color: 0x7f62bd, alpha: 0.92 })
    .roundRect(-72, -19, 144, 38, 19)
    .stroke({ width: 1, color: 0xc5b0ff, alpha: 0.12 });

  const counterIcon = createCandyIcon();
  counterIcon.position.set(-48, 0);

  const counterLabel = new Text({
    text: 'CANDY',
    style: {
      fontFamily: DISPLAY_FONT,
      fontSize: 9.5,
      fontWeight: 'bold',
      fill: 0xcbb8ef,
      letterSpacing: 1.6,
    },
  });
  counterLabel.position.set(-28, -15);

  const counterValue = new Text({
    text: `0 / ${totalCandies}`,
    style: {
      fontFamily: DISPLAY_FONT,
      fontSize: 21,
      fontWeight: 'bold',
      fill: 0xfff1d0,
      dropShadow: {
        color: 0x090414,
        alpha: 0.7,
        blur: 2,
        distance: 2,
        angle: Math.PI / 2,
      },
      padding: 4,
    },
  });
  counterValue.position.set(-28, -2);

  counter.addChild(counterBackground, counterIcon, counterLabel, counterValue);

  const hintBar = new Container();
  hintBar.position.set(WORLD_WIDTH / 2, 574);
  const hintBackground = new Graphics()
    .roundRect(-288, -15, 576, 30, 15)
    .fill({ color: 0x110a24, alpha: 0.76 })
    .stroke({ width: 1.5, color: 0x6a519e, alpha: 0.7 });
  const hintText = new Text({
    text: 'A / D  move   ·   W  jump   ·   S  drop + fast-fall   ·   R  restart',
    anchor: 0.5,
    style: {
      fontFamily: DISPLAY_FONT,
      fontSize: 13,
      fontWeight: 'bold',
      fill: 0xf1e8ff,
      letterSpacing: 0.4,
    },
  });
  hintBar.addChild(hintBackground, hintText);

  const toast = new Text({
    text: '',
    anchor: 0.5,
    style: {
      fontFamily: TITLE_FONT,
      fontSize: 23,
      fontWeight: 'bold',
      fill: 0xfff0b8,
      stroke: { color: 0x261345, width: 4 },
      dropShadow: {
        color: 0x070312,
        alpha: 0.65,
        blur: 3,
        distance: 2,
        angle: Math.PI / 2,
      },
      padding: 8,
    },
  });
  toast.position.set(WORLD_WIDTH / 2, 88);
  toast.visible = false;

  const overlay = new Container();
  overlay.visible = false;
  overlay.alpha = 0;

  const dim = new Graphics()
    .rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)
    .fill({ color: 0x070312, alpha: 0.68 });

  const winPanel = new Container();
  winPanel.position.set(WORLD_WIDTH / 2, 300);

  const panelBackground = new Graphics()
    .roundRect(-250, -118, 500, 236, 28)
    .fill({ color: 0x241544, alpha: 0.97 })
    .stroke({ width: 3, color: 0xffad5c })
    .roundRect(-240, -108, 480, 216, 22)
    .stroke({ width: 1.5, color: 0x8d6fd0, alpha: 0.5 })
    .star(-208, -82, 4, 8, 2.6)
    .fill(0xffd27a)
    .star(208, -82, 4, 8, 2.6)
    .fill(0xffd27a)
    .star(-178, 82, 4, 5, 1.6)
    .fill(0xff9bd2)
    .star(182, 82, 4, 5, 1.6)
    .fill(0x8cf0ff);

  const winTitle = new Text({
    text: 'Boo! You escaped!',
    anchor: 0.5,
    style: {
      fontFamily: TITLE_FONT,
      fontSize: 46,
      fontWeight: 'bold',
      fill: 0xffe9a8,
      letterSpacing: 1.5,
      stroke: { color: 0x1b0f35, width: 6 },
      dropShadow: {
        color: 0x090414,
        alpha: 0.65,
        blur: 5,
        distance: 4,
        angle: Math.PI / 2,
      },
      padding: 12,
    },
  });
  winTitle.position.set(0, -46);

  const winSubtitle = new Text({
    text: 'The graveyard is yours, little ghost.',
    anchor: 0.5,
    style: {
      fontFamily: DISPLAY_FONT,
      fontSize: 20,
      fontWeight: 'bold',
      fill: 0xf4eaff,
    },
  });
  winSubtitle.position.set(0, 8);

  const winPrompt = new Text({
    text: 'Press R to haunt again',
    anchor: 0.5,
    style: {
      fontFamily: DISPLAY_FONT,
      fontSize: 18,
      fontWeight: 'bold',
      fill: 0xffb65c,
      letterSpacing: 0.4,
    },
  });
  winPrompt.position.set(0, 64);

  winPanel.addChild(
    panelBackground,
    winTitle,
    winSubtitle,
    winPrompt
  );
  overlay.addChild(dim, winPanel);

  container.addChild(hintBar, title, subtitle, counter, toast, overlay);

  let lastCount = -1;
  let lastCollectTime = Number.NEGATIVE_INFINITY;
  let toastStart: number | null = null;

  return {
    container,
    update(state: GameState): void {
      const count = state.collectedCandyIds.length;

      if (lastCount >= 0 && count > lastCount) {
        lastCollectTime = state.time;
      }
      if (count < lastCount) {
        lastCollectTime = Number.NEGATIVE_INFINITY;
      }
      lastCount = count;

      counterValue.text = `${count} / ${totalCandies}`;
      const sinceCollect = state.time - lastCollectTime;
      const collectPulse =
        sinceCollect >= 0 && sinceCollect < 0.28
          ? 1 - sinceCollect / 0.28
          : 0;
      counter.scale.set(1 + 0.12 * easeOutCubic(collectPulse));

      if (toastStart === null) {
        toast.visible = false;
      } else {
        const elapsed = state.time - toastStart;
        if (elapsed < 0 || elapsed > TOAST_DURATION) {
          toast.visible = false;
        } else {
          toast.visible = true;
          const fadeIn = clamp(elapsed / 0.25, 0, 1);
          const fadeOut = clamp((TOAST_DURATION - elapsed) / 0.45, 0, 1);
          toast.alpha = Math.min(fadeIn, fadeOut);
          toast.y = 88 - 6 * (1 - easeOutCubic(fadeIn));
        }
      }

      const won = state.status === 'won';
      overlay.visible = won;
      if (won) {
        const fade = clamp(state.winTimer / WIN_FADE_TIME, 0, 1);
        overlay.alpha = easeOutCubic(fade);
        const pop = clamp(state.winTimer / WIN_POP_TIME, 0, 1);
        winPanel.scale.set(
          WIN_PANEL_SCALE_MIN + (1 - WIN_PANEL_SCALE_MIN) * easeOutCubic(pop)
        );
        winPrompt.alpha = 0.65 + 0.35 * Math.sin(state.time * 4.2);
      }
    },
    showToast(message: string, time: number): void {
      toast.text = message;
      toastStart = time;
    },
    hideToast(): void {
      toastStart = null;
      toast.visible = false;
    },
  };
}
