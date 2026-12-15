import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { WORLD_WIDTH } from '../game/constants';
import type { GameState, Level } from '../game/types';
import type { HudTheme, ThemeCopy } from '../themes/types';
import { createTextStyle } from './text';

const LOW_TIME_WARNING_SECONDS = 10;
const CONTROLS_HINT = 'A / D move · W jump · S drop · Tab wardrobe · R restart';

export interface HudActions {
  onToggleWardrobe(): void;
}

export interface HudView {
  container: Container;
  update(state: GameState, level: Level): void;
}

function easeOutCubic(value: number): number {
  const inverse = 1 - Math.min(Math.max(value, 0), 1);
  return 1 - inverse * inverse * inverse;
}

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return `${minutes}:${remainder.toString().padStart(2, '0')}`;
}

export function createHudView(
  hud: HudTheme,
  copy: ThemeCopy,
  collectibleIcon: Container,
  actions: HudActions
): HudView {
  const container = new Container();
  const { styles, counter, hintBar } = hud;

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

  const stageText = new Text({
    text: '',
    anchor: 0.5,
    style: createTextStyle(styles.collectibleLabel),
  });
  stageText.position.set(WORLD_WIDTH / 2, 18);

  const levelText = new Text({
    text: '',
    anchor: 0.5,
    style: createTextStyle(styles.collectibleLabel),
  });
  levelText.position.set(WORLD_WIDTH / 2, 34);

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
    text: formatTime(0),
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
    text: '0 / 0',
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
    .roundRect(-280, -15, 560, 30, 15)
    .fill({ color: hintBar.background, alpha: hintBar.backgroundAlpha })
    .stroke({ width: 1.5, color: hintBar.border, alpha: hintBar.borderAlpha });
  const hintText = new Text({
    text: CONTROLS_HINT,
    anchor: 0.5,
    style: createTextStyle(styles.hint),
  });
  hintContainer.addChild(hintBackground, hintText);

  const wardrobeButton = new Container();
  wardrobeButton.position.set(20, 559);
  wardrobeButton.eventMode = 'static';
  wardrobeButton.cursor = 'pointer';
  wardrobeButton.hitArea = new Rectangle(0, 0, 84, 30);
  const wardrobeButtonBackground = new Graphics()
    .roundRect(0, 0, 84, 30, 15)
    .fill({ color: hintBar.background, alpha: hintBar.backgroundAlpha })
    .stroke({ width: 1.5, color: hintBar.border, alpha: hintBar.borderAlpha });
  const wardrobeButtonLabel = new Text({
    text: 'Wardrobe',
    anchor: 0.5,
    style: createTextStyle(styles.hint),
  });
  wardrobeButtonLabel.position.set(42, 15);
  wardrobeButton.addChild(wardrobeButtonBackground, wardrobeButtonLabel);
  wardrobeButton.on('pointertap', () => actions.onToggleWardrobe());
  wardrobeButton.on('pointerover', () => {
    wardrobeButtonBackground.tint = 0xffe8b0;
  });
  wardrobeButton.on('pointerout', () => {
    wardrobeButtonBackground.tint = 0xffffff;
  });

  container.addChild(
    hintContainer,
    wardrobeButton,
    title,
    subtitle,
    stageText,
    levelText,
    timerView,
    counterView
  );

  let lastCount = -1;
  let lastCollectTime = Number.NEGATIVE_INFINITY;

  return {
    container,
    update(state: GameState, level: Level): void {
      const count = state.collectedYarnIds.length;

      if (lastCount >= 0 && count > lastCount) {
        lastCollectTime = state.time;
      }
      if (count < lastCount) {
        lastCollectTime = Number.NEGATIVE_INFINITY;
      }
      lastCount = count;

      stageText.text = `${copy.stageLabel} ${state.stage} / 9`;
      levelText.text = `${copy.levelLabel} ${state.level}`;

      counterValue.text = `${count} / ${level.yarn.length}`;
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

      wardrobeButton.visible = state.status === 'playing';
    },
  };
}
