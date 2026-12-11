import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_STUDIO_SPECS,
  SAMPLE_LOGO_ASSETS,
  applyPreset,
  generateLiquidGlassJsx,
  svgMarkupToDataUrl,
} from './specs';
import { detectImageFormat, validateLogoFile } from './logoUpload';

test('applyPreset updates optical and surface specs without resetting timing', () => {
  const custom = { ...DEFAULT_STUDIO_SPECS, speed: 1.5, logoSize: 300 };
  const next = applyPreset(custom, 'high-prism');
  assert.equal(next.dispersion, 2.1);
  assert.equal(next.depth, 2.1);
  assert.equal(next.speed, 1.5);
  assert.equal(next.logoSize, 300);
});

test('svgMarkupToDataUrl validates SVG tags and adds xmlns if missing', () => {
  const invalid = svgMarkupToDataUrl('<div>not svg</div>');
  assert.equal(invalid.ok, false);

  const valid = svgMarkupToDataUrl('<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>');
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.ok(valid.dataUrl.startsWith('data:image/svg+xml;utf8,'));
    assert.ok(decodeURIComponent(valid.dataUrl).includes('xmlns="http://www.w3.org/2000/svg"'));
  }
});

test('generateLiquidGlassJsx preserves ending="logo" and custom specs', () => {
  const jsx = generateLiquidGlassJsx('/logo.svg', {
    ...DEFAULT_STUDIO_SPECS,
    dispersion: 1.85,
    loop: true,
  });
  assert.ok(jsx.includes('ending="logo"'));
  assert.ok(jsx.includes('dispersion={1.85}'));
  assert.ok(jsx.includes('loop\n'));
});

test('detectImageFormat and AVIF validation work across supported picture formats', () => {
  assert.equal(validateLogoFile({ name: 'badge.avif', type: 'image/avif', size: 512 }).ok, true);
  assert.equal(detectImageFormat('brand.webp', ''), 'WEBP');
  assert.equal(detectImageFormat('clip', 'data:image/png;base64,AAA'), 'PNG');
  assert.ok(SAMPLE_LOGO_ASSETS.length >= 4);
});
