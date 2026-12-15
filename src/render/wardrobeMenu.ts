import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../game/constants';
import type { GameState } from '../game/types';
import {
  BODY_PART_LABELS,
  BODY_PARTS,
  getWardrobeItem,
  isUndergarmentCovered,
  type BodyPart,
} from '../game/wardrobe';
import type { HudTheme, ThemeCopy } from '../themes/types';
import type { PlayerArt } from '../themes/types';
import { createPaperdollView, type PaperdollView } from './paperdoll';
import { createTextStyle } from './text';

const ROW_START_Y = -150;
const ROW_HEIGHT = 40;
const ROW_GAP = 4;

export interface WardrobeMenuActions {
  onUnequip(slot: BodyPart): void;
  onClose(): void;
}

export interface WardrobeMenuView {
  container: Container;
  update(state: GameState): void;
}

interface SlotRow {
  slot: BodyPart;
  itemName: Text;
  removeButton: Container;
  removeBackground: Graphics;
}

export function createWardrobeMenu(
  hud: HudTheme,
  copy: ThemeCopy,
  art: PlayerArt,
  actions: WardrobeMenuActions
): WardrobeMenuView {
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
    .roundRect(-330, -230, 660, 460, 30)
    .fill({ color: overlayTheme.panel, alpha: overlayTheme.panelAlpha })
    .stroke({ width: 3, color: overlayTheme.panelBorder })
    .roundRect(-320, -220, 640, 440, 24)
    .stroke({
      width: 1.5,
      color: overlayTheme.panelInnerBorder,
      alpha: overlayTheme.panelInnerBorderAlpha,
    })
    .star(-290, -196, 4, 8, 2.6)
    .fill(overlayTheme.ornamentPrimary)
    .star(290, -196, 4, 8, 2.6)
    .fill(overlayTheme.ornamentPrimary);

  const title = new Text({
    text: copy.wardrobeTitle,
    anchor: 0.5,
    style: createTextStyle(styles.overlayTitle),
  });
  title.position.set(0, -197);

  const paperdollPanel = new Graphics()
    .roundRect(-312, -155, 250, 330, 20)
    .fill({ color: overlayTheme.panelBorder, alpha: 0.1 })
    .stroke({
      width: 1,
      color: overlayTheme.panelInnerBorder,
      alpha: 0.45,
    });

  const paperdoll: PaperdollView = createPaperdollView(art, 2);
  paperdoll.container.position.set(-187, 110);

  const rows: SlotRow[] = BODY_PARTS.map((slot, index) => {
    const row = new Container();
    row.position.set(-42, ROW_START_Y + index * (ROW_HEIGHT + ROW_GAP));

    const rowBackground = new Graphics()
      .roundRect(0, 0, 340, ROW_HEIGHT, 12)
      .fill({ color: overlayTheme.panelBorder, alpha: 0.08 })
      .stroke({
        width: 1,
        color: overlayTheme.panelInnerBorder,
        alpha: 0.4,
      });

    const slotLabel = new Text({
      text: BODY_PART_LABELS[slot],
      style: createTextStyle(styles.wardrobeSlot),
    });
    slotLabel.position.set(12, 5);

    const itemName = new Text({
      text: copy.emptySlotLabel,
      style: createTextStyle(styles.wardrobeItem),
    });
    itemName.position.set(12, 18);

    const removeButton = new Container();
    removeButton.position.set(263, 8);
    removeButton.eventMode = 'static';
    removeButton.cursor = 'pointer';
    removeButton.hitArea = new Rectangle(0, 0, 68, 24);
    const removeBackground = new Graphics()
      .roundRect(0, 0, 68, 24, 12)
      .fill({ color: overlayTheme.panel, alpha: 0.8 })
      .stroke({ width: 1, color: overlayTheme.panelBorder, alpha: 0.8 });
    const removeLabel = new Text({
      text: copy.removeLabel,
      anchor: 0.5,
      style: createTextStyle(styles.wardrobeHint),
    });
    removeLabel.position.set(34, 12);
    removeButton.addChild(removeBackground, removeLabel);
    removeButton.on('pointerover', () => {
      removeBackground.tint = 0xffe8b0;
    });
    removeButton.on('pointerout', () => {
      removeBackground.tint = 0xffffff;
    });
    removeButton.on('pointertap', () => actions.onUnequip(slot));

    row.addChild(rowBackground, slotLabel, itemName, removeButton);
    panel.addChild(row);

    return { slot, itemName, removeButton, removeBackground };
  });

  const closeButton = new Container();
  closeButton.position.set(0, 184);
  closeButton.eventMode = 'static';
  closeButton.cursor = 'pointer';
  closeButton.hitArea = new Rectangle(-75, -18, 150, 36);
  const closeBackground = new Graphics()
    .roundRect(-75, -18, 150, 36, 18)
    .fill({ color: overlayTheme.panel, alpha: 0.9 })
    .stroke({ width: 2, color: overlayTheme.panelBorder });
  const closeLabel = new Text({
    text: 'Close',
    anchor: 0.5,
    style: createTextStyle(styles.buttonLabel),
  });
  closeButton.addChild(closeBackground, closeLabel);
  closeButton.on('pointerover', () => {
    closeBackground.tint = 0xffe8b0;
  });
  closeButton.on('pointerout', () => {
    closeBackground.tint = 0xffffff;
  });
  closeButton.on('pointertap', () => actions.onClose());

  const hint = new Text({
    text: copy.wardrobeHint,
    anchor: 0.5,
    style: createTextStyle(styles.wardrobeHint),
  });
  hint.position.set(0, 216);

  panel.addChild(
    panelBackground,
    title,
    paperdollPanel,
    paperdoll.container,
    closeButton,
    hint
  );
  panel.setChildIndex(panelBackground, 0);
  overlay.addChild(dim, panel);

  return {
    container: overlay,
    update(state: GameState): void {
      overlay.visible = state.wardrobeOpen;
      if (!state.wardrobeOpen) {
        return;
      }

      paperdoll.sync(state.outfit);

      for (const row of rows) {
        const itemId = state.outfit[row.slot];
        const item = itemId ? getWardrobeItem(itemId) : undefined;
        const covered = isUndergarmentCovered(state.outfit, row.slot);
        row.itemName.text = item
          ? covered
            ? `${item.name} · ${copy.coveredLabel}`
            : item.name
          : copy.emptySlotLabel;
        row.itemName.alpha = item ? 1 : 0.7;
        row.removeButton.visible = Boolean(item);
      }
    },
  };
}
