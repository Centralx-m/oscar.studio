
export function formatDbfs(value: number): string {
  if (value === Number.NEGATIVE_INFINITY) {
    return "-∞ dB";
  }

  if (!Number.isFinite(value)) {
    return "— dB";
  }

  return `${value.toFixed(1)} dB`;
}

export function formatAmplitude(value: number): string {
  if (!Number.isFinite(value)) return "—";

  return value.toFixed(3);
}

export function formatPeak(value: number): string {
  return formatDbfs(value);
}

export function formatRms(value: number): string {
  return formatDbfs(value);
}

export function formatBalance(value: number): string {
  if (!Number.isFinite(value)) return "—";

  if (Math.abs(value) < 0.05) {
    return "Center";
  }

  return value > 0
    ? `${value.toFixed(1)} dB L`
    : `${Math.abs(value).toFixed(1)} dB R`;
}

export function formatLufs(value: number): string {
  if (!Number.isFinite(value)) return "— LUFS";

  return `${value.toFixed(1)} LUFS`;
}

export function formatDbtp(value: number): string {
  if (!Number.isFinite(value)) return "— dBTP";

  return `${value.toFixed(1)} dBTP`;
}
