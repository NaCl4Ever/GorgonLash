import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../game/constants';
import type { GameState } from '../game/types';
import {
  BODY_PART_LABELS,
  equipWardrobeItem,
  getWardrobeItem,
  unequipWardrobeItem,
  type OutfitState,
  type WardrobeItem,
  type WardrobeItemId,
} from '../game/wardrobe';
import type { PlayerArt } from '../themes/types';
import type { HudTheme, ThemeCopy } from '../themes/types';
import { createPaperdollView, type PaperdollView } from './paperdoll';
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
  update(state: GameState): void;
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

interface RewardCard {
  container: Container;
  background: Graphics;
  preview: PaperdollView;
  name: Text;
  slot: Text;
  replace: Text;
  item: WardrobeItem | null;
  hovered: boolean;
  visualKey: string;
}

export function createRewardOverlay(
  hud: HudTheme,
  copy: ThemeCopy,
  art: PlayerArt,
  totalYarn: number,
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
    const preview = createPaperdollView(art, 0.72);
    preview.container.position.set(0, 5);
    const name = new Text({
      text: '',
      anchor: 0.5,
      style: createTextStyle(styles.rewardCardName),
    });
    name.position.set(0, 40);
    const slot = new Text({
      text: '',
      anchor: 0.5,
      style: createTextStyle(styles.rewardCardSlot),
    });
    slot.position.set(0, 78);
    const replace = new Text({
      text: '',
      anchor: 0.5,
      style: createTextStyle(styles.rewardCardReplace),
    });
    replace.position.set(0, 98);

    container.addChild(background, preview.container, name, slot, replace);
    panel.addChild(container);

    const card: RewardCard = {
      container,
      background,
      preview,
      name,
      slot,
      replace,
      item: null,
      hovered: false,
      visualKey: '',
    };
    container.on('pointerover', () => {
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
  button.hitArea = new Rectangle(-95, -20, 190, 40);
  const buttonBackground = new Graphics()
    .roundRect(-95, -20, 190, 40, 20)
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

  let lastOfferKey = '';
  let lastSelected: WardrobeItemId | null = null;
  let lastOutfitKey = '';

  function refreshCard(card: RewardCard, state: GameState): void {
    const item = card.item;
    if (!item) {
      card.container.visible = false;
      return;
    }

    const selected = state.selectedRewardId === item.id;
    const locked = state.selectedRewardId !== null;
    const key = `${item.id}|${selected}|${locked}|${state.outfit.upperBody ?? ''}|${state.outfit.lowerBody ?? ''}`;
    if (card.visualKey !== key) {
      card.visualKey = key;
      card.name.text = item.name;
      card.slot.text =
        BODY_PART_LABELS[item.slot as keyof typeof BODY_PART_LABELS];
      const current = state.outfit[item.slot];
      const replaces =
        current && current !== item.id ? getWardrobeItem(current)?.name : null;
      card.replace.text = replaces ? `Replaces ${replaces}` : 'New slot';
      card.container.alpha = locked && !selected ? 0.42 : 1;
      card.container.eventMode = locked ? 'none' : 'static';
      card.container.cursor = locked ? 'default' : 'pointer';
      drawCardBackground(card, overlayTheme, selected);
    }
    card.preview.sync(previewOutfit(state.outfit, item));
  }

  return {
    container: overlay,
    update(state: GameState): void {
      const roundOver = state.status === 'round-over';
      overlay.visible = roundOver;
      if (!roundOver) {
        lastOfferKey = '';
        lastSelected = null;
        lastOutfitKey = '';
        return;
      }

      const success = state.roundResult === 'all-yarn';
      const offerKey = state.rewardOffer.join('|');
      const outfitKey = Object.entries(state.outfit)
        .map(([slot, item]) => `${slot}:${item}`)
        .join('|');

      if (
        offerKey !== lastOfferKey ||
        state.selectedRewardId !== lastSelected ||
        outfitKey !== lastOutfitKey
      ) {
        lastOfferKey = offerKey;
        lastSelected = state.selectedRewardId;
        lastOutfitKey = outfitKey;

        cards.forEach((card, index) => {
          const itemId = state.rewardOffer[index];
          card.item =
            success && itemId ? (getWardrobeItem(itemId) ?? null) : null;
          card.visualKey = '';
          card.container.visible = Boolean(card.item);
          if (card.item) {
            refreshCard(card, state);
          }
        });
      }

      title.text = success ? copy.allYarnTitle : copy.timeUpTitle;
      if (success) {
        subtitle.text = `${state.collectedYarnIds.length} / ${totalYarn} threads gathered`;
        prompt.text = state.selectedRewardId
          ? copy.rewardContinuePrompt
          : copy.rewardChoosePrompt;
        buttonLabel.text = copy.continueLabel;
        button.visible = state.selectedRewardId !== null;
      } else {
        subtitle.text = 'The vestments remain unfinished';
        prompt.text = copy.rewardFailurePrompt;
        buttonLabel.text = copy.newRunLabel;
        button.visible = true;
        cards.forEach((card) => {
          card.container.visible = false;
        });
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
  const fill = selected ? overlayTheme.ornamentPrimary : overlayTheme.panel;
  const border = selected
    ? overlayTheme.ornamentPrimary
    : card.hovered
      ? overlayTheme.ornamentSecondary
      : overlayTheme.panelInnerBorder;

  card.background
    .clear()
    .roundRect(-CARD_WIDTH / 2, -CARD_HEIGHT / 2, CARD_WIDTH, CARD_HEIGHT, 18)
    .fill({ color: fill, alpha: selected ? 0.2 : 0.72 })
    .stroke({
      width: selected ? 3 : card.hovered ? 2.4 : 1.6,
      color: border,
      alpha: selected || card.hovered ? 1 : 0.72,
    });
}
