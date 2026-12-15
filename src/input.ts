import type { GameInput } from './game/types';

const TRACKED_CODES = new Set([
  'KeyA',
  'KeyD',
  'KeyW',
  'KeyS',
  'KeyR',
  'Tab',
  'Escape',
  'Enter',
  'Digit1',
  'Digit2',
  'Digit3',
]);

export interface InputTarget {
  addEventListener(
    type: string,
    listener: EventListener,
    options?: AddEventListenerOptions
  ): void;
  removeEventListener(
    type: string,
    listener: EventListener,
    options?: AddEventListenerOptions
  ): void;
}

export class InputController {
  private readonly held = new Set<string>();
  private jumpPressed = false;
  private downPressed = false;
  private restartPressed = false;
  private wardrobePressed = false;
  private confirmPressed = false;
  private cancelPressed = false;
  private rewardChoice: 1 | 2 | 3 | null = null;

  private readonly handleKeyDown: EventListener = (event) => {
    const keyboardEvent = event as KeyboardEvent;
    if (!TRACKED_CODES.has(keyboardEvent.code)) {
      return;
    }

    keyboardEvent.preventDefault();
    if (keyboardEvent.repeat) {
      return;
    }

    this.held.add(keyboardEvent.code);
    if (keyboardEvent.code === 'KeyW') {
      this.jumpPressed = true;
    } else if (keyboardEvent.code === 'KeyS') {
      this.downPressed = true;
    } else if (keyboardEvent.code === 'KeyR') {
      this.restartPressed = true;
    } else if (keyboardEvent.code === 'Tab') {
      this.wardrobePressed = true;
    } else if (keyboardEvent.code === 'Enter') {
      this.confirmPressed = true;
    } else if (keyboardEvent.code === 'Escape') {
      this.cancelPressed = true;
    } else if (keyboardEvent.code === 'Digit1') {
      this.rewardChoice = 1;
    } else if (keyboardEvent.code === 'Digit2') {
      this.rewardChoice = 2;
    } else if (keyboardEvent.code === 'Digit3') {
      this.rewardChoice = 3;
    }
  };

  private readonly handleKeyUp: EventListener = (event) => {
    const keyboardEvent = event as KeyboardEvent;
    if (!TRACKED_CODES.has(keyboardEvent.code)) {
      return;
    }

    keyboardEvent.preventDefault();
    this.held.delete(keyboardEvent.code);
  };

  private readonly handleBlur: EventListener = () => {
    this.clear();
  };

  constructor(private readonly target: InputTarget) {
    this.target.addEventListener('keydown', this.handleKeyDown, {
      passive: false,
    });
    this.target.addEventListener('keyup', this.handleKeyUp, {
      passive: false,
    });
    this.target.addEventListener('blur', this.handleBlur);
  }

  read(): GameInput {
    const input: GameInput = {
      left: this.held.has('KeyA'),
      right: this.held.has('KeyD'),
      jump: this.held.has('KeyW'),
      jumpPressed: this.jumpPressed,
      down: this.held.has('KeyS'),
      downPressed: this.downPressed,
      restart: this.restartPressed,
      wardrobe: this.wardrobePressed,
      confirm: this.confirmPressed,
      cancel: this.cancelPressed,
      rewardChoice: this.rewardChoice,
    };

    this.jumpPressed = false;
    this.downPressed = false;
    this.restartPressed = false;
    this.wardrobePressed = false;
    this.confirmPressed = false;
    this.cancelPressed = false;
    this.rewardChoice = null;

    return input;
  }

  destroy(): void {
    this.target.removeEventListener('keydown', this.handleKeyDown, {
      passive: false,
    });
    this.target.removeEventListener('keyup', this.handleKeyUp, {
      passive: false,
    });
    this.target.removeEventListener('blur', this.handleBlur);
    this.clear();
  }

  private clear(): void {
    this.held.clear();
    this.jumpPressed = false;
    this.downPressed = false;
    this.restartPressed = false;
    this.wardrobePressed = false;
    this.confirmPressed = false;
    this.cancelPressed = false;
    this.rewardChoice = null;
  }
}
