import type { HudTheme } from '../types';

const DISPLAY_FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
const TITLE_FONT = 'Georgia, "Times New Roman", serif';

// Storybook ink & wash HUD theme
// Soft cel shading, dark plum lines, warm parchment backgrounds
export const storybookHud: HudTheme = {
  styles: {
    title: {
      fontFamily: TITLE_FONT,
      fontSize: 32,
      fontWeight: 'bold',
      fill: 0xf2c96b, // Gold
      letterSpacing: 2,
      stroke: { color: 0x5a3348, width: 4 }, // Dark plum
      dropShadow: {
        color: 0x5a3348,
        alpha: 0.4,
        blur: 3,
        distance: 2,
        angle: Math.PI / 2,
      },
      padding: 10,
    },
    subtitle: {
      fontFamily: DISPLAY_FONT,
      fontSize: 11,
      fontWeight: 'bold',
      fill: 0x5a3348, // Dark plum
      letterSpacing: 1.5,
    },
    collectibleLabel: {
      fontFamily: DISPLAY_FONT,
      fontSize: 10,
      fontWeight: 'bold',
      fill: 0x5a3348,
      letterSpacing: 1.2,
    },
    timerLabel: {
      fontFamily: DISPLAY_FONT,
      fontSize: 10,
      fontWeight: 'bold',
      fill: 0x5a3348,
      letterSpacing: 1.2,
    },
    counterValue: {
      fontFamily: DISPLAY_FONT,
      fontSize: 22,
      fontWeight: 'bold',
      fill: 0x5a3348,
      dropShadow: {
        color: 0xf5e6d3,
        alpha: 0.6,
        blur: 2,
        distance: 1,
        angle: Math.PI / 2,
      },
      padding: 4,
    },
    timerValue: {
      fontFamily: DISPLAY_FONT,
      fontSize: 22,
      fontWeight: 'bold',
      fill: 0x5a3348,
      dropShadow: {
        color: 0xf5e6d3,
        alpha: 0.6,
        blur: 2,
        distance: 1,
        angle: Math.PI / 2,
      },
      padding: 4,
    },
    hint: {
      fontFamily: DISPLAY_FONT,
      fontSize: 13,
      fontWeight: 'bold',
      fill: 0x5a3348,
      letterSpacing: 0.4,
    },
    overlayTitle: {
      fontFamily: TITLE_FONT,
      fontSize: 38,
      fontWeight: 'bold',
      fill: 0xf2c96b,
      letterSpacing: 1.5,
      stroke: { color: 0x5a3348, width: 5 },
      dropShadow: {
        color: 0x5a3348,
        alpha: 0.5,
        blur: 4,
        distance: 3,
        angle: Math.PI / 2,
      },
      padding: 12,
    },
    overlaySubtitle: {
      fontFamily: DISPLAY_FONT,
      fontSize: 20,
      fontWeight: 'bold',
      fill: 0x5a3348,
    },
    overlayPrompt: {
      fontFamily: DISPLAY_FONT,
      fontSize: 18,
      fontWeight: 'bold',
      fill: 0xd66f92, // Rose
      letterSpacing: 0.4,
    },
    rewardCardName: {
      fontFamily: TITLE_FONT,
      fontSize: 16,
      fontWeight: 'bold',
      fill: 0x5a3348,
      align: 'center',
      wordWrap: true,
      wordWrapWidth: 168,
    },
    rewardCardSlot: {
      fontFamily: DISPLAY_FONT,
      fontSize: 10,
      fontWeight: 'bold',
      fill: 0x5a3348,
      letterSpacing: 1,
      align: 'center',
    },
    rewardCardReplace: {
      fontFamily: DISPLAY_FONT,
      fontSize: 9,
      fontWeight: 'normal',
      fill: 0x7a4a62,
      align: 'center',
      wordWrap: true,
      wordWrapWidth: 168,
    },
    perkCardName: {
      fontFamily: TITLE_FONT,
      fontSize: 18,
      fontWeight: 'bold',
      fill: 0x5a3348,
      align: 'center',
      wordWrap: true,
      wordWrapWidth: 172,
    },
    perkCardDescription: {
      fontFamily: DISPLAY_FONT,
      fontSize: 11,
      fontWeight: 'normal',
      fill: 0x7a4a62,
      align: 'center',
      wordWrap: true,
      wordWrapWidth: 172,
    },
    perkCardEffect: {
      fontFamily: DISPLAY_FONT,
      fontSize: 13,
      fontWeight: 'bold',
      fill: 0xd66f92,
      letterSpacing: 0.8,
      align: 'center',
    },
    perkCardResult: {
      fontFamily: DISPLAY_FONT,
      fontSize: 10,
      fontWeight: 'normal',
      fill: 0x7a4a62,
      align: 'center',
      wordWrap: true,
      wordWrapWidth: 172,
    },
    genderMeterLabel: {
      fontFamily: DISPLAY_FONT,
      fontSize: 10,
      fontWeight: 'bold',
      fill: 0x5a3348,
      letterSpacing: 0.8,
    },
    buttonLabel: {
      fontFamily: DISPLAY_FONT,
      fontSize: 14,
      fontWeight: 'bold',
      fill: 0xf5e6d3,
      letterSpacing: 0.8,
    },
    wardrobeSlot: {
      fontFamily: DISPLAY_FONT,
      fontSize: 9,
      fontWeight: 'bold',
      fill: 0x5a3348,
      letterSpacing: 1,
    },
    wardrobeItem: {
      fontFamily: TITLE_FONT,
      fontSize: 14,
      fontWeight: 'bold',
      fill: 0x5a3348,
      wordWrap: true,
      wordWrapWidth: 190,
    },
    wardrobeEmpty: {
      fontFamily: DISPLAY_FONT,
      fontSize: 12,
      fontWeight: 'normal',
      fill: 0x9a7a8a,
    },
    wardrobeHint: {
      fontFamily: DISPLAY_FONT,
      fontSize: 11,
      fontWeight: 'normal',
      fill: 0x7a4a62,
    },
  },
  counter: {
    background: 0xf5e6d3, // Parchment
    backgroundAlpha: 0.95,
    border: 0x5a3348, // Dark plum
    borderAlpha: 0.8,
    innerBorder: 0xf2c96b, // Gold
    innerBorderAlpha: 0.4,
  },
  hintBar: {
    background: 0xf5e6d3,
    backgroundAlpha: 0.92,
    border: 0x5a3348,
    borderAlpha: 0.6,
  },
  overlay: {
    dim: 0x5a3348,
    dimAlpha: 0.6,
    panel: 0xf5e6d3, // Parchment
    panelAlpha: 0.98,
    panelBorder: 0x5a3348, // Dark plum
    panelInnerBorder: 0xf2c96b, // Gold
    panelInnerBorderAlpha: 0.5,
    ornamentPrimary: 0xf2c96b, // Gold
    ornamentSecondary: 0xd66f92, // Rose
    ornamentTertiary: 0x6a84d6, // Indigo
  },
};
