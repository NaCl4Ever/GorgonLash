import { Graphics, type Container } from 'pixi.js';

export function createHudIcon(): Container {
  return new Graphics()
    .poly([-8, -5, -15, -8, -15, 8, -8, 5])
    .fill(0xff7fbf)
    .stroke({ width: 1.5, color: 0x9c2b6b })
    .poly([8, -5, 15, -8, 15, 8, 8, 5])
    .fill(0xff7fbf)
    .stroke({ width: 1.5, color: 0x9c2b6b })
    .circle(0, 0, 7.5)
    .fill(0xff7fbf)
    .stroke({ width: 1.8, color: 0x9c2b6b })
    .roundRect(-2, -6.5, 4, 13, 2)
    .fill({ color: 0xffd3ea, alpha: 0.65 })
    .circle(-2.8, -3, 1.6)
    .fill({ color: 0xffffff, alpha: 0.75 });
}
