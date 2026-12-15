import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../game/constants';
import {
  getPresentationForPerks,
  PERKS,
  type Perk,
  type PerkId,
} from '../game/perks';
import type { GameState } from '../game/types';
import {
  BODY_PART_LABELS,
  BODY_PARTS,
  WARDROBE_ITEMS,
  type WardrobeItem,
  type WardrobeSlot,
} from '../game/wardrobe';
import type {
  HudTextStyle,
  HudTheme,
  PlayerArt,
  ThemeCopy,
} from '../themes/types';
import { createPaperdollView } from './paperdoll';
import { createRigPaperdollView } from './rigPaperdoll';
import type { RigBundle } from '../rig/types';
import { createTextStyle } from './text';

const SLOT_TABS: readonly { slot: WardrobeSlot; label: string }[] = [
  { slot: 'base', label: 'Body' },
  ...BODY_PARTS.map((slot) => ({
    slot,
    label: BODY_PART_LABELS[slot],
  })),
];

const PERK_LIST = Object.values(PERKS) as Perk[];

const RIGHT_X = -140;
const TAB_WIDTH = 122;
const TAB_HEIGHT = 24;
const TAB_GAP_X = 4;
const TAB_GAP_Y = 6;
const ITEM_WIDTH = 247;
const ITEM_HEIGHT = 30;
const ITEM_GAP_X = 8;
const ITEM_GAP_Y = 4;
const PERK_WIDTH = 247;
const PERK_HEIGHT = 32;
const PERK_GAP_X = 8;
const PERK_GAP_Y = 5;
const ITEM_BUTTON_COUNT = 5;
const SCORE_BUTTON_WIDTH = 47;
const SCORE_BUTTON_HEIGHT = 26;
const SCORE_BUTTON_GAP = 6;
const BAR_X = -362;
const BAR_Y = 167;
const BAR_WIDTH = 208;
const BAR_HEIGHT = 14;

export interface DebugOverlayActions {
  onClose(): void;
  onEquip(itemId: string): void;
  onUnequip(slot: WardrobeSlot): void;
  onSetScoreShift(shift: number): void;
  onResetScoreShift(): void;
  onTogglePerk(perkId: PerkId, enabled: boolean): void;
}

export interface DebugOverlayView {
  container: Container;
  update(state: GameState): void;
}

interface DebugButton {
  container: Container;
  setText(text: string): void;
  setActive(active: boolean): void;
  setVisible(visible: boolean): void;
  setAction(action: (() => void) | null): void;
}

function formatSigned(value: number): string {
  return value > 0 ? `+${value}` : `${value}`;
}

function perkEffectText(perk: Perk, copy: ThemeCopy): string {
  if (perk.presentationShift > 0) {
    return `+${perk.presentationShift} ${copy.femLabel}`;
  }
  if (perk.presentationShift < 0) {
    return `+${Math.abs(perk.presentationShift)} ${copy.mascLabel}`;
  }
  return copy.perkNeutralEffect;
}

function itemLabel(item: WardrobeItem, copy: ThemeCopy): string {
  return item.legendary ? `${item.name} · ${copy.legendLabel}` : item.name;
}

function createDebugButton(
  width: number,
  height: number,
  style: HudTextStyle,
  overlayTheme: HudTheme['overlay']
): DebugButton {
  const container = new Container();
  container.eventMode = 'static';
  container.cursor = 'pointer';
  container.hitArea = new Rectangle(0, 0, width, height);

  const background = new Graphics();
  const label = new Text({
    text: '',
    anchor: 0.5,
    style: createTextStyle(style),
  });
  label.position.set(width / 2, height / 2);

  let active = false;
  let hovered = false;
  let action: (() => void) | null = null;

  const redraw = (): void => {
    background
      .clear()
      .roundRect(0, 0, width, height, 9)
      .fill({
        color: active ? overlayTheme.ornamentPrimary : overlayTheme.panel,
        alpha: active ? 0.26 : 0.62,
      })
      .stroke({
        width: active ? 2.2 : 1.3,
        color: active
          ? overlayTheme.ornamentPrimary
          : hovered
            ? overlayTheme.ornamentSecondary
            : overlayTheme.panelInnerBorder,
        alpha: active || hovered ? 1 : 0.62,
      });
  };

  container.addChild(background, label);
  container.on('pointerover', () => {
    hovered = true;
    redraw();
  });
  container.on('pointerout', () => {
    hovered = false;
    redraw();
  });
  container.on('pointertap', () => action?.());
  redraw();

  return {
    container,
    setText(text: string): void {
      label.text = text;
    },
    setActive(nextActive: boolean): void {
      if (active === nextActive) {
        return;
      }
      active = nextActive;
      redraw();
    },
    setVisible(visible: boolean): void {
      container.visible = visible;
    },
    setAction(nextAction: (() => void) | null): void {
      action = nextAction;
    },
  };
}

