import { PLAYER_HEIGHT } from './constants';
import type { Level } from './types';

const GROUND_TOP = 548;

export const LEVEL: Level = {
  spawn: { x: 64, y: GROUND_TOP - PLAYER_HEIGHT },
  platforms: [
    {
      id: 'ground-left',
      x: 0,
      y: GROUND_TOP,
      width: 300,
      height: 52,
      oneWay: false,
    },
    {
      id: 'ground-right',
      x: 530,
      y: GROUND_TOP,
      width: 270,
      height: 52,
      oneWay: false,
    },
    {
      id: 'ledge-left-low',
      x: 44,
      y: 448,
      width: 124,
      height: 14,
      oneWay: true,
    },
    {
      id: 'ledge-left-high',
      x: 188,
      y: 356,
      width: 112,
      height: 14,
      oneWay: true,
    },
    {
      id: 'step-mid-low',
      x: 314,
      y: 484,
      width: 98,
      height: 14,
      oneWay: true,
    },
    {
      id: 'step-mid-high',
      x: 428,
      y: 424,
      width: 96,
      height: 14,
      oneWay: true,
    },
    {
      id: 'ledge-right-low',
      x: 552,
      y: 460,
      width: 96,
      height: 14,
      oneWay: true,
    },
    {
      id: 'ledge-right-high',
      x: 612,
      y: 380,
      width: 96,
      height: 14,
      oneWay: true,
    },
  ],
  candies: [
    { id: 'candy-1', x: 200, y: 510 },
    { id: 'candy-2', x: 106, y: 412 },
    { id: 'candy-3', x: 244, y: 320 },
    { id: 'candy-4', x: 476, y: 388 },
    { id: 'candy-5', x: 660, y: 344 },
  ],
  portal: { x: 724, y: 414, width: 56, height: 134 },
};
