import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../game/constants';
import {
  getPerk,
  getPresentationForPerks,
  type Perk,
  type PerkId,
} from '../game/perks';
import { resolveDollStyle } from '../game/presentation';
import type { GameState } from '../game/types';
import type { HudTheme, ThemeCopy } from '../themes/types';
import { createTextStyle } from './text';

const OVERLAY_FADE_TIME = 0.35;
const OVERLAY_POP_TIME = 0.4;
const OVERLAY_PANEL_SCALE_MIN = 0.94;
const CARD_WIDTH = 200;
const CARD_HEIGHT = 270;
const CARD_CENTERS = [-220, 0, 220] as const;

export interface PerkOverlayActions {
  onSelectPerk(perkId: PerkId): void;
}

export interface PerkOverlayView {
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

function effectText(perk: Perk, copy: ThemeCopy): string {
  if (perk.presentationShift > 0) {
    return `+${perk.presentationShift} ${copy.femLabel}`;
  }
  if (perk.presentationShift < 0) {
    return `+${Math.abs(perk.presentationShift)} ${copy.mascLabel}`;
  }
  return copy.perkNeutralEffect;
}

interface PerkCard {
  container: Container;
  background: Graphics;
  name: Text;
  effect: Text;
  description: Text;
  result: Text;
  perk: Perk | null;
  hovered: boolean;
  visualKey: string;
}

export function createPerkOverlay(
  hud: HudTheme,
  copy: ThemeCopy,
  actions: PerkOverlayActions
): PerkOverlayView {
  const overlay = new Container();
  overlay.visible = false;
  const { overlay: overlayTheme, styles } = hud;

  const dim = new Graphics()
    .rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)
    .fill({ color: overlayTheme.dim, alpha: overlayTheme.dimAlpha });
  dim.eventMode = 'static';
  dim.cursor = 'default';
  dim.hitArea = new Rectangle(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  const panel = new Container();
  panel.position.set(WORLD_WIDTH / 2, 300);

  const panelBackground = new Graphics()
    .roundRect(-350, -235, 700, 470, 30)
    .fill({ color: overlayTheme.panel, alpha: overlayTheme.panelAlpha })
    .stroke({ width: 3, color: overlayTheme.panelBorder })
    .roundRect(-340, -225, 680, 450, 24)
    .stroke({
      width: 1.5,
      color: overlayTheme.panelInnerBorder,
      alpha: overlayTheme.panelInnerBorderAlpha,
    })
    .star(-308, -198, 4, 8, 2.6)
    .fill(overlayTheme.ornamentPrimary)
    .star(308, -198, 4, 8, 2.6)
    .fill(overlayTheme.ornamentPrimary);

  const title = new Text({
    text: copy.levelUpTitle,
    anchor: 0.5,
    style: createTextStyle(styles.overlayTitle),
  });
  title.position.set(0, -198);

  const subtitle = new Text({
    text: '',
    anchor: 0.5,
    style: createTextStyle(styles.overlaySubtitle),
  });
  subtitle.position.set(0, -150);

  const cards: PerkCard[] = CARD_CENTERS.map((centerX) => {
    const container = new Container();
    container.position.set(centerX, 12);
    container.eventMode = 'static';
    container.cursor = 'pointer';
    container.hitArea = new Rectangle(
      -CARD_WIDTH / 2,
      -CARD_HEIGHT / 2,
      CARD_WIDTH,
      CARD_HEIGHT
    );

    const background = new Graphics();
    const name = new Text({
      text: '',
      anchor: 0.5,
      style: createTextStyle(styles.perkCardName),
    });
    name.position.set(0, -78);
    const effect = new Text({
      text: '',
      anchor: 0.5,
      style: createTextStyle(styles.perkCardEffect),
    });
    effect.position.set(0, -38);
    const description = new Text({
      text: '',
      anchor: 0.5,
      style: createTextStyle(styles.perkCardDescription),
    });
    description.position.set(0, 18);
    const result = new Text({
      text: '',
      anchor: 0.5,
      style: createTextStyle(styles.perkCardResult),
    });
    result.position.set(0, 88);

    container.addChild(background, name, effect, description, result);
    panel.addChild(container);

    const card: PerkCard = {
      container,
      background,
      name,
      effect,
      description,
      result,
      perk: null,
      hovered: false,
      visualKey: '',
    };
    container.on('pointerover', () => {
      card.hovered = true;
      drawCardBackground(card, overlayTheme);
    });
    container.on('pointerout', () => {
      card.hovered = false;
      drawCardBackground(card, overlayTheme);
    });
    container.on('pointertap', () => {
      if (card.perk) {
        actions.onSelectPerk(card.perk.id as PerkId);
      }
    });
    return card;
  });

  const prompt = new Text({
    text: copy.perkChoosePrompt,
    anchor: 0.5,
    style: createTextStyle(styles.overlayPrompt),
  });
  prompt.position.set(0, 204);

  panel.addChild(panelBackground, title, subtitle, prompt);
  panel.setChildIndex(panelBackground, 0);
  overlay.addChild(dim, panel);

  let lastKey = '';

  function refreshCard(card: PerkCard, state: GameState): void {
    const perk = card.perk;
    if (!perk) {
      card.container.visible = false;
      return;
    }
    const key = [
      perk.id,
      state.dollStyle,
      state.perks.join(','),
      state.stage,
      state.level,
    ].join('|');
    if (card.visualKey !== key) {
      card.visualKey = key;
      card.name.text = perk.name;
      card.effect.text = effectText(perk, copy);
      card.description.text = perk.description;
      const previewScore = getPresentationForPerks(
        [...state.perks, perk.id as PerkId],
        state.debugScoreShift
      );
      const previewDoll = resolveDollStyle(state.dollStyle, previewScore);
      const dollLabel =
        previewDoll === 'feminine'
          ? copy.dollFeminineLabel
          : copy.dollMasculineLabel;
      card.result.text = `${copy.mascLabel} ${previewScore.mascPercent}% · ${copy.femLabel} ${previewScore.femPercent}%\n${dollLabel}`;
      drawCardBackground(card, overlayTheme);
    }
  }

  return {
    container: overlay,
    update(state: GameState): void {
      const visible =
        state.status === 'round-over' && state.roundPhase === 'perk';
      overlay.visible = visible;
      if (!visible) {
        lastKey = '';
        return;
      }

      const key = [
        state.stage,
        state.level,
        state.perks.join(','),
        state.perkOffer.join(','),
        state.dollStyle,
      ].join('|');
      if (key !== lastKey) {
        lastKey = key;
        cards.forEach((card, index) => {
          const perkId = state.perkOffer[index];
          card.perk = perkId ? (getPerk(perkId) ?? null) : null;
          card.visualKey = '';
          card.container.visible = Boolean(card.perk);
          if (card.perk) {
            refreshCard(card, state);
          }
        });
      }

      title.text = copy.levelUpTitle;
      subtitle.text = `${copy.levelLabel} ${state.level} · ${copy.stageLabel} ${state.stage} / 9`;

      const fade = clamp(state.roundOverTimer / OVERLAY_FADE_TIME, 0, 1);
      overlay.alpha = easeOutCubic(fade);
      const pop = clamp(state.roundOverTimer / OVERLAY_POP_TIME, 0, 1);
      panel.scale.set(
        OVERLAY_PANEL_SCALE_MIN +
          (1 - OVERLAY_PANEL_SCALE_MIN) * easeOutCubic(pop)
      );
    },
  };
}

function drawCardBackground(
  card: PerkCard,
  overlayTheme: HudTheme['overlay']
): void {
  card.background
    .clear()
    .roundRect(-CARD_WIDTH / 2, -CARD_HEIGHT / 2, CARD_WIDTH, CARD_HEIGHT, 18)
    .fill({ color: overlayTheme.panel, alpha: 0.72 })
    .stroke({
      width: card.hovered ? 2.4 : 1.6,
      color: card.hovered
        ? overlayTheme.ornamentSecondary
        : overlayTheme.panelInnerBorder,
      alpha: card.hovered ? 1 : 0.72,
    });
}
