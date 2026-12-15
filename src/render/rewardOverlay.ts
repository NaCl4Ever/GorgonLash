import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../game/constants';
import { getPresentationForPerks } from '../game/perks';
import type { PresentationScore } from '../game/presentation';
import { BOSS_STAGE, getStageLevel } from '../game/stages';
import type { GameState, Level } from '../game/types';
import {
  BODY_PART_LABELS,
  equipWardrobeItem,
  getWardrobeItem,
  isWardrobeItemEligible,
  unequipWardrobeItem,
  type OutfitState,
  type WardrobeItem,
  type WardrobeItemId,
} from '../game/wardrobe';
import type { PlayerArt } from '../themes/types';
import type { HudTheme, ThemeCopy } from '../themes/types';
import { createPaperdollView, type PaperdollView } from './paperdoll';
import { createRigPaperdollView } from './rigPaperdoll';
import type { RigBundle } from '../rig/types';
import { createTextStyle } from './text';

const OVERLAY_FADE_TIME = 0.35;
const OVERLAY_POP_TIME = 0.4;
const OVERLAY_PANEL_SCALE_MIN = 0.94;
const CARD_WIDTH = 200;
const CARD_HEIGHT = 230;
const CARD_CENTERS = [-220, 0, 220] as const;

export interface RewardOverlayActions {
  onSelect(itemId: WardrobeItemId): void;
  onContinue(): void;
}

