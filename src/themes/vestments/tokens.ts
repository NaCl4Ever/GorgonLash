import type { HudTheme, ThemeCopy, ThemePalette } from '../types';

const DISPLAY_FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
const TITLE_FONT = 'Georgia, "Times New Roman", serif';

export const vestmentsCopy: ThemeCopy = {
  title: 'VESTMENTS',
  subtitle: 'GATHER THE YARN · BEAT THE CLOCK',
  collectibleLabel: 'YARN',
  timerLabel: 'TIME',
  allYarnTitle: 'The vestment is complete!',
  timeUpTitle: "Time's up!",
  roundOverPrompt: 'Press R to try again',
};

export const vestmentsPalette: ThemePalette = {
  canvasClear: 0x17173f,
  page: {
    background:
      'radial-gradient(circle at 50% 28%, rgba(242, 201, 107, 0.2), transparent 50%), radial-gradient(circle at 76% 14%, rgba(214, 111, 146, 0.18), transparent 34%), radial-gradient(circle at 18% 84%, rgba(106, 132, 214, 0.16), transparent 44%), #0d0c22',
    canvasShadow:
      '0 24px 80px rgba(0, 0, 0, 0.62), 0 0 0 1px rgba(242, 201, 107, 0.22), 0 0 64px rgba(125, 105, 220, 0.2)',
  },
  burstColors: [0xf8d98a, 0xf2a0bd, 0x93ddd5, 0xc1afff, 0xfff4dc],
  collectibleSpark: 0xfff4dc,
};

export const vestmentsHud: HudTheme = {
  styles: {
    title: {
      fontFamily: TITLE_FONT,
      fontSize: 31,
      fontWeight: 'bold',
      fill: 0xf7de9b,
      letterSpacing: 2.5,
      stroke: { color: 0x1a1746, width: 5 },
      dropShadow: {
        color: 0x09081c,
        alpha: 0.7,
        blur: 4,
        distance: 3,
        angle: Math.PI / 2,
      },
      padding: 10,
    },
    subtitle: {
      fontFamily: DISPLAY_FONT,
      fontSize: 10.5,
      fontWeight: 'bold',
      fill: 0xd8d1f0,
      letterSpacing: 1.8,
    },
    collectibleLabel: {
      fontFamily: DISPLAY_FONT,
      fontSize: 9.5,
      fontWeight: 'bold',
      fill: 0xd4c5eb,
      letterSpacing: 1.6,
    },
    timerLabel: {
      fontFamily: DISPLAY_FONT,
      fontSize: 9.5,
      fontWeight: 'bold',
      fill: 0xd4c5eb,
      letterSpacing: 1.6,
    },
    counterValue: {
      fontFamily: DISPLAY_FONT,
      fontSize: 21,
      fontWeight: 'bold',
      fill: 0xfff2d2,
      dropShadow: {
        color: 0x09081c,
        alpha: 0.7,
        blur: 2,
        distance: 2,
        angle: Math.PI / 2,
      },
      padding: 4,
    },
    timerValue: {
      fontFamily: DISPLAY_FONT,
      fontSize: 21,
      fontWeight: 'bold',
      fill: 0xfff2d2,
      dropShadow: {
        color: 0x09081c,
        alpha: 0.7,
        blur: 2,
        distance: 2,
        angle: Math.PI / 2,
      },
      padding: 4,
    },
    hint: {
      fontFamily: DISPLAY_FONT,
      fontSize: 13,
      fontWeight: 'bold',
      fill: 0xf5eedc,
      letterSpacing: 0.4,
    },
    overlayTitle: {
      fontFamily: TITLE_FONT,
      fontSize: 36,
      fontWeight: 'bold',
      fill: 0xf7de9b,
      letterSpacing: 1.5,
      stroke: { color: 0x17143d, width: 6 },
      dropShadow: {
        color: 0x09081c,
        alpha: 0.7,
        blur: 5,
        distance: 4,
        angle: Math.PI / 2,
      },
      padding: 12,
    },
    overlaySubtitle: {
      fontFamily: DISPLAY_FONT,
      fontSize: 20,
      fontWeight: 'bold',
      fill: 0xf1eafc,
    },
    overlayPrompt: {
      fontFamily: DISPLAY_FONT,
      fontSize: 18,
      fontWeight: 'bold',
      fill: 0xf2c96b,
      letterSpacing: 0.4,
    },
  },
  counter: {
    background: 0x1b1848,
    backgroundAlpha: 0.86,
    border: 0xc9a15b,
    borderAlpha: 0.95,
    innerBorder: 0xf7e5b5,
    innerBorderAlpha: 0.16,
  },
  hintBar: {
    background: 0x151338,
    backgroundAlpha: 0.84,
    border: 0x9d895f,
    borderAlpha: 0.75,
  },
  overlay: {
    dim: 0x09081c,
    dimAlpha: 0.72,
    panel: 0x211c52,
    panelAlpha: 0.97,
    panelBorder: 0xf0c76c,
    panelInnerBorder: 0x9583d6,
    panelInnerBorderAlpha: 0.55,
    ornamentPrimary: 0xffdd8e,
    ornamentSecondary: 0xf28fb4,
    ornamentTertiary: 0x8fe0da,
  },
};
