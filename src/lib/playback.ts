export const LOGO_STAGE_DURATION = 1.8;

export type PhaseMark = {
  id: 'sphere' | 'tile' | 'bevel' | 'logo';
  label: string;
  time: number;
};

export const PHASE_MARKS: readonly PhaseMark[] = [
  { id: 'sphere', label: 'Sphere', time: 0.24 },
  { id: 'tile', label: 'Tile', time: 0.65 },
  { id: 'bevel', label: 'Bevel', time: 1.05 },
  { id: 'logo', label: 'Logo', time: 1.8 },
];

export function clampSeekTime(seconds: number, duration = LOGO_STAGE_DURATION): number {
  if (!Number.isFinite(seconds)) return 0;
  const maxDuration = Number.isFinite(duration) && duration > 0 ? duration : LOGO_STAGE_DURATION;
  return Math.min(maxDuration, Math.max(0, seconds));
}

export function formatTimeSeconds(seconds: number): string {
  const safe = clampSeekTime(seconds);
  return `${safe.toFixed(2)}s`;
}

export function advanceClock(
  current: number,
  deltaSeconds: number,
  duration = LOGO_STAGE_DURATION,
): { time: number; finished: boolean } {
  const maxDuration = Number.isFinite(duration) && duration > 0 ? duration : LOGO_STAGE_DURATION;
  const safeDelta = Number.isFinite(deltaSeconds) && deltaSeconds > 0 ? Math.min(0.05, deltaSeconds) : 0;
  const next = Math.min(maxDuration, Math.max(0, current) + safeDelta);
  return {
    time: next,
    finished: next >= maxDuration,
  };
}
