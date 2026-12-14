
import type { MixerChannelConfig } from "./mixer-types";

export class MixerSoloManager {
  getAudibility(
    channels: readonly MixerChannelConfig[]
  ): Map<string, boolean> {
    const hasSolo = channels.some(
      (channel) => channel.solo
    );

    const soloedIds = new Set(
      channels
        .filter((channel) => channel.solo)
        .map((channel) => channel.id)
    );

    const safeIds = new Set(
      channels
        .filter((channel) => channel.soloSafe)
        .map((channel) => channel.id)
    );

    const result = new Map<string, boolean>();

    for (const channel of channels) {
      const soloAllows =
        !hasSolo ||
        soloedIds.has(channel.id) ||
        safeIds.has(channel.id);

      result.set(
        channel.id,
        !channel.muted && soloAllows
      );
    }

    return result;
  }
}
