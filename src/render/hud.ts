import { Container, Graphics, Text } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../game/constants';
import type { GameState } from '../game/types';
import type { HudTextStyle, HudTheme, ThemeCopy } from '../themes/types';

const OVERLAY_PANEL_SCALE_MIN = 0.92;
const OVERLAY_FADE_TIME = 0.35;
const OVERLAY_POP_TIME = 0.4;
const LOW_TIME_WARNING_SECONDS = 10;
const CONTROLS_HINT =
  'A / D  move   ·   W  jump   ·   S  drop + fast-fall   ·   R  restart';

export interface HudView {
  container: Container;
  update(state: GameState): void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function easeOutCubic(value: number): number {
  const inverse = 1 - clamp(value, 0, 1);
  return 1 - inverse * inverse * inverse;
}

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return `${minutes}:${remainder.toString().padStart(2, '0')}`;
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
  totalYarn: number,
  timeLimit: number,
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

  const timerView = new Container();
  timerView.position.set(558, 43);

  const timerBackground = new Graphics()
    .roundRect(-54, -23, 108, 46, 23)
    .fill({ color: counter.background, alpha: counter.backgroundAlpha })
    .stroke({ width: 2, color: counter.border, alpha: counter.borderAlpha })
    .roundRect(-50, -19, 100, 38, 19)
    .stroke({
      width: 1,
      color: counter.innerBorder,
      alpha: counter.innerBorderAlpha,
    });

  const timerLabel = new Text({
    text: copy.timerLabel,
    style: createTextStyle(styles.timerLabel),
  });
  timerLabel.anchor.set(0.5, 0);
  timerLabel.position.set(0, -15);

  const timerValue = new Text({
    text: formatTime(timeLimit),
    style: createTextStyle(styles.timerValue),
  });
  timerValue.anchor.set(0.5, 0);
  timerValue.position.set(0, -2);

  timerView.addChild(timerBackground, timerLabel, timerValue);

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
    text: `0 / ${totalYarn}`,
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

  const overlay = new Container();
  overlay.visible = false;
  overlay.alpha = 0;

  const dim = new Graphics()
    .rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)
    .fill({ color: overlayTheme.dim, alpha: overlayTheme.dimAlpha });

  const panel = new Container();
  panel.position.set(WORLD_WIDTH / 2, 300);

  const panelBackground = new Graphics()
    .roundRect(-280, -118, 560, 236, 28)
    .fill({ color: overlayTheme.panel, alpha: overlayTheme.panelAlpha })
    .stroke({ width: 3, color: overlayTheme.panelBorder })
    .roundRect(-270, -108, 540, 216, 22)
    .stroke({
      width: 1.5,
      color: overlayTheme.panelInnerBorder,
      alpha: overlayTheme.panelInnerBorderAlpha,
    })
    .star(-238, -82, 4, 8, 2.6)
    .fill(overlayTheme.ornamentPrimary)
    .star(238, -82, 4, 8, 2.6)
    .fill(overlayTheme.ornamentPrimary)
    .star(-208, 82, 4, 5, 1.6)
    .fill(overlayTheme.ornamentSecondary)
    .star(212, 82, 4, 5, 1.6)
    .fill(overlayTheme.ornamentTertiary);

  const overlayTitle = new Text({
    text: copy.allYarnTitle,
    anchor: 0.5,
    style: createTextStyle(styles.overlayTitle),
  });
  overlayTitle.position.set(0, -46);

  const overlaySubtitle = new Text({
    text: '',
    anchor: 0.5,
    style: createTextStyle(styles.overlaySubtitle),
  });
  overlaySubtitle.position.set(0, 8);

  const overlayPrompt = new Text({
    text: copy.roundOverPrompt,
    anchor: 0.5,
    style: createTextStyle(styles.overlayPrompt),
  });
  overlayPrompt.position.set(0, 64);

  panel.addChild(panelBackground, overlayTitle, overlaySubtitle, overlayPrompt);
  overlay.addChild(dim, panel);

  container.addChild(
    hintContainer,
    title,
    subtitle,
    timerView,
    counterView,
    overlay
  );

  let lastCount = -1;
  let lastCollectTime = Number.NEGATIVE_INFINITY;

  return {
    container,
    update(state: GameState): void {
      const count = state.collectedYarnIds.length;

      if (lastCount >= 0 && count > lastCount) {
        lastCollectTime = state.time;
      }
      if (count < lastCount) {
        lastCollectTime = Number.NEGATIVE_INFINITY;
      }
      lastCount = count;

      counterValue.text = `${count} / ${totalYarn}`;
      const sinceCollect = state.time - lastCollectTime;
      const collectPulse =
        sinceCollect >= 0 && sinceCollect < 0.28 ? 1 - sinceCollect / 0.28 : 0;
      counterView.scale.set(1 + 0.12 * easeOutCubic(collectPulse));

      timerValue.text = formatTime(state.timeRemaining);
      const lowTime =
        state.status === 'playing' &&
        state.timeRemaining <= LOW_TIME_WARNING_SECONDS;
      if (lowTime) {
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 11);
        timerView.scale.set(1 + 0.03 * pulse);
        timerValue.alpha = 0.72 + 0.28 * pulse;
      } else {
        timerView.scale.set(1);
        timerValue.alpha = 1;
      }

      const roundOver = state.status === 'round-over';
      overlay.visible = roundOver;
      if (roundOver) {
        overlayTitle.text =
          state.roundResult === 'all-yarn'
            ? copy.allYarnTitle
            : copy.timeUpTitle;
        overlaySubtitle.text = `${count} / ${totalYarn} threads gathered`;

        const fade = clamp(state.roundOverTimer / OVERLAY_FADE_TIME, 0, 1);
        overlay.alpha = easeOutCubic(fade);
        const pop = clamp(state.roundOverTimer / OVERLAY_POP_TIME, 0, 1);
        panel.scale.set(
          OVERLAY_PANEL_SCALE_MIN +
            (1 - OVERLAY_PANEL_SCALE_MIN) * easeOutCubic(pop)
        );
        overlayPrompt.alpha = 0.65 + 0.35 * Math.sin(state.time * 4.2);
      }
    },
  };
}
