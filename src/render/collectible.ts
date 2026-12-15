import type { CollectibleView } from '../themes/types';

export function syncCollectibleView(
  view: CollectibleView,
  collected: boolean,
  time: number
): void {
  view.container.visible = !collected;
  if (collected) {
    return;
  }
  const bob = Math.sin(time * 3 + view.phase) * 4;
  view.container.position.set(view.baseX, view.baseY + bob);
  view.container.rotation = Math.sin(time * 1.8 + view.phase) * 0.08;
  view.glow.alpha = 0.7 + 0.3 * Math.sin(time * 4 + view.phase);
}
