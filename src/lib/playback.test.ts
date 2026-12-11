import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LOGO_STAGE_DURATION,
  PHASE_MARKS,
  advanceClock,
  clampSeekTime,
  formatTimeSeconds,
} from './playback';
import {
  liquidGlassLogoDefaults,
  liquidGlassLogoFinishTime,
  normalizeLiquidGlassLogo,
} from '../../components/liquid-glass-logo-renderer';
import { liquidGlassLogoVideoTime } from '../../components/liquid-glass-logo-video';

test('clampSeekTime clamps invalid, negative, and overflow values', () => {
  assert.equal(clampSeekTime(-1), 0);
  assert.equal(clampSeekTime(Number.NaN), 0);
  assert.equal(clampSeekTime(0.9), 0.9);
  assert.equal(clampSeekTime(5), LOGO_STAGE_DURATION);
});

test('formatTimeSeconds formats clamped time with two decimals', () => {
  assert.equal(formatTimeSeconds(0), '0.00s');
  assert.equal(formatTimeSeconds(0.24), '0.24s');
  assert.equal(formatTimeSeconds(99), '1.80s');
});

test('advanceClock clamps frame deltas and signals completion at duration', () => {
  const step = advanceClock(0.5, 0.016);
  assert.equal(step.finished, false);
  assert.ok(Math.abs(step.time - 0.516) < 1e-9);

  const clampedDelta = advanceClock(0.5, 2.0);
  assert.equal(clampedDelta.finished, false);
  assert.ok(Math.abs(clampedDelta.time - 0.55) < 1e-9);

  const done = advanceClock(1.78, 0.05);
  assert.equal(done.finished, true);
  assert.equal(done.time, LOGO_STAGE_DURATION);
});

test('PHASE_MARKS cover entrance through settled logo within duration', () => {
  assert.equal(PHASE_MARKS.length, 4);
  assert.equal(PHASE_MARKS[PHASE_MARKS.length - 1].id, 'logo');
  assert.equal(PHASE_MARKS[PHASE_MARKS.length - 1].time, LOGO_STAGE_DURATION);
});

test('installed LiquidGlassLogo defaults preserve black background and logo-only ending', () => {
  const normalized = normalizeLiquidGlassLogo({
    ...liquidGlassLogoDefaults,
    logo: '/logo.svg',
    ending: 'logo',
  });
  assert.equal(normalized.ending, 'logo');
  assert.equal(normalized.background, '#000000');
  assert.equal(normalized.finalLogoScale, 1);
  assert.equal(liquidGlassLogoFinishTime({ ending: 'logo', background: '#000000' }), 1.75);
});

test('liquidGlassLogoVideoTime loops section cleanly', () => {
  assert.equal(liquidGlassLogoVideoTime(2.5, 10, 2, 6), 4.5);
  assert.equal(liquidGlassLogoVideoTime(6.5, 10, 2, 6), 4.5);
});
