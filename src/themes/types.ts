import type { Container, Graphics, Texture } from 'pixi.js';
import type { Candy, GameState, Level, Rect } from '../game/types';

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
  gateOpen: string;
  winTitle: string;
  winSubtitle: string;
  winPrompt: string;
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
  stroke?: TextStrokeToken;
  dropShadow?: TextDropShadowToken;
  padding?: number;
}

export interface HudTheme {
  styles: {
    title: HudTextStyle;
    subtitle: HudTextStyle;
    collectibleLabel: HudTextStyle;
    counterValue: HudTextStyle;
    hint: HudTextStyle;
    toast: HudTextStyle;
    winTitle: HudTextStyle;
    winSubtitle: HudTextStyle;
    winPrompt: HudTextStyle;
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

export interface GateView {
  container: Container;
  centerX: number;
  centerY: number;
  sync(open: boolean, time: number): void;
}

export interface PlayerArt {
  texture: Texture;
  baseScale: number;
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
    candy: Candy,
    index: number,
    assets: ThemeAssets
  ): CollectibleView;
  createGate(portal: Rect, assets: ThemeAssets): GateView;
  createHudIcon(assets: ThemeAssets): Container;
}
