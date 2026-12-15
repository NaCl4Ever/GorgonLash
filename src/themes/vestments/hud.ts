import { Graphics, type Container } from 'pixi.js';

export function createHudIcon(): Container {
  return new Graphics()
    .moveTo(6, 6)
    .quadraticCurveTo(13, 9, 11, 15)
    .quadraticCurveTo(10, 19, 16, 18)
    .stroke({ width: 1.8, color: 0x7f2f55, cap: 'round', join: 'round' })
    .circle(0, 0, 9)
    .fill(0xe46a92)
    .stroke({ width: 1.8, color: 0x7f2f55 })
    .ellipse(0, 0, 8.5, 3.2)
    .stroke({ width: 1.4, color: 0x7f2f55, alpha: 0.65 })
    .arc(-0.5, -0.5, 6.2, -0.9, 1.1)
    .stroke({ width: 1.5, color: 0x7f2f55, alpha: 0.7 })
    .arc(-1.5, -1.5, 5.8, -2.4, -1.1)
    .stroke({ width: 1.6, color: 0xffd0df, cap: 'round' })
    .circle(-4, -4, 1.3)
    .fill({ color: 0xffffff, alpha: 0.72 });
}
