import type { HudTheme, ThemeCopy, ThemePalette } from '../types';

const DISPLAY_FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
const TITLE_FONT = 'Georgia, "Times New Roman", serif';

export const halloweenCopy: ThemeCopy = {
  title: 'GHOSTLIGHT',
  subtitle: 'GATHER THE YARN · BEAT THE CLOCK',
  collectibleLabel: 'YARN',
  timerLabel: 'TIME',
  allYarnTitle: 'Every thread gathered!',
  timeUpTitle: "Time's up!",
  roundOverPrompt: 'Press R to try again',
};

export const halloweenPalette: ThemePalette = {
  canvasClear: 0x0c0827,
  page: {
    background:
      'radial-gradient(circle at 50% 38%, rgba(124, 64, 178, 0.4), transparent 52%), radial-gradient(circle at 80% 80%, rgba(255, 154, 60, 0.09), transparent 40%), #070312',
    canvasShadow:
      '0 24px 80px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(186, 156, 255, 0.16), 0 0 60px rgba(124, 84, 205, 0.22)',
  },
  burstColors: [0xffe08a, 0xff9bd2, 0x8cf0ff, 0xc39bff, 0xfff3d6],
  collectibleSpark: 0xfff3d6,
};

export const halloweenHud: HudTheme = {
  styles: {
    title: {
      fontFamily: TITLE_FONT,
      fontSize: 31,
      fontWeight: 'bold',
      fill: 0xffe9a8,
      letterSpacing: 2.5,
      stroke: { color: 0x22113d, width: 5 },
      dropShadow: {
        color: 0x070312,
        alpha: 0.65,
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
      fill: 0xd2bff3,
      letterSpacing: 1.8,
    },
    collectibleLabel: {
      fontFamily: DISPLAY_FONT,
      fontSize: 9.5,
      fontWeight: 'bold',
      fill: 0xcbb8ef,
      letterSpacing: 1.6,
    },
    timerLabel: {
      fontFamily: DISPLAY_FONT,
      fontSize: 9.5,
      fontWeight: 'bold',
      fill: 0xcbb8ef,
      letterSpacing: 1.6,
    },
    counterValue: {
      fontFamily: DISPLAY_FONT,
      fontSize: 21,
      fontWeight: 'bold',
      fill: 0xfff1d0,
      dropShadow: {
        color: 0x090414,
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
      fill: 0xfff1d0,
      dropShadow: {
        color: 0x090414,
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
      fill: 0xf1e8ff,
      letterSpacing: 0.4,
    },
    overlayTitle: {
      fontFamily: TITLE_FONT,
      fontSize: 38,
      fontWeight: 'bold',
      fill: 0xffe9a8,
      letterSpacing: 1.5,
      stroke: { color: 0x1b0f35, width: 6 },
      dropShadow: {
        color: 0x090414,
        alpha: 0.65,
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
      fill: 0xf4eaff,
    },
    overlayPrompt: {
      fontFamily: DISPLAY_FONT,
      fontSize: 18,
      fontWeight: 'bold',
      fill: 0xffb65c,
      letterSpacing: 0.4,
    },
  },
  counter: {
    background: 0x170e35,
    backgroundAlpha: 0.82,
    border: 0x7f62bd,
    borderAlpha: 0.92,
    innerBorder: 0xc5b0ff,
    innerBorderAlpha: 0.12,
  },
  hintBar: {
    background: 0x110a24,
    backgroundAlpha: 0.76,
    border: 0x6a519e,
    borderAlpha: 0.7,
  },
  overlay: {
    dim: 0x070312,
    dimAlpha: 0.68,
    panel: 0x241544,
    panelAlpha: 0.97,
    panelBorder: 0xffad5c,
    panelInnerBorder: 0x8d6fd0,
    panelInnerBorderAlpha: 0.5,
    ornamentPrimary: 0xffd27a,
    ornamentSecondary: 0xff9bd2,
    ornamentTertiary: 0x8cf0ff,
  },
};
