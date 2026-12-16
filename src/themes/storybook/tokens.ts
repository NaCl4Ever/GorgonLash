import type { ThemeCopy, ThemePalette } from '../types';

// Storybook ink & wash copy
// Warm, inviting language that matches the storybook aesthetic
export const storybookCopy: ThemeCopy = {
  title: 'STORYBOOK',
  subtitle: 'Collect yarn and complete your tale',
  collectibleLabel: 'YARN',
  timerLabel: 'TIME',
  allYarnTitle: 'Chapter Complete!',
  timeUpTitle: 'The story ends here',
  roundOverPrompt: 'Press R to begin again',
  rewardChoosePrompt: 'Choose a garment for your journey',
  rewardContinuePrompt: 'Press R or Enter to continue the tale',
  rewardFailurePrompt: 'The tale is unfinished. Press R to begin anew',
  continueLabel: 'Next Chapter',
  completeRunLabel: 'Finish the Tale',
  newRunLabel: 'New Tale',
  levelUpTitle: 'Chapter Complete!',
  perkChoosePrompt: 'Choose a path to shape your story',
  perkNeutralEffect: 'Balanced',
  legendaryTitle: 'Legendary Chapter',
  legendaryChoosePrompt: 'Choose a legendary garment for your tale',
  legendaryContinuePrompt: 'Press R or Enter to complete the legend',
  victoryTitle: 'Tale Complete!',
  victorySubtitle: 'Your story is told',
  victoryPrompt: 'Press R or Enter to begin a new tale',
  rewardLockedLabel: 'Requires',
  legendLabel: 'Legendary',
  mascLabel: 'MASC',
  femLabel: 'FEM',
  stageLabel: 'CHAPTER',
  levelLabel: 'PAGE',
  perksLabel: 'Traits',
  noPerksLabel: 'No traits chosen yet',
  closeLabel: 'Close',
  dollMasculineLabel: 'Masculine figure',
  dollFeminineLabel: 'Feminine figure',
  wardrobeTitle: 'WARDROBE',
  wardrobeHint:
    'Tab / Esc to close · Remove outer layers to reveal undergarments',
  removeLabel: 'Remove',
  emptySlotLabel: 'Empty',
  coveredLabel: 'covered',
  debugTitle: 'DEBUG MODE',
  debugHint: '` / F2 toggles debug · Esc closes · Changes apply live',
  debugScoreLabel: 'PRESENTATION',
  debugClothingLabel: 'Clothing',
  debugPerksLabel: 'Traits',
  debugResetLabel: 'Reset Modifier',
  debugModifierLabel: 'Modifier',
};

// Storybook ink & wash palette
// Soft, warm colors with dark plum ink lines
export const storybookPalette: ThemePalette = {
  canvasClear: 0xf5e6d3, // Warm parchment
  page: {
    background:
      'radial-gradient(circle at 50% 30%, rgba(242, 201, 107, 0.15), transparent 60%), radial-gradient(circle at 80% 20%, rgba(214, 111, 146, 0.12), transparent 40%), radial-gradient(circle at 20% 80%, rgba(106, 132, 214, 0.1), transparent 50%), #f5e6d3',
    canvasShadow:
      '0 8px 32px rgba(90, 51, 72, 0.25), 0 0 0 1px rgba(242, 201, 107, 0.4)',
  },
  burstColors: [
    0xf2c96b, // Gold
    0xf28fb4, // Rose
    0x8fe0da, // Teal
    0xb89be8, // Purple
    0xffeedc, // Cream
  ],
  collectibleSpark: 0xffeedc,
};