export function createDebugOverlay(
  hud: HudTheme,
  copy: ThemeCopy,
  art: PlayerArt,
  rigBundle: RigBundle | undefined,
  actions: DebugOverlayActions
): DebugOverlayView {
  const overlay = new Container();
  overlay.visible = false;
  const { overlay: overlayTheme, styles } = hud;

  let selectedSlot: WardrobeSlot = 'upperBody';
  let lastKey = '';
  let currentScoreShift = 0;
  const currentPerks: PerkId[] = [];
  const currentItems: WardrobeItem[] = [];

  const dim = new Graphics()
    .rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)
    .fill({ color: overlayTheme.dim, alpha: overlayTheme.dimAlpha });
  dim.eventMode = 'static';
  dim.cursor = 'default';
  dim.hitArea = new Rectangle(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  const panel = new Container();
  panel.position.set(WORLD_WIDTH / 2, 300);

  const panelBackground = new Graphics()
    .roundRect(-380, -280, 760, 560, 28)
    .fill({ color: overlayTheme.panel, alpha: overlayTheme.panelAlpha })
    .stroke({ width: 3, color: overlayTheme.panelBorder })
    .roundRect(-370, -270, 740, 540, 22)
    .stroke({
      width: 1.5,
      color: overlayTheme.panelInnerBorder,
      alpha: overlayTheme.panelInnerBorderAlpha,
    })
    .star(-346, -250, 4, 8, 2.6)
    .fill(overlayTheme.ornamentPrimary)
    .star(346, -250, 4, 8, 2.6)
    .fill(overlayTheme.ornamentPrimary);

  const title = new Text({
    text: copy.debugTitle,
    anchor: 0.5,
    style: createTextStyle(styles.overlayTitle),
  });
  title.position.set(0, -252);

  const paperdollPanel = new Graphics()
    .roundRect(-362, -190, 208, 312, 18)
    .fill({ color: overlayTheme.panelBorder, alpha: 0.1 })
    .stroke({
      width: 1,
      color: overlayTheme.panelInnerBorder,
      alpha: 0.45,
    });

  const paperdoll = rigBundle
    ? createRigPaperdollView(
        rigBundle.createSkeleton({ animation: 'idle', autoUpdate: false }),
        art,
        2.25
      )
    : createPaperdollView(art, 2.25);
  paperdoll.container.position.set(-258, 55);

  const dollLabel = new Text({
    text: '',
    anchor: 0.5,
    style: createTextStyle(styles.wardrobeHint),
  });
  dollLabel.position.set(-258, 99);

  const scoreLabel = new Text({
    text: copy.debugScoreLabel,
    style: createTextStyle(styles.genderMeterLabel),
  });
  scoreLabel.position.set(BAR_X, 131);

  const mascLabel = new Text({
    text: '',
    style: createTextStyle(styles.genderMeterLabel),
  });
  mascLabel.position.set(BAR_X, 149);

  const femLabel = new Text({
    text: '',
    anchor: { x: 1, y: 0 },
    style: createTextStyle(styles.genderMeterLabel),
  });
  femLabel.position.set(BAR_X + BAR_WIDTH, 149);

  const barBackground = new Graphics()
    .roundRect(BAR_X, BAR_Y, BAR_WIDTH, BAR_HEIGHT, 8)
    .fill({ color: overlayTheme.panelBorder, alpha: 0.15 })
    .stroke({
      width: 1,
      color: overlayTheme.panelInnerBorder,
      alpha: 0.45,
    });
  const mascFill = new Graphics();
  const femFill = new Graphics();

  const modifierLabel = new Text({
    text: '',
    style: createTextStyle(styles.wardrobeHint),
  });
  modifierLabel.position.set(BAR_X, 189);

  const scoreButtonStyle: HudTextStyle = {
    ...styles.wardrobeSlot,
    fontSize: 11,
    letterSpacing: 0.5,
    align: 'center',
  };
  const scoreButtonLabels = [-10, -1, 1, 10];
  const scoreButtons = scoreButtonLabels.map(() =>
    createDebugButton(
      SCORE_BUTTON_WIDTH,
      SCORE_BUTTON_HEIGHT,
      scoreButtonStyle,
      overlayTheme
    )
  );
  scoreButtons.forEach((button, index) => {
    button.container.position.set(
      BAR_X + index * (SCORE_BUTTON_WIDTH + SCORE_BUTTON_GAP),
      211
    );
    button.setText(formatSigned(scoreButtonLabels[index]));
    button.setAction(() =>
      actions.onSetScoreShift(currentScoreShift + scoreButtonLabels[index])
    );
  });

  const resetButtonStyle: HudTextStyle = {
    ...styles.buttonLabel,
    fontSize: 12,
    align: 'center',
  };
  const resetButton = createDebugButton(
    BAR_WIDTH,
    28,
    resetButtonStyle,
    overlayTheme
  );
  resetButton.container.position.set(BAR_X + 2, 245);
  resetButton.setText(copy.debugResetLabel);
  resetButton.setAction(() => actions.onResetScoreShift());

  const clothingLabel = new Text({
    text: copy.debugClothingLabel,
    style: createTextStyle(styles.genderMeterLabel),
  });
  clothingLabel.position.set(RIGHT_X, -198);

  const tabs = SLOT_TABS.map((entry, index) => {
    const button = createDebugButton(
      TAB_WIDTH,
      TAB_HEIGHT,
      {
        ...styles.wardrobeSlot,
        align: 'center',
      },
      overlayTheme
    );
    const column = index % 4;
    const row = Math.floor(index / 4);
    button.container.position.set(
      RIGHT_X + column * (TAB_WIDTH + TAB_GAP_X),
      -178 + row * (TAB_HEIGHT + TAB_GAP_Y)
    );
    button.setText(entry.label);
    button.setAction(() => {
      selectedSlot = entry.slot;
      lastKey = '';
    });
    return { slot: entry.slot, button };
  });

  const itemButtons = Array.from({ length: ITEM_BUTTON_COUNT }, (_, index) => {
    const button = createDebugButton(
      ITEM_WIDTH,
      ITEM_HEIGHT,
      {
        ...styles.wardrobeHint,
        fontSize: 12,
        align: 'center',
      },
      overlayTheme
    );
    const column = index % 2;
    const row = Math.floor(index / 2);
    button.container.position.set(
      RIGHT_X + column * (ITEM_WIDTH + ITEM_GAP_X),
      -114 + row * (ITEM_HEIGHT + ITEM_GAP_Y)
    );
    button.setVisible(false);
    return button;
  });

  const perksLabel = new Text({
    text: copy.debugPerksLabel,
    style: createTextStyle(styles.genderMeterLabel),
  });
  perksLabel.position.set(RIGHT_X, -2);

  const perkButtons = PERK_LIST.map((perk, index) => {
    const button = createDebugButton(
      PERK_WIDTH,
      PERK_HEIGHT,
      {
        ...styles.wardrobeHint,
        fontSize: 12,
        align: 'center',
      },
      overlayTheme
    );
    const column = index % 2;
    const row = Math.floor(index / 2);
    button.container.position.set(
      RIGHT_X + column * (PERK_WIDTH + PERK_GAP_X),
      16 + row * (PERK_HEIGHT + PERK_GAP_Y)
    );
    button.setText(`${perk.name}  ${perkEffectText(perk, copy)}`);
    button.setAction(() => {
      const enabled = currentPerks.includes(perk.id as PerkId);
      actions.onTogglePerk(perk.id as PerkId, !enabled);
    });
    return { perk, button };
  });

  const hint = new Text({
    text: copy.debugHint,
    anchor: 0.5,
    style: createTextStyle(styles.wardrobeHint),
  });
  hint.position.set(0, 192);

  const closeButton = createDebugButton(
    140,
    34,
    {
      ...styles.buttonLabel,
      align: 'center',
    },
    overlayTheme
  );
  closeButton.container.position.set(-70, 215);
  closeButton.setText(copy.closeLabel);
  closeButton.setAction(() => actions.onClose());

  panel.addChild(
    panelBackground,
    title,
    paperdollPanel,
    paperdoll.container,
    dollLabel,
    scoreLabel,
    mascLabel,
    femLabel,
    barBackground,
    mascFill,
    femFill,
    modifierLabel,
    ...scoreButtons.map((button) => button.container),
    resetButton.container,
    clothingLabel,
    ...tabs.map((tab) => tab.button.container),
    ...itemButtons.map((button) => button.container),
    perksLabel,
    ...perkButtons.map((entry) => entry.button.container),
    hint,
    closeButton.container
  );
  panel.setChildIndex(panelBackground, 0);
  overlay.addChild(dim, panel);

  return {
    container: overlay,
    update(state: GameState): void {
      overlay.visible = state.debugOpen;
      if (!state.debugOpen) {
        lastKey = '';
        return;
      }

      const outfitKey = Object.entries(state.outfit)
        .map(([slot, item]) => `${slot}:${item}`)
        .join('|');
      const key = [
        selectedSlot,
        state.debugScoreShift,
        state.perks.join(','),
        state.dollStyle,
        outfitKey,
      ].join('|');
      if (key === lastKey) {
        return;
      }
      lastKey = key;

      currentScoreShift = state.debugScoreShift;
      currentPerks.length = 0;
      currentPerks.push(...state.perks);

      dollLabel.text =
        state.dollStyle === 'feminine'
          ? copy.dollFeminineLabel
          : copy.dollMasculineLabel;

      const score = getPresentationForPerks(state.perks, state.debugScoreShift);
      const mascPercent = Math.round(score.mascPercent);
      const femPercent = Math.round(score.femPercent);

      if (rigBundle) {
        paperdoll.sync(state.outfit, state.dollStyle, femPercent);
      } else {
        paperdoll.sync(state.outfit, state.dollStyle);
      }

      mascLabel.text = `${copy.mascLabel} ${mascPercent}%`;
      femLabel.text = `${copy.femLabel} ${femPercent}%`;
      modifierLabel.text = `${copy.debugModifierLabel} ${formatSigned(
        state.debugScoreShift
      )}`;

      const innerWidth = BAR_WIDTH - 4;
      const mascWidth = (innerWidth * score.mascPercent) / 100;
      const femWidth = innerWidth - mascWidth;
      mascFill.clear();
      if (mascWidth > 0.5) {
        mascFill
          .roundRect(BAR_X + 2, BAR_Y + 2, Math.max(1, mascWidth - 1), 10, 5)
          .fill({ color: overlayTheme.ornamentTertiary });
      }
      femFill.clear();
      if (femWidth > 0.5) {
        femFill
          .roundRect(
            BAR_X + 2 + mascWidth + 1,
            BAR_Y + 2,
            Math.max(1, femWidth - 1),
            10,
            5
          )
          .fill({ color: overlayTheme.ornamentSecondary });
      }

      for (const tab of tabs) {
        tab.button.setActive(tab.slot === selectedSlot);
      }

      currentItems.length = 0;
      currentItems.push(
        ...(Object.values(WARDROBE_ITEMS) as WardrobeItem[]).filter(
          (item) => item.slot === selectedSlot
        )
      );
      const equippedId = state.outfit[selectedSlot];
      const showRemove = Boolean(equippedId);
      const totalButtons = currentItems.length + (showRemove ? 1 : 0);

      itemButtons.forEach((button, index) => {
        if (index >= totalButtons) {
          button.setVisible(false);
          button.setAction(null);
          return;
        }
        button.setVisible(true);
        if (index < currentItems.length) {
          const item = currentItems[index];
          button.setText(itemLabel(item, copy));
          button.setActive(equippedId === item.id);
          button.setAction(() => actions.onEquip(item.id));
        } else {
          button.setText(copy.removeLabel);
          button.setActive(false);
          button.setAction(() => actions.onUnequip(selectedSlot));
        }
      });

      for (const entry of perkButtons) {
        const active = state.perks.includes(entry.perk.id as PerkId);
        entry.button.setActive(active);
      }
    },
  };
}
