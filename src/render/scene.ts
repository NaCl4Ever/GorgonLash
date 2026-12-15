import { Container, Graphics } from 'pixi.js';
import { PLAYER_HEIGHT, PLAYER_WIDTH } from '../game/constants';
import type { GameState, Level } from '../game/types';
import type { WardrobeItemId, BodyPart } from '../game/wardrobe';
import type { ThemeAssets, ThemeDefinition } from '../themes/types';
import { syncCollectibleView } from './collectible';
import { createHudView } from './hud';
import { createPlayerView } from './player';
import { createRewardOverlay } from './rewardOverlay';
import { createWardrobeMenu } from './wardrobeMenu';

const PARTICLE_GRAVITY = 320;

interface Particle {
  graphic: Graphics;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  spin: number;
}

export interface GameScene {
  root: Container;
  sync(state: GameState): void;
}

export interface GameSceneActions {
  onSelectReward(itemId: WardrobeItemId): void;
  onContinue(): void;
  onToggleWardrobe(): void;
  onUnequip(slot: BodyPart): void;
  onCloseWardrobe(): void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function spawnBurst(
  layer: Container,
  particles: Particle[],
  x: number,
  y: number,
  count: number,
  colors: readonly number[],
  speed: number,
  size: number,
  baseLife: number
): void {
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2 + 0.35;
    const speedScale = 0.55 + ((index * 37) % 10) / 15;
    const life = baseLife + ((index * 53) % 10) / 45;
    const color = colors[index % colors.length];
    const radius = size * (0.7 + ((index * 17) % 5) / 10);
    const graphic = new Graphics();

    if (index % 3 === 0) {
      graphic.star(0, 0, 4, radius * 1.35, radius * 0.45).fill(color);
    } else {
      graphic.circle(0, 0, radius).fill(color);
    }
    graphic.position.set(x, y);
    layer.addChild(graphic);

    particles.push({
      graphic,
      vx: Math.cos(angle) * speed * speedScale,
      vy: Math.sin(angle) * speed * speedScale - 35,
      life,
      maxLife: life,
      spin: (index % 2 === 0 ? 1 : -1) * (1.5 + (index % 4) * 0.5),
    });
  }
}

function updateParticles(particles: Particle[], dt: number): void {
  for (let index = particles.length - 1; index >= 0; index -= 1) {
    const particle = particles[index];
    particle.life -= dt;
    if (particle.life <= 0) {
      particle.graphic.destroy();
      particles.splice(index, 1);
      continue;
    }

    particle.vy += PARTICLE_GRAVITY * dt;
    particle.graphic.x += particle.vx * dt;
    particle.graphic.y += particle.vy * dt;
    particle.graphic.rotation += particle.spin * dt;
    const ratio = clamp(particle.life / particle.maxLife, 0, 1);
    particle.graphic.alpha = ratio;
    const scale = 0.55 + 0.45 * ratio;
    particle.graphic.scale.set(scale);
  }
}

export function createGameScene(
  theme: ThemeDefinition,
  assets: ThemeAssets,
  level: Level,
  actions: GameSceneActions
): GameScene {
  const root = new Container();
  const { palette } = theme;

  const backdrop = theme.createBackdrop(assets);
  root.addChild(backdrop.container);

  const platformsView = theme.createPlatforms(level, assets);
  root.addChild(platformsView);

  const decorView = theme.createDecor(level, assets);
  root.addChild(decorView);

  const collectibleViews = level.yarn.map((yarn, index) => {
    const view = theme.createCollectible(yarn, index, assets);
    root.addChild(view.container);
    return view;
  });

  const playerArt = theme.createPlayer(assets);
  const playerView = createPlayerView(playerArt);
  root.addChild(playerView.container);

  const fxLayer = new Container();
  root.addChild(fxLayer);

  const hudView = createHudView(
    level.yarn.length,
    level.timeLimit,
    theme.hud,
    theme.copy,
    theme.createHudIcon(assets),
    { onToggleWardrobe: () => actions.onToggleWardrobe() }
  );
  root.addChild(hudView.container);

  const wardrobeMenu = createWardrobeMenu(theme.hud, theme.copy, playerArt, {
    onUnequip: (slot) => actions.onUnequip(slot),
    onClose: () => actions.onCloseWardrobe(),
  });
  root.addChild(wardrobeMenu.container);

  const rewardOverlay = createRewardOverlay(
    theme.hud,
    theme.copy,
    playerArt,
    level.yarn.length,
    {
      onSelect: (itemId) => actions.onSelectReward(itemId),
      onContinue: () => actions.onContinue(),
    }
  );
  root.addChild(rewardOverlay.container);

  const particles: Particle[] = [];
  let lastCollected = new Set<string>();
  let lastRespawnCount = 0;
  let lastStatus: GameState['status'] = 'playing';
  let lastTime = 0;

  function clearParticles(): void {
    for (const particle of particles) {
      particle.graphic.destroy();
    }
    particles.length = 0;
  }

  return {
    root,
    sync(state: GameState): void {
      const time = state.time;
      const resetDetected =
        time < lastTime ||
        (state.status === 'playing' && lastStatus === 'round-over');
      if (resetDetected) {
        clearParticles();
      }
      const dt = resetDetected ? 0 : clamp(time - lastTime, 0, 0.1);

      backdrop.update(time);
      playerView.sync(state);

      const collected = new Set(state.collectedYarnIds);
      level.yarn.forEach((yarn, index) => {
        const view = collectibleViews[index];
        const isCollected = collected.has(yarn.id);
        syncCollectibleView(view, isCollected, time);
        if (isCollected && !lastCollected.has(yarn.id)) {
          spawnBurst(
            fxLayer,
            particles,
            view.baseX,
            view.baseY,
            12,
            [
              view.palette.main,
              view.palette.light,
              view.palette.glow,
              palette.collectibleSpark,
            ],
            120,
            3.1,
            0.5
          );
        }
      });

      if (state.respawnCount > lastRespawnCount) {
        spawnBurst(
          fxLayer,
          particles,
          state.player.x + PLAYER_WIDTH / 2,
          state.player.y + PLAYER_HEIGHT / 2,
          10,
          palette.burstColors,
          95,
          2.8,
          0.45
        );
      }

      if (
        state.status === 'round-over' &&
        lastStatus === 'playing' &&
        state.roundResult === 'all-yarn'
      ) {
        spawnBurst(
          fxLayer,
          particles,
          state.player.x + PLAYER_WIDTH / 2,
          state.player.y + PLAYER_HEIGHT / 2,
          24,
          palette.burstColors,
          170,
          3.8,
          0.75
        );
      }

      lastCollected = collected;
      lastRespawnCount = state.respawnCount;
      lastStatus = state.status;
      lastTime = time;

      updateParticles(particles, dt);
      hudView.update(state);
      wardrobeMenu.update(state);
      rewardOverlay.update(state);
    },
  };
}
