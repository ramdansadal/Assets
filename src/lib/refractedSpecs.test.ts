import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_REFRACTED_SPECS,
  applyRefractedPreset,
  clampRefractedSpecs,
  generateRefractedTextJsx,
} from './refractedSpecs';

test('default specs match Variant A PRO Bold configuration', () => {
  assert.equal(DEFAULT_REFRACTED_SPECS.text, 'PRO');
  assert.equal(DEFAULT_REFRACTED_SPECS.theme, 'dark');
  assert.equal(DEFAULT_REFRACTED_SPECS.openingDuration, 6.9);
  assert.equal(DEFAULT_REFRACTED_SPECS.duration, 13.2);
  assert.equal(DEFAULT_REFRACTED_SPECS.intensity, 1.2);
  assert.equal(DEFAULT_REFRACTED_SPECS.fontWeight, 900);
  assert.equal(DEFAULT_REFRACTED_SPECS.fontSizePx, 400);
  assert.equal(DEFAULT_REFRACTED_SPECS.extraBold, 2.25);
  assert.equal(DEFAULT_REFRACTED_SPECS.fontHeight, 80);
  assert.equal(DEFAULT_REFRACTED_SPECS.cornerRounding, 1);
  assert.equal(DEFAULT_REFRACTED_SPECS.stageBackground, '#050505');
});

test('pro-medium preset applies Variant B PRO Medium configuration while preserving text', () => {
  const custom = { ...DEFAULT_REFRACTED_SPECS, text: 'LUX' };
  const medium = applyRefractedPreset(custom, 'pro-medium');
  assert.equal(medium.text, 'LUX');
  assert.equal(medium.openingDuration, 4.8);
  assert.equal(medium.intensity, 0.6);
  assert.equal(medium.fontWeight, 500);
  assert.equal(medium.stagger, 0.55);
  assert.equal(medium.liftDuration, 1.75);
});

test('clampRefractedSpecs enforces documented shader ranges', () => {
  const clamped = clampRefractedSpecs({
    ...DEFAULT_REFRACTED_SPECS,
    stagger: 4,
    dispersion: -1,
    extraBold: 12,
    fontHeight: 15,
    cornerRounding: 10,
    fontWeight: 540,
  });
  assert.equal(clamped.stagger, 1);
  assert.equal(clamped.dispersion, 0);
  assert.equal(clamped.extraBold, 6);
  assert.equal(clamped.fontHeight, 40);
  assert.equal(clamped.cornerRounding, 8);
  assert.equal(clamped.fontWeight, 500);
});

test('generateRefractedTextJsx outputs exact container and RefractedText props', () => {
  const jsx = generateRefractedTextJsx(DEFAULT_REFRACTED_SPECS);
  assert.match(jsx, /background: '#050505'/);
  assert.match(jsx, /containerType: 'inline-size'/);
  assert.match(jsx, /text=\{"PRO"\}/);
  assert.match(jsx, /openingDuration=\{6\.9\}/);
  assert.match(jsx, /intensity=\{1\.2\}/);
  assert.match(jsx, /fontWeight=\{900\}/);
  assert.match(jsx, /fontSize=\{"400px"\}/);
});
