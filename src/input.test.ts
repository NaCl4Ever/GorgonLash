import { describe, expect, it, vi } from 'vitest';
import { InputController, type InputTarget } from './input';

class FakeTarget implements InputTarget {
  private readonly listeners = new Map<string, Set<EventListener>>();

  addEventListener(
    type: string,
    listener: EventListener,
    _options?: AddEventListenerOptions
  ): void {
    const set = this.listeners.get(type) ?? new Set<EventListener>();
    set.add(listener);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, listener: EventListener): void {
    const set = this.listeners.get(type);
    if (!set) {
      return;
    }
    set.delete(listener);
    if (set.size === 0) {
      this.listeners.delete(type);
    }
  }

  listenerCount(type: string): number {
    return this.listeners.get(type)?.size ?? 0;
  }

  dispatch(type: string, event: Event): void {
    const set = this.listeners.get(type);
    if (!set) {
      return;
    }
    for (const listener of [...set]) {
      listener(event);
    }
  }
}

function sendKey(
  target: FakeTarget,
  type: 'keydown' | 'keyup',
  code: string,
  repeat = false
): ReturnType<typeof vi.fn> {
  const preventDefault = vi.fn();
  target.dispatch(type, { code, repeat, preventDefault } as unknown as Event);
  return preventDefault;
}

describe('InputController', () => {
  it('maps WASD to held movement and exposes one-shot press edges', () => {
    const target = new FakeTarget();
    const controller = new InputController(target);

    expect(controller.read()).toEqual({
      left: false,
      right: false,
      jump: false,
      jumpPressed: false,
      down: false,
      downPressed: false,
      restart: false,
      wardrobe: false,
      confirm: false,
      cancel: false,
      rewardChoice: null,
    });

    const preventA = sendKey(target, 'keydown', 'KeyA');
    sendKey(target, 'keydown', 'KeyD');
    sendKey(target, 'keydown', 'KeyW');
    sendKey(target, 'keydown', 'KeyS');
    expect(preventA).toHaveBeenCalledTimes(1);

    expect(controller.read()).toEqual({
      left: true,
      right: true,
      jump: true,
      jumpPressed: true,
      down: true,
      downPressed: true,
      restart: false,
      wardrobe: false,
      confirm: false,
      cancel: false,
      rewardChoice: null,
    });

    const secondRead = controller.read();
    expect(secondRead).toEqual({
      left: true,
      right: true,
      jump: true,
      jumpPressed: false,
      down: true,
      downPressed: false,
      restart: false,
      wardrobe: false,
      confirm: false,
      cancel: false,
      rewardChoice: null,
    });

    const preventW = sendKey(target, 'keyup', 'KeyW');
    expect(preventW).toHaveBeenCalledTimes(1);
    expect(controller.read().jump).toBe(false);
    expect(controller.read().jumpPressed).toBe(false);

    sendKey(target, 'keyup', 'KeyA');
    sendKey(target, 'keyup', 'KeyD');
    sendKey(target, 'keyup', 'KeyS');
    expect(controller.read()).toEqual({
      left: false,
      right: false,
      jump: false,
      jumpPressed: false,
      down: false,
      downPressed: false,
      restart: false,
      wardrobe: false,
      confirm: false,
      cancel: false,
      rewardChoice: null,
    });
  });

  it('ignores auto-repeat and keys it does not track', () => {
    const target = new FakeTarget();
    const controller = new InputController(target);

    sendKey(target, 'keydown', 'KeyA');
    controller.read();

    const repeatW = sendKey(target, 'keydown', 'KeyW', true);
    expect(repeatW).toHaveBeenCalledTimes(1);
    expect(controller.read().jumpPressed).toBe(false);
    expect(controller.read().jump).toBe(false);

    const unrelatedDown = sendKey(target, 'keydown', 'KeyQ');
    const unrelatedUp = sendKey(target, 'keyup', 'KeyQ');
    expect(unrelatedDown).not.toHaveBeenCalled();
    expect(unrelatedUp).not.toHaveBeenCalled();
    expect(controller.read()).toEqual({
      left: true,
      right: false,
      jump: false,
      jumpPressed: false,
      down: false,
      downPressed: false,
      restart: false,
      wardrobe: false,
      confirm: false,
      cancel: false,
      rewardChoice: null,
    });
  });

  it('emits a one-shot restart edge for R', () => {
    const target = new FakeTarget();
    const controller = new InputController(target);

    sendKey(target, 'keydown', 'KeyR');
    expect(controller.read().restart).toBe(true);
    expect(controller.read().restart).toBe(false);
  });

  it('exposes wardrobe, confirm, cancel, and reward selection edges', () => {
    const target = new FakeTarget();
    const controller = new InputController(target);

    sendKey(target, 'keydown', 'Tab');
    expect(controller.read().wardrobe).toBe(true);
    expect(controller.read().wardrobe).toBe(false);

    sendKey(target, 'keydown', 'Enter');
    sendKey(target, 'keydown', 'Escape');
    sendKey(target, 'keydown', 'Digit2');
    expect(controller.read()).toMatchObject({
      confirm: true,
      cancel: true,
      rewardChoice: 2,
    });
    expect(controller.read()).toMatchObject({
      confirm: false,
      cancel: false,
      rewardChoice: null,
    });

    sendKey(target, 'keydown', 'Escape', true);
    expect(controller.read().cancel).toBe(false);
  });

  it('clears held keys and pending presses on window blur', () => {
    const target = new FakeTarget();
    const controller = new InputController(target);

    sendKey(target, 'keydown', 'KeyD');
    sendKey(target, 'keydown', 'KeyW');
    sendKey(target, 'keydown', 'KeyS');
    sendKey(target, 'keydown', 'KeyR');
    target.dispatch('blur', new Event('blur'));

    expect(controller.read()).toEqual({
      left: false,
      right: false,
      jump: false,
      jumpPressed: false,
      down: false,
      downPressed: false,
      restart: false,
      wardrobe: false,
      confirm: false,
      cancel: false,
      rewardChoice: null,
    });
  });

  it('removes every listener on destroy', () => {
    const target = new FakeTarget();
    const controller = new InputController(target);
    expect(target.listenerCount('keydown')).toBe(1);
    expect(target.listenerCount('keyup')).toBe(1);
    expect(target.listenerCount('blur')).toBe(1);

    sendKey(target, 'keydown', 'KeyD');
    controller.destroy();

    expect(target.listenerCount('keydown')).toBe(0);
    expect(target.listenerCount('keyup')).toBe(0);
    expect(target.listenerCount('blur')).toBe(0);

    const preventDefault = sendKey(target, 'keydown', 'KeyA');
    expect(preventDefault).not.toHaveBeenCalled();
    expect(controller.read().left).toBe(false);
    expect(controller.read().right).toBe(false);
  });
});
