import { Container, Graphics } from 'pixi.js';
import { PLAYER_HEIGHT, PLAYER_WIDTH } from '../game/constants';
import type { PerkId } from '../game/perks';
import { getStageLevel } from '../game/stages';
import type { GameState, Level, Yarn } from '../game/types';
import type { WardrobeItemId, BodyPart, WardrobeSlot } from '../game/wardrobe';
import type {
  CollectibleView,
  ThemeAssets,
  ThemeDefinition,
} from '../themes/types';
import { syncCollectibleView } from './collectible';
import { createDebugOverlay } from './debugOverlay';
import { createHudView } from './hud';
import { createPerkOverlay } from './perkOverlay';
import { createPlayerView } from './player';
import { createRewardOverlay } from './rewardOverlay';
import { createRigPlayerView } from './rigPlayer';
import { createWardrobeMenu } from './wardrobeMenu';
import type { RigBundle } from '../rig/types';

const PARTICLE_GRAVITY = 320;

interface Particle {
  graphic: Graphics;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  spin: number;
}

interface CollectibleEntry {
  yarn: Yarn;
  view: CollectibleView;
}

export interface GameScene {
  root: Container;
  sync(state: GameState, level?: Level): void;
}

export interface GameSceneActions {
  onSelectReward(itemId: WardrobeItemId): void;
  onContinue(): void;
  onSelectPerk(perkId: PerkId): void;
  onToggleWardrobe(): void;
  onUnequip(slot: BodyPart): void;
  onCloseWardrobe(): void;
  onCloseDebug(): void;
  onDebugEquip(itemId: string): void;
  onDebugUnequip(slot: WardrobeSlot): void;
  onDebugScoreShift(shift: number): void;
  onDebugResetScoreShift(): void;
  onDebugTogglePerk(perkId: PerkId, enabled: boolean): void;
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
  actions: GameSceneActions,
  rigBundle?: RigBundle
): GameScene {
  const root = new Container();
  const { palette } = theme;

  const backdrop = theme.createBackdrop(assets);
  root.addChild(backdrop.container);

  const levelLayer = new Container();
  root.addChild(levelLayer);

  const playerArt = theme.createPlayer(assets);
  const playerView = rigBundle
    ? createRigPlayerView(
        rigBundle.createSkeleton({ animation: 'idle', autoUpdate: false }),
        playerArt
      )
    : createPlayerView(playerArt);
  root.addChild(playerView.container);

  const fxLayer = new Container();
  root.addChild(fxLayer);

  const hudView = createHudView(
    theme.hud,
    theme.copy,
    theme.createHudIcon(assets),
    {
      onToggleWardrobe: () => actions.onToggleWardrobe(),
    }
  );
  root.addChild(hudView.container);

  const wardrobeMenu = createWardrobeMenu(
    theme.hud,
    theme.copy,
    playerArt,
    rigBundle,
    {
      onUnequip: (slot) => actions.onUnequip(slot),
      onClose: () => actions.onCloseWardrobe(),
    }
  );
  root.addChild(wardrobeMenu.container);

  const rewardOverlay = createRewardOverlay(
    theme.hud,
    theme.copy,
    playerArt,
    rigBundle,
    {
      onSelect: (itemId) => actions.onSelectReward(itemId),
      onContinue: () => actions.onContinue(),
    }
  );
  root.addChild(rewardOverlay.container);

  const perkOverlay = createPerkOverlay(theme.hud, theme.copy, {
    onSelectPerk: (perkId) => actions.onSelectPerk(perkId),
  });
  root.addChild(perkOverlay.container);

  const debugOverlay = createDebugOverlay(
    theme.hud,
    theme.copy,
    playerArt,
    rigBundle,
    {
      onClose: () => actions.onCloseDebug(),
      onEquip: (itemId) => actions.onDebugEquip(itemId),
      onUnequip: (slot) => actions.onDebugUnequip(slot),
      onSetScoreShift: (shift) => actions.onDebugScoreShift(shift),
      onResetScoreShift: () => actions.onDebugResetScoreShift(),
      onTogglePerk: (perkId, enabled) =>
        actions.onDebugTogglePerk(perkId, enabled),
    }
  );
  root.addChild(debugOverlay.container);

  const particles: Particle[] = [];
  let currentStage = 0;
  let currentLevel: Level = getStageLevel(1);
  let collectibleEntries: CollectibleEntry[] = [];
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

  function buildLevel(level: Level): void {
    levelLayer
      .removeChildren()
      .forEach((child) => child.destroy({ children: true }));
    levelLayer.addChild(theme.createPlatforms(level, assets));
    levelLayer.addChild(theme.createDecor(level, assets));

    const entries: CollectibleEntry[] = [];
    collectibleEntries = entries;
    level.yarn.forEach((yarn, index) => {
      const view = theme.createCollectible(yarn, index, assets);
      levelLayer.addChild(view.container);
      entries.push({ yarn, view });
    });
    currentLevel = level;
  }

  buildLevel(currentLevel);

  return {
    root,
    sync(state: GameState, levelOverride?: Level): void {
      const targetLevel = levelOverride ?? getStageLevel(state.stage);
      let forceReset = false;
      if (targetLevel !== currentLevel || state.stage !== currentStage) {
        buildLevel(targetLevel);
        currentStage = state.stage;
        lastCollected = new Set<string>();
        lastRespawnCount = state.respawnCount;
        forceReset = true;
      }

      const time = state.time;
      const resetDetected =
        forceReset ||
        time < lastTime ||
        (state.status === 'playing' && lastStatus === 'round-over');
      if (resetDetected) {
        clearParticles();
      }
      const dt = resetDetected ? 0 : clamp(time - lastTime, 0, 0.1);

      backdrop.update(time);
      playerView.sync(state);

      const collected = new Set(state.collectedYarnIds);
      collectibleEntries.forEach(({ yarn, view }) => {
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
      hudView.update(state, currentLevel);
      wardrobeMenu.update(state);
      rewardOverlay.update(state, currentLevel);
      perkOverlay.update(state);
      debugOverlay.update(state);
    },
  };
}
