import { Container, Graphics, Text } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../game/constants';
import type { GameState } from '../game/types';
import type { HudTextStyle, HudTheme, ThemeCopy } from '../themes/types';

const TOAST_DURATION = 2.6;
const WIN_PANEL_SCALE_MIN = 0.92;
const WIN_FADE_TIME = 0.35;
const WIN_POP_TIME = 0.4;
const CONTROLS_HINT =
  'A / D  move   ·   W  jump   ·   S  drop + fast-fall   ·   R  restart';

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

function createTextStyle(style: HudTextStyle) {
  return {
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    fill: style.fill,
    ...(style.letterSpacing !== undefined
      ? { letterSpacing: style.letterSpacing }
      : {}),
    ...(style.stroke
      ? { stroke: { color: style.stroke.color, width: style.stroke.width } }
      : {}),
    ...(style.dropShadow
      ? {
          dropShadow: {
            color: style.dropShadow.color,
            alpha: style.dropShadow.alpha,
            blur: style.dropShadow.blur,
            distance: style.dropShadow.distance,
            angle: style.dropShadow.angle,
          },
        }
      : {}),
    ...(style.padding !== undefined ? { padding: style.padding } : {}),
  };
}

export function createHudView(
  totalCandies: number,
  hud: HudTheme,
  copy: ThemeCopy,
  collectibleIcon: Container
): HudView {
  const container = new Container();
  const { styles, counter, hintBar, overlay: overlayTheme } = hud;

  const title = new Text({
    text: copy.title,
    style: createTextStyle(styles.title),
  });
  title.position.set(22, 10);

  const subtitle = new Text({
    text: copy.subtitle,
    style: createTextStyle(styles.subtitle),
  });
  subtitle.position.set(27, 55);
  subtitle.alpha = 0.92;

  const counterView = new Container();
  counterView.position.set(700, 43);

  const counterBackground = new Graphics()
    .roundRect(-76, -23, 152, 46, 23)
    .fill({ color: counter.background, alpha: counter.backgroundAlpha })
    .stroke({ width: 2, color: counter.border, alpha: counter.borderAlpha })
    .roundRect(-72, -19, 144, 38, 19)
    .stroke({
      width: 1,
      color: counter.innerBorder,
      alpha: counter.innerBorderAlpha,
    });

  collectibleIcon.position.set(-48, 0);

  const counterLabel = new Text({
    text: copy.collectibleLabel,
    style: createTextStyle(styles.collectibleLabel),
  });
  counterLabel.position.set(-28, -15);

  const counterValue = new Text({
    text: `0 / ${totalCandies}`,
    style: createTextStyle(styles.counterValue),
  });
  counterValue.position.set(-28, -2);

  counterView.addChild(
    counterBackground,
    collectibleIcon,
    counterLabel,
    counterValue
  );

  const hintContainer = new Container();
  hintContainer.position.set(WORLD_WIDTH / 2, 574);
  const hintBackground = new Graphics()
    .roundRect(-288, -15, 576, 30, 15)
    .fill({ color: hintBar.background, alpha: hintBar.backgroundAlpha })
    .stroke({ width: 1.5, color: hintBar.border, alpha: hintBar.borderAlpha });
  const hintText = new Text({
    text: CONTROLS_HINT,
    anchor: 0.5,
    style: createTextStyle(styles.hint),
  });
  hintContainer.addChild(hintBackground, hintText);

  const toast = new Text({
    text: '',
    anchor: 0.5,
    style: createTextStyle(styles.toast),
  });
  toast.position.set(WORLD_WIDTH / 2, 88);
  toast.visible = false;

  const overlay = new Container();
  overlay.visible = false;
  overlay.alpha = 0;

  const dim = new Graphics()
    .rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)
    .fill({ color: overlayTheme.dim, alpha: overlayTheme.dimAlpha });

  const winPanel = new Container();
  winPanel.position.set(WORLD_WIDTH / 2, 300);

  const panelBackground = new Graphics()
    .roundRect(-250, -118, 500, 236, 28)
    .fill({ color: overlayTheme.panel, alpha: overlayTheme.panelAlpha })
    .stroke({ width: 3, color: overlayTheme.panelBorder })
    .roundRect(-240, -108, 480, 216, 22)
    .stroke({
      width: 1.5,
      color: overlayTheme.panelInnerBorder,
      alpha: overlayTheme.panelInnerBorderAlpha,
    })
    .star(-208, -82, 4, 8, 2.6)
    .fill(overlayTheme.ornamentPrimary)
    .star(208, -82, 4, 8, 2.6)
    .fill(overlayTheme.ornamentPrimary)
    .star(-178, 82, 4, 5, 1.6)
    .fill(overlayTheme.ornamentSecondary)
    .star(182, 82, 4, 5, 1.6)
    .fill(overlayTheme.ornamentTertiary);

  const winTitle = new Text({
    text: copy.winTitle,
    anchor: 0.5,
    style: createTextStyle(styles.winTitle),
  });
  winTitle.position.set(0, -46);

  const winSubtitle = new Text({
    text: copy.winSubtitle,
    anchor: 0.5,
    style: createTextStyle(styles.winSubtitle),
  });
  winSubtitle.position.set(0, 8);

  const winPrompt = new Text({
    text: copy.winPrompt,
    anchor: 0.5,
    style: createTextStyle(styles.winPrompt),
  });
  winPrompt.position.set(0, 64);

  winPanel.addChild(panelBackground, winTitle, winSubtitle, winPrompt);
  overlay.addChild(dim, winPanel);

  container.addChild(
    hintContainer,
    title,
    subtitle,
    counterView,
    toast,
    overlay
  );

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
        sinceCollect >= 0 && sinceCollect < 0.28 ? 1 - sinceCollect / 0.28 : 0;
      counterView.scale.set(1 + 0.12 * easeOutCubic(collectPulse));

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
