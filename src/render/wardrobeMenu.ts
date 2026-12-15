import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../game/constants';
import { getPerk, getPresentationForPerks } from '../game/perks';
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
import { createPaperdollView } from './paperdoll';
import { createRigPaperdollView } from './rigPaperdoll';
import type { RigBundle } from '../rig/types';
import { createTextStyle } from './text';

const ROW_START_Y = -78;
const ROW_HEIGHT = 34;
const ROW_GAP = 4;
const ROW_WIDTH = 410;
const BAR_X = -58;
const BAR_Y = -140;
const BAR_WIDTH = 410;
const BAR_HEIGHT = 16;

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
}

export function createWardrobeMenu(
  hud: HudTheme,
  copy: ThemeCopy,
  art: PlayerArt,
  rigBundle: RigBundle | undefined,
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
    .roundRect(-360, -250, 720, 500, 30)
    .fill({ color: overlayTheme.panel, alpha: overlayTheme.panelAlpha })
    .stroke({ width: 3, color: overlayTheme.panelBorder })
    .roundRect(-350, -240, 700, 480, 24)
    .stroke({
      width: 1.5,
      color: overlayTheme.panelInnerBorder,
      alpha: overlayTheme.panelInnerBorderAlpha,
    })
    .star(-322, -218, 4, 8, 2.6)
    .fill(overlayTheme.ornamentPrimary)
    .star(322, -218, 4, 8, 2.6)
    .fill(overlayTheme.ornamentPrimary);

  const title = new Text({
    text: copy.wardrobeTitle,
    anchor: 0.5,
    style: createTextStyle(styles.overlayTitle),
  });
  title.position.set(0, -220);

  const paperdollPanel = new Graphics()
    .roundRect(-344, -170, 264, 358, 20)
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
        1.8
      )
    : createPaperdollView(art, 1.8);
  paperdoll.container.position.set(-212, 32);

  const dollLabel = new Text({
    text: copy.dollMasculineLabel,
    anchor: 0.5,
    style: createTextStyle(styles.wardrobeHint),
  });
  dollLabel.position.set(-212, 162);

  const progressText = new Text({
    text: '',
    style: createTextStyle(styles.genderMeterLabel),
  });
  progressText.position.set(BAR_X, -188);

  const mascLabel = new Text({
    text: '',
    style: createTextStyle(styles.genderMeterLabel),
  });
  mascLabel.position.set(BAR_X, -164);

  const femLabel = new Text({
    text: '',
    style: createTextStyle(styles.genderMeterLabel),
  });
  femLabel.anchor.set(1, 0);
  femLabel.position.set(BAR_X + BAR_WIDTH, -164);

  const meterBackground = new Graphics()
    .roundRect(BAR_X, BAR_Y, BAR_WIDTH, BAR_HEIGHT, 8)
    .fill({ color: overlayTheme.panelBorder, alpha: 0.15 })
    .stroke({
      width: 1,
      color: overlayTheme.panelInnerBorder,
      alpha: 0.45,
    });
  const mascFill = new Graphics();
  const femFill = new Graphics();

  const perksText = new Text({
    text: '',
    style: {
      ...createTextStyle(styles.wardrobeHint),
      wordWrap: true,
      wordWrapWidth: BAR_WIDTH,
    },
  });
  perksText.position.set(BAR_X, -110);

  const rows: SlotRow[] = BODY_PARTS.map((slot, index) => {
    const row = new Container();
    row.position.set(BAR_X, ROW_START_Y + index * (ROW_HEIGHT + ROW_GAP));

    const rowBackground = new Graphics()
      .roundRect(0, 0, ROW_WIDTH, ROW_HEIGHT, 10)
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
    slotLabel.position.set(10, 3);

    const itemName = new Text({
      text: copy.emptySlotLabel,
      style: createTextStyle(styles.wardrobeItem),
    });
    itemName.position.set(10, 14);

    const removeButton = new Container();
    removeButton.position.set(332, 5);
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

    return { slot, itemName, removeButton };
  });

  const closeButton = new Container();
  closeButton.position.set(0, 206);
  closeButton.eventMode = 'static';
  closeButton.cursor = 'pointer';
  closeButton.hitArea = new Rectangle(-75, -18, 150, 36);
  const closeBackground = new Graphics()
    .roundRect(-75, -18, 150, 36, 18)
    .fill({ color: overlayTheme.panel, alpha: 0.9 })
    .stroke({ width: 2, color: overlayTheme.panelBorder });
  const closeLabel = new Text({
    text: copy.closeLabel,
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
  hint.position.set(0, 236);

  panel.addChild(
    panelBackground,
    title,
    paperdollPanel,
    paperdoll.container,
    dollLabel,
    progressText,
    mascLabel,
    femLabel,
    meterBackground,
    mascFill,
    femFill,
    perksText,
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

      const score = getPresentationForPerks(state.perks, state.debugScoreShift);
      const mascPercent = Math.round(score.mascPercent);
      const femPercent = Math.round(score.femPercent);

      if (rigBundle) {
        paperdoll.sync(state.outfit, state.dollStyle, femPercent);
      } else {
        paperdoll.sync(state.outfit, state.dollStyle);
      }
      dollLabel.text =
        state.dollStyle === 'feminine'
          ? copy.dollFeminineLabel
          : copy.dollMasculineLabel;

      progressText.text = `${copy.stageLabel} ${state.stage} / 9  ·  ${copy.levelLabel} ${state.level}`;
      mascLabel.text = `${copy.mascLabel} ${mascPercent}%`;
      femLabel.text = `${copy.femLabel} ${femPercent}%`;

      const innerWidth = BAR_WIDTH - 4;
      const mascWidth = (innerWidth * score.mascPercent) / 100;
      const femWidth = innerWidth - mascWidth;
      mascFill.clear();
      if (mascWidth > 0.5) {
        mascFill
          .roundRect(BAR_X + 2, BAR_Y + 2, Math.max(1, mascWidth - 1), 12, 5)
          .fill({ color: overlayTheme.ornamentTertiary });
      }
      femFill.clear();
      if (femWidth > 0.5) {
        femFill
          .roundRect(
            BAR_X + 2 + mascWidth + 1,
            BAR_Y + 2,
            Math.max(1, femWidth - 1),
            12,
            5
          )
          .fill({ color: overlayTheme.ornamentSecondary });
      }

      const perkNames = state.perks
        .map((perkId) => getPerk(perkId)?.name)
        .filter((name): name is string => Boolean(name));
      perksText.text =
        perkNames.length > 0
          ? `${copy.perksLabel}: ${perkNames.join(', ')}`
          : `${copy.perksLabel}: ${copy.noPerksLabel}`;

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
