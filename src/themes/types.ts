import type { Container, Graphics, Texture } from 'pixi.js';
import type { GameState, Level, Yarn } from '../game/types';

export type ThemeAssets = Readonly<Record<string, Texture>>;

export interface ThemeMetadata {
  readonly id: string;
  readonly name: string;
}

export interface ThemePagePalette {
  /** CSS background applied to the page behind the canvas. */
  background: string;
  /** CSS box-shadow applied to the game canvas. */
  canvasShadow: string;
}

export interface ThemePalette {
  /** Renderer clear colour behind the scene. */
  canvasClear: number;
  page: ThemePagePalette;
  /** Colours used for the bursts emitted by gameplay events. */
  burstColors: readonly number[];
  /** Extra sparkle colour added to collectible pickup bursts. */
  collectibleSpark: number;
}

export interface ThemeCopy {
  title: string;
  subtitle: string;
  collectibleLabel: string;
  timerLabel: string;
  allYarnTitle: string;
  timeUpTitle: string;
  roundOverPrompt: string;
  rewardChoosePrompt: string;
  rewardContinuePrompt: string;
  rewardFailurePrompt: string;
  continueLabel: string;
  completeRunLabel: string;
  newRunLabel: string;
  levelUpTitle: string;
  perkChoosePrompt: string;
  perkNeutralEffect: string;
  legendaryTitle: string;
  legendaryChoosePrompt: string;
  legendaryContinuePrompt: string;
  victoryTitle: string;
  victorySubtitle: string;
  victoryPrompt: string;
  rewardLockedLabel: string;
  legendLabel: string;
  mascLabel: string;
  femLabel: string;
  stageLabel: string;
  levelLabel: string;
  perksLabel: string;
  noPerksLabel: string;
  closeLabel: string;
  dollMasculineLabel: string;
  dollFeminineLabel: string;
  wardrobeTitle: string;
  wardrobeHint: string;
  removeLabel: string;
  emptySlotLabel: string;
  coveredLabel: string;
  debugTitle: string;
  debugHint: string;
  debugScoreLabel: string;
  debugClothingLabel: string;
  debugPerksLabel: string;
  debugResetLabel: string;
  debugModifierLabel: string;
}

export interface TextStrokeToken {
  color: number;
  width: number;
}

export interface TextDropShadowToken {
  color: number;
  alpha: number;
  blur: number;
  distance: number;
  angle: number;
}

export interface HudTextStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: 'normal' | 'bold';
  fill: number;
  letterSpacing?: number;
  align?: 'left' | 'center' | 'right';
  wordWrap?: boolean;
  wordWrapWidth?: number;
  stroke?: TextStrokeToken;
  dropShadow?: TextDropShadowToken;
  padding?: number;
}

export interface HudTheme {
  styles: {
    title: HudTextStyle;
    subtitle: HudTextStyle;
    collectibleLabel: HudTextStyle;
    timerLabel: HudTextStyle;
    counterValue: HudTextStyle;
    timerValue: HudTextStyle;
    hint: HudTextStyle;
    overlayTitle: HudTextStyle;
    overlaySubtitle: HudTextStyle;
    overlayPrompt: HudTextStyle;
    rewardCardName: HudTextStyle;
    rewardCardSlot: HudTextStyle;
    rewardCardReplace: HudTextStyle;
    perkCardName: HudTextStyle;
    perkCardDescription: HudTextStyle;
    perkCardEffect: HudTextStyle;
    perkCardResult: HudTextStyle;
    genderMeterLabel: HudTextStyle;
    buttonLabel: HudTextStyle;
    wardrobeSlot: HudTextStyle;
    wardrobeItem: HudTextStyle;
    wardrobeEmpty: HudTextStyle;
    wardrobeHint: HudTextStyle;
  };
  counter: {
    background: number;
    backgroundAlpha: number;
    border: number;
    borderAlpha: number;
    innerBorder: number;
    innerBorderAlpha: number;
  };
  hintBar: {
    background: number;
    backgroundAlpha: number;
    border: number;
    borderAlpha: number;
  };
  overlay: {
    dim: number;
    dimAlpha: number;
    panel: number;
    panelAlpha: number;
    panelBorder: number;
    panelInnerBorder: number;
    panelInnerBorderAlpha: number;
    ornamentPrimary: number;
    ornamentSecondary: number;
    ornamentTertiary: number;
  };
}

export interface BackdropView {
  container: Container;
  update(time: number): void;
}

export interface CollectiblePalette {
  main: number;
  dark: number;
  light: number;
  glow: number;
}

export interface CollectibleView {
  container: Container;
  glow: Graphics;
  baseX: number;
  baseY: number;
  phase: number;
  palette: CollectiblePalette;
}

export interface PlayerArt {
  /** Wardrobe layer key mapped to the texture that draws it. */
  textures: ThemeAssets;
  baseScale: number;
  anchor: { x: number; y: number };
  shadowColor: number;
}

export interface PlayerView {
  container: Container;
  sync(state: GameState): void;
}

export interface ThemeDefinition {
  /** Logical asset name mapped to its URL. */
  assets: Readonly<Record<string, string>>;
  copy: ThemeCopy;
  palette: ThemePalette;
  hud: HudTheme;
  createBackdrop(assets: ThemeAssets): BackdropView;
  createPlatforms(level: Level, assets: ThemeAssets): Container;
  createDecor(level: Level, assets: ThemeAssets): Container;
  createPlayer(assets: ThemeAssets): PlayerArt;
  createCollectible(
    yarn: Yarn,
    index: number,
    assets: ThemeAssets
  ): CollectibleView;
  createHudIcon(assets: ThemeAssets): Container;
}
