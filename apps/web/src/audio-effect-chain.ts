import { AudioEffect } from "./audio-effect-types";

export class AudioEffectChain {
  readonly input: GainNode;
  readonly output: GainNode;

  private readonly context: AudioContext;
  private readonly effects: AudioEffect[] = [];

  constructor(context: AudioContext) {
    this.context = context;

    this.input = context.createGain();
    this.output = context.createGain();
  }

  add(effect: AudioEffect): void {
    if (this.effects.some((item) => item.id === effect.id)) {
      throw new Error(`Effect already exists: ${effect.id}`);
    }

    this.effects.push(effect);
    this.rebuild();
  }

  remove(effectId: string, dispose = true): void {
    const index = this.effects.findIndex(
      (effect) => effect.id === effectId,
    );

    if (index < 0) return;

    const [effect] = this.effects.splice(index, 1);

    this.rebuild();

    if (dispose) {
      effect.dispose();
    }
  }

  setEnabled(effectId: string, enabled: boolean): void {
    const effect = this.requireEffect(effectId);

    effect.enabled = enabled;
    this.rebuild();
  }

  move(effectId: string, newIndex: number): void {
    const oldIndex = this.effects.findIndex(
      (effect) => effect.id === effectId,
    );

    if (oldIndex < 0) {
      throw new Error(`Effect not found: ${effectId}`);
    }

    if (
      !Number.isInteger(newIndex) ||
      newIndex < 0 ||
      newIndex >= this.effects.length
    ) {
      throw new RangeError("Invalid effect position.");
    }

    const [effect] = this.effects.splice(oldIndex, 1);

    this.effects.splice(newIndex, 0, effect);
    this.rebuild();
  }

  getEffects(): AudioEffect[] {
    return [...this.effects];
  }

  getEffect(effectId: string): AudioEffect | undefined {
    return this.effects.find(
      (effect) => effect.id === effectId,
    );
  }

  rebuild(): void {
    this.input.disconnect();

    for (const effect of this.effects) {
      effect.output.disconnect();
    }

    const active = this.effects.filter(
      (effect) => effect.enabled,
    );

    if (active.length === 0) {
      this.input.connect(this.output);
      return;
    }

    this.input.connect(active[0].input);

    for (let i = 0; i < active.length - 1; i++) {
      active[i].output.connect(active[i + 1].input);
    }

    active[active.length - 1].output.connect(this.output);
  }

  dispose(): void {
    this.input.disconnect();

    for (const effect of this.effects) {
      effect.dispose();
    }

    this.effects.length = 0;
    this.output.disconnect();
  }

  private requireEffect(effectId: string): AudioEffect {
    const effect = this.getEffect(effectId);

    if (!effect) {
      throw new Error(`Effect not found: ${effectId}`);
    }

    return effect;
  }
}