export interface RewardOverlayView {
  container: Container;
  update(state: GameState, level?: Level): void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function easeOutCubic(value: number): number {
  const inverse = 1 - clamp(value, 0, 1);
  return 1 - inverse * inverse * inverse;
}

function previewOutfit(outfit: OutfitState, item: WardrobeItem): OutfitState {
  const equipped = equipWardrobeItem(outfit, item.id);
  if (item.slot === 'underUpper' && equipped.upperBody) {
    return unequipWardrobeItem(equipped, 'upperBody');
  }
  if (item.slot === 'underLower' && equipped.lowerBody) {
    return unequipWardrobeItem(equipped, 'lowerBody');
  }
  return equipped;
}

function requirementText(item: WardrobeItem, copy: ThemeCopy): string {
  if (!item.requirement) {
    return '';
  }
  const side = item.requirement.side === 'fem' ? copy.femLabel : copy.mascLabel;
  return `${copy.rewardLockedLabel} ${item.requirement.threshold}% ${side}`;
}

interface RewardCard {
  container: Container;
  background: Graphics;
  preview: PaperdollView;
  name: Text;
  slot: Text;
  replace: Text;
  requirement: Text;
  item: WardrobeItem | null;
  hovered: boolean;
  disabled: boolean;
  visualKey: string;
}

export function createRewardOverlay(
  hud: HudTheme,
  copy: ThemeCopy,
  art: PlayerArt,
  rigBundle: RigBundle | undefined,
  actions: RewardOverlayActions
): RewardOverlayView {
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
    .fill(overlayTheme.ornamentPrimary)
    .star(-272, 208, 4, 5, 1.6)
    .fill(overlayTheme.ornamentSecondary)
    .star(276, 208, 4, 5, 1.6)
    .fill(overlayTheme.ornamentTertiary);

  const title = new Text({
    text: copy.allYarnTitle,
    anchor: 0.5,
    style: createTextStyle(styles.overlayTitle),
  });
  title.position.set(0, -198);

  const subtitle = new Text({
    text: '',
    anchor: 0.5,
    style: createTextStyle(styles.overlaySubtitle),
  });
  subtitle.position.set(0, -152);

  const cards: RewardCard[] = CARD_CENTERS.map((centerX) => {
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
    const preview = rigBundle
      ? createRigPaperdollView(
          rigBundle.createSkeleton({ animation: 'idle', autoUpdate: false }),
          art,
          0.72
        )
      : createPaperdollView(art, 0.72);
    preview.container.position.set(0, 5);
    const name = new Text({
      text: '',
      anchor: 0.5,
      style: createTextStyle(styles.rewardCardName),
    });
    name.position.set(0, 38);
    const slot = new Text({
      text: '',
      anchor: 0.5,
      style: createTextStyle(styles.rewardCardSlot),
    });
    slot.position.set(0, 70);
    const replace = new Text({
      text: '',
      anchor: 0.5,
      style: createTextStyle(styles.rewardCardReplace),
    });
    replace.position.set(0, 86);
    const requirement = new Text({
      text: '',
      anchor: 0.5,
      style: createTextStyle(styles.rewardCardReplace),
    });
    requirement.position.set(0, 104);

    container.addChild(
      background,
      preview.container,
      name,
      slot,
      replace,
      requirement
    );
    panel.addChild(container);

    const card: RewardCard = {
      container,
      background,
      preview,
      name,
      slot,
      replace,
      requirement,
      item: null,
      hovered: false,
      disabled: false,
      visualKey: '',
    };
    container.on('pointerover', () => {
      if (card.disabled) {
        return;
      }
      card.hovered = true;
      drawCardBackground(card, overlayTheme, false);
    });
    container.on('pointerout', () => {
      card.hovered = false;
      drawCardBackground(card, overlayTheme, false);
    });
    container.on('pointertap', () => {
      if (card.item && card.container.eventMode === 'static') {
        actions.onSelect(card.item.id as WardrobeItemId);
      }
    });
    return card;
  });

  const prompt = new Text({
    text: '',
    anchor: 0.5,
    style: createTextStyle(styles.overlayPrompt),
  });
  prompt.position.set(0, 150);

  const button = new Container();
  button.position.set(0, 192);
  button.eventMode = 'static';
  button.cursor = 'pointer';
  button.hitArea = new Rectangle(-110, -20, 220, 40);
  const buttonBackground = new Graphics()
    .roundRect(-110, -20, 220, 40, 20)
    .fill({ color: overlayTheme.panel, alpha: 0.92 })
    .stroke({ width: 2, color: overlayTheme.panelBorder });
  const buttonLabel = new Text({
    text: copy.continueLabel,
    anchor: 0.5,
    style: createTextStyle(styles.buttonLabel),
  });
  button.addChild(buttonBackground, buttonLabel);
  button.on('pointerover', () => {
    buttonBackground.tint = 0xffe8b0;
  });
  button.on('pointerout', () => {
    buttonBackground.tint = 0xffffff;
  });
  button.on('pointertap', () => actions.onContinue());
  panel.addChild(button);

  panel.addChild(panelBackground, title, subtitle, prompt);
  // Keep the panel background behind the cards/button after all additions.
  panel.setChildIndex(panelBackground, 0);

  overlay.addChild(dim, panel);

  let lastKey = '';

  function refreshCard(
    card: RewardCard,
    state: GameState,
    score: PresentationScore
  ): void {
    const item = card.item;
    if (!item) {
      card.container.visible = false;
      return;
    }

    const selected = state.selectedRewardId === item.id;
    const eligible = isWardrobeItemEligible(item, score);
    const disabled = !eligible || state.selectedRewardId !== null;
    const key = [
      item.id,
      selected,
      disabled,
      eligible,
      state.dollStyle,
      state.outfit.upperBody ?? '',
      state.outfit.lowerBody ?? '',
      state.outfit[item.slot] ?? '',
    ].join('|');
    if (card.visualKey !== key) {
      card.visualKey = key;
      card.disabled = disabled;
      card.hovered = false;
      card.name.text = item.name;
      card.slot.text = item.legendary
        ? `${copy.legendLabel.toUpperCase()} · ${
            BODY_PART_LABELS[item.slot as keyof typeof BODY_PART_LABELS]
          }`
        : BODY_PART_LABELS[item.slot as keyof typeof BODY_PART_LABELS];
      const current = state.outfit[item.slot];
      const replaces =
        current && current !== item.id ? getWardrobeItem(current)?.name : null;
      card.replace.text = replaces ? `Replaces ${replaces}` : 'New slot';
      card.requirement.text = requirementText(item, copy);
      card.requirement.visible = Boolean(item.requirement);
      card.container.alpha = disabled && !selected ? 0.46 : 1;
      card.container.eventMode = disabled ? 'none' : 'static';
      card.container.cursor = disabled ? 'default' : 'pointer';
      drawCardBackground(card, overlayTheme, selected);
    }
    if (rigBundle) {
      card.preview.sync(
        previewOutfit(state.outfit, item),
        state.dollStyle,
        score.femPercent
      );
    } else {
      card.preview.sync(previewOutfit(state.outfit, item), state.dollStyle);
    }
  }

  return {
    container: overlay,
    update(state: GameState, level: Level = getStageLevel(state.stage)): void {
      const visible =
        state.status === 'round-over' &&
        (state.roundPhase === 'reward' ||
          state.roundPhase === 'failure' ||
          state.roundPhase === 'victory');
      overlay.visible = visible;
      if (!visible) {
        lastKey = '';
        return;
      }

      const score: PresentationScore = getPresentationForPerks(
        state.perks,
        state.debugScoreShift
      );
      const outfitKey = Object.entries(state.outfit)
        .map(([slot, item]) => `${slot}:${item}`)
        .join('|');
      const key = [
        state.roundPhase,
        state.stage,
        state.rewardOffer.join(','),
        state.selectedRewardId ?? '',
        state.dollStyle,
        outfitKey,
        score.mascPercent,
        score.femPercent,
      ].join('|');

      if (key !== lastKey) {
        lastKey = key;
        cards.forEach((card, index) => {
          if (state.roundPhase !== 'reward') {
            card.item = null;
            card.container.visible = false;
            return;
          }
          const itemId = state.rewardOffer[index];
          card.item = itemId ? (getWardrobeItem(itemId) ?? null) : null;
          card.visualKey = '';
          card.container.visible = Boolean(card.item);
          if (card.item) {
            refreshCard(card, state, score);
          }
        });
      }

      if (state.roundPhase === 'victory') {
        title.text = copy.victoryTitle;
        subtitle.text = copy.victorySubtitle;
        prompt.text = copy.victoryPrompt;
        buttonLabel.text = copy.newRunLabel;
        button.visible = true;
      } else if (state.roundPhase === 'failure') {
        title.text = copy.timeUpTitle;
        subtitle.text = 'The vestments remain unfinished';
        prompt.text = copy.rewardFailurePrompt;
        buttonLabel.text = copy.newRunLabel;
        button.visible = true;
      } else {
        const bossReward = state.stage === BOSS_STAGE;
        title.text = bossReward ? copy.legendaryTitle : copy.allYarnTitle;
        subtitle.text = `${state.collectedYarnIds.length} / ${level.yarn.length} threads gathered`;
        if (state.selectedRewardId) {
          prompt.text = bossReward
            ? copy.legendaryContinuePrompt
            : copy.rewardContinuePrompt;
        } else {
          prompt.text = bossReward
            ? copy.legendaryChoosePrompt
            : copy.rewardChoosePrompt;
        }
        buttonLabel.text = bossReward
          ? copy.completeRunLabel
          : copy.continueLabel;
        button.visible = state.selectedRewardId !== null;
      }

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
  card: RewardCard,
  overlayTheme: HudTheme['overlay'],
  selected: boolean
): void {
  const disabled = card.disabled && !selected;
  const fill = selected ? overlayTheme.ornamentPrimary : overlayTheme.panel;
  const border = selected
    ? overlayTheme.ornamentPrimary
    : disabled
      ? overlayTheme.panelInnerBorder
      : card.hovered
        ? overlayTheme.ornamentSecondary
        : overlayTheme.panelInnerBorder;

  card.background
    .clear()
    .roundRect(-CARD_WIDTH / 2, -CARD_HEIGHT / 2, CARD_WIDTH, CARD_HEIGHT, 18)
    .fill({ color: fill, alpha: selected ? 0.2 : disabled ? 0.45 : 0.72 })
    .stroke({
      width: selected ? 3 : card.hovered && !disabled ? 2.4 : 1.6,
      color: border,
      alpha: disabled ? 0.4 : selected || card.hovered ? 1 : 0.72,
    });
}
